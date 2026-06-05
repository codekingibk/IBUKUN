"""Kimi / Moonshot AI provider — long context specialist."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_post


class KimiProvider(BaseProvider):
    provider_id = "kimi"
    provider_name = "Kimi / Moonshot"
    is_free = False
    default_base_url = "https://api.moonshot.cn/v1"

    async def get_available_models(self) -> list[str]:
        return ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("Kimi API key not configured.")
        result = http_post(f"{self.base_url}/chat/completions", {"model": model, "messages": messages})
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        yield await self.chat(messages, model, **kwargs)
