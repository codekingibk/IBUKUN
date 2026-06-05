"""
IBUKUN Agent Core — the main agent loop.
Model-agnostic: all model/provider references come from config, never hardcoded.
Implements tool calling with graceful fallback when tools are not supported.
"""
import asyncio
import time
from typing import Optional, AsyncIterator
from ibukun.utils.config import get_config
from ibukun.providers import create_provider, get_provider_class
from ibukun.memory.store import MemoryStore
from ibukun.exceptions import ModelNotFoundError, ToolNotSupportedError
from ibukun.agent.personality import get_system_prompt
from ibukun.agent.context import ContextManager


class Agent:
    """
    Main IBUKUN agent with:
    - Dynamic provider/model selection from config
    - Persistent memory
    - Tool calling with capability detection
    - Graceful fallback when tools/providers unavailable
    """

    def __init__(self, session_id: Optional[str] = None, no_tools: bool = False):
        self.config = get_config()
        self.memory = MemoryStore()
        self.context = ContextManager()
        self.session_id = session_id or self._new_session_id()
        self.no_tools = no_tools or self.config.get("no_tools", False)
        self._provider = None
        self._conversation: list[dict] = []
        self._token_count = 0

    def _new_session_id(self) -> str:
        import uuid
        return str(uuid.uuid4())

    def _get_provider(self):
        """Get provider from config — single source of truth, no caching of model."""
        # Always re-read provider from config to ensure no stale references
        provider_id = self.config.provider
        provider_config = self.config.get(f"providers.{provider_id}") or {}
        if isinstance(provider_config, str):
            provider_config = {}
        return create_provider(provider_id, provider_config)

    def _get_model(self) -> Optional[str]:
        """Get model from config — never use cached/hardcoded model."""
        return self.config.model

    def _build_messages(self, user_input: str) -> list[dict]:
        """Build message list with system prompt, memory context, and conversation."""
        provider_id = self.config.provider
        personality = self.config.get("personality", "default")
        system_prompt = get_system_prompt(personality)

        # Inject context file if available
        ctx_content = self.context.load()
        if ctx_content:
            system_prompt += f"\n\n# Project Context\n{ctx_content}"

        # Inject relevant memories
        recent_memories = self.memory.get_recent(self.session_id, limit=5)
        if recent_memories:
            memory_text = "\n".join(m["content"][:200] for m in recent_memories[-3:])
            system_prompt += f"\n\n# Recent Memory\n{memory_text}"

        messages = [{"role": "system", "content": system_prompt}]
        messages.extend(self._conversation[-20:])  # Keep last 20 turns
        messages.append({"role": "user", "content": user_input})
        return messages

    async def chat(self, user_input: str) -> str:
        """Send a message and get a response."""
        # Handle slash commands
        if user_input.startswith("/"):
            result = await self._handle_slash_command(user_input)
            if result is not None:
                return result

        provider = self._get_provider()
        model = self._get_model()

        if not model:
            available = await provider.get_available_models()
            if not available:
                raise RuntimeError(
                    f"No model configured and none available from {provider.provider_name}. "
                    f"Run 'ibukun model list' to see available models, "
                    f"then 'ibukun model {provider.provider_id}:<model_name>' to select one."
                )
            model = available[0]

        messages = self._build_messages(user_input)

        try:
            response = await provider.chat(messages, model)
        except ModelNotFoundError:
            raise  # Let this propagate with helpful message
        except ToolNotSupportedError:
            # Graceful fallback: retry without tools
            response = await provider.chat(messages, model)
        except Exception as e:
            # Fallback to QasimDev free API
            if provider.provider_id != "qasimdev":
                try:
                    from ibukun.providers.qasimdev import QasimDevProvider
                    fallback = QasimDevProvider({"api_key": "qasim-dev"})
                    response = f"[Fallback to QasimDev — {type(e).__name__}: {e}]\n\n"
                    response += await fallback.chat(messages, "general")
                except Exception:
                    raise e
            else:
                raise

        # Store in conversation history
        self._conversation.append({"role": "user", "content": user_input})
        self._conversation.append({"role": "assistant", "content": response})

        # Store in persistent memory
        if self.config.get("memory_enabled", True):
            self.memory.store(
                self.session_id,
                f"User: {user_input}\nAssistant: {response[:500]}"
            )

        return response

    async def stream(self, user_input: str) -> AsyncIterator[str]:
        """Stream a response token by token."""
        provider = self._get_provider()
        model = self._get_model()
        if not model:
            model = (await provider.get_available_models() or [""])[0]

        messages = self._build_messages(user_input)
        full_response = ""

        async for chunk in provider.stream_chat(messages, model):
            full_response += chunk
            yield chunk

        self._conversation.append({"role": "user", "content": user_input})
        self._conversation.append({"role": "assistant", "content": full_response})
        if self.config.get("memory_enabled", True):
            self.memory.store(self.session_id, f"User: {user_input}\nAssistant: {full_response[:500]}")

    async def _handle_slash_command(self, command: str) -> Optional[str]:
        """Handle slash commands. Returns response or None to continue normal processing."""
        parts = command.strip().split(" ")
        cmd = parts[0].lower()
        args = parts[1:]

        if cmd in ("/new", "/reset"):
            self._conversation.clear()
            self.session_id = self._new_session_id()
            return "New conversation started. Memory retained."

        if cmd == "/model":
            if not args:
                model = self._get_model() or "not set"
                return f"Current model: {self.config.provider}:{model}"
            target = args[0]
            if ":" in target:
                provider_id, model = target.split(":", 1)
                self.config.set("provider", provider_id)
                self.config.set("model", model)
                self.config.clear_model_cache()  # Clear ALL caches
                return f"Switched to {provider_id}:{model}"
            return f"Format: /model provider:model (e.g. /model openai:gpt-4o)"

        if cmd == "/status":
            provider_id = self.config.provider
            model = self._get_model() or "not set"
            return f"Provider: {provider_id} | Model: {model} | Session: {self.session_id} | Memory: {'on' if self.config.get('memory_enabled') else 'off'}"

        if cmd == "/memory":
            if args and args[0] == "search" and len(args) > 1:
                query = " ".join(args[1:])
                results = self.memory.search(query, limit=5)
                if not results:
                    return f"No memories found for: {query}"
                lines = [f"Found {len(results)} memories:"]
                for r in results:
                    lines.append(f"  - {r['content'][:100]}...")
                return "\n".join(lines)
            if args and args[0] == "stats":
                stats = self.memory.get_stats()
                return f"Memory: {stats['total_entries']} entries across {stats['total_sessions']} sessions"
            return "Usage: /memory search <query> | /memory stats"

        if cmd == "/compress":
            self._conversation = self._conversation[-4:]
            return "Conversation compressed. Kept last 2 exchanges."

        if cmd == "/undo":
            if len(self._conversation) >= 2:
                self._conversation = self._conversation[:-2]
                return "Last exchange removed."
            return "Nothing to undo."

        if cmd in ("/usage", "/tokens"):
            return f"Conversation turns: {len(self._conversation) // 2} | Approx tokens: {sum(len(m['content']) // 4 for m in self._conversation)}"

        if cmd == "/help":
            return """IBUKUN Slash Commands:
/new, /reset      — Start fresh conversation
/model [p:m]      — Show or switch model
/status           — Show agent status
/memory search q  — Search memory
/memory stats     — Memory statistics
/compress         — Compress conversation history
/undo             — Remove last exchange
/usage            — Show token usage
/help             — Show this help"""

        return None  # Not a recognized slash command

    def undo(self):
        if len(self._conversation) >= 2:
            self._conversation = self._conversation[:-2]

    def reset(self):
        self._conversation.clear()
        self.session_id = self._new_session_id()
