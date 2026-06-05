"""LM Studio provider — local OpenAI-compatible server."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_get, http_post


class LMStudioProvider(BaseProvider):
    provider_id = "lmstudio"
    provider_name = "LM Studio"
    is_free = True
    default_base_url = "http://localhost:1234/v1"

    async def get_available_models(self) -> list[str]:
        try:
            result = http_get(f"{self.base_url}/models", timeout=5)
            return [m["id"] for m in result.get("data", [])]
        except Exception:
            return []

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        data = {"model": model, "messages": messages}
        result = http_post(f"{self.base_url}/chat/completions", data, timeout=120)
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
