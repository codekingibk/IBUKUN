"""
Ollama provider — local models.
CRITICAL: Never hardcode model names. Always use /api/tags to discover models.
"""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.exceptions import ModelNotFoundError
from ibukun.utils.http import http_get, http_post


class OllamaProvider(BaseProvider):
    provider_id = "ollama"
    provider_name = "Ollama"
    is_free = True
    default_base_url = "http://localhost:11434"

    async def get_available_models(self) -> list[str]:
        """Dynamically fetch from Ollama /api/tags — never returns hardcoded list."""
        try:
            result = http_get(f"{self.base_url}/api/tags", timeout=5)
            return [m["name"] for m in result.get("models", [])]
        except Exception:
            return []  # Return empty, not hardcoded models

    def supports_tools(self) -> bool:
        # Tool support depends on the specific model, checked per-request
        return False

    async def check_model_supports_tools(self, model: str) -> bool:
        """Check if this specific Ollama model supports tools."""
        tool_capable_patterns = ["llama3.1", "llama3.2", "mistral", "qwen2.5", "llava"]
        return any(p in model.lower() for p in tool_capable_patterns)

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not model:
            available = await self.get_available_models()
            hint = f"Available: {', '.join(available)}" if available else "No models installed. Run: ollama pull <model>"
            raise RuntimeError(f"No model specified. {hint}\nRun 'ibukun model list' to see all available models.")

        data = {"model": model, "messages": messages, "stream": False}
        
        # Check tool support before sending tools
        if kwargs.get("tools") and not await self.check_model_supports_tools(model):
            # Graceful fallback: strip tools, use text-based tool invocation
            kwargs.pop("tools", None)
        
        try:
            result = http_post(f"{self.base_url}/api/chat", data, timeout=120)
            if "error" in result:
                msg = str(result["error"])
                if "not found" in msg.lower():
                    raise ModelNotFoundError(self.provider_id, model)
                raise RuntimeError(f"Ollama error: {msg}")
            return result.get("message", {}).get("content", "")
        except ModelNotFoundError:
            raise
        except Exception as e:
            if "not found" in str(e).lower():
                raise ModelNotFoundError(self.provider_id, model)
            raise

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
