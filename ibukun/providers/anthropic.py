"""Anthropic Claude provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.exceptions import ModelNotFoundError
from ibukun.utils.http import http_post


class AnthropicProvider(BaseProvider):
    provider_id = "anthropic"
    provider_name = "Anthropic"
    is_free = False
    default_base_url = "https://api.anthropic.com"

    def supports_tools(self) -> bool:
        return True

    def supports_vision(self) -> bool:
        return True

    async def get_available_models(self) -> list[str]:
        # Anthropic doesn't have a public models endpoint
        # Return known models but don't hardcode as defaults
        return [
            "claude-3-5-sonnet-20241022",
            "claude-3-5-haiku-20241022",
            "claude-3-opus-20240229",
            "claude-3-sonnet-20240229",
            "claude-3-haiku-20240307",
        ]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("Anthropic API key not configured. Run: ibukun config set providers.anthropic.api_key YOUR_KEY")
        
        # Separate system from user messages
        system = next((m["content"] for m in messages if m["role"] == "system"), None)
        user_messages = [m for m in messages if m["role"] != "system"]
        
        data: dict = {"model": model, "messages": user_messages, "max_tokens": kwargs.get("max_tokens", 4096)}
        if system:
            data["system"] = system
        
        import urllib.request, json
        body = json.dumps(data).encode()
        req = urllib.request.Request(
            f"{self.base_url}/v1/messages",
            data=body,
            headers={
                "Content-Type": "application/json",
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
            }
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                result = json.loads(r.read())
            if "error" in result:
                msg = result["error"].get("message", "")
                raise RuntimeError(f"Anthropic error: {msg}")
            return result["content"][0]["text"]
        except Exception as e:
            if "not_found" in str(e).lower():
                raise ModelNotFoundError(self.provider_id, model)
            raise

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
