"""OpenAI provider — GPT-4, GPT-3.5, and more."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.exceptions import ModelNotFoundError, ToolNotSupportedError
from ibukun.utils.http import http_get, http_post


class OpenAIProvider(BaseProvider):
    provider_id = "openai"
    provider_name = "OpenAI"
    is_free = False
    default_base_url = "https://api.openai.com/v1"

    def supports_tools(self) -> bool:
        return True

    def supports_vision(self) -> bool:
        return True

    async def get_available_models(self) -> list[str]:
        if not self.api_key:
            return []
        try:
            import urllib.request
            import json
            req = urllib.request.Request(
                f"{self.base_url}/models",
                headers={"Authorization": f"Bearer {self.api_key}"}
            )
            with urllib.request.urlopen(req, timeout=10) as r:
                data = json.loads(r.read())
            return [m["id"] for m in data.get("data", []) if "gpt" in m["id"] or "o1" in m["id"]]
        except Exception:
            return []

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("OpenAI API key not configured. Run: ibukun config set providers.openai.api_key YOUR_KEY")
        data = {"model": model, "messages": messages, "max_tokens": kwargs.get("max_tokens", 4096)}
        if kwargs.get("tools") and not await self.check_model_supports_tools(model):
            raise ToolNotSupportedError(self.provider_id, model)
        try:
            result = http_post(f"{self.base_url}/chat/completions", data)
            if "error" in result:
                msg = result["error"].get("message", "")
                if "not found" in msg.lower():
                    raise ModelNotFoundError(self.provider_id, model)
                raise RuntimeError(f"OpenAI error: {msg}")
            return result["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as e:
            raise RuntimeError(f"Unexpected OpenAI response format") from e

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
