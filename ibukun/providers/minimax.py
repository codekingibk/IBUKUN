"""MiniMax provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_post


class MiniMaxProvider(BaseProvider):
    provider_id = "minimax"
    provider_name = "MiniMax"
    is_free = False
    default_base_url = "https://api.minimax.chat/v1"

    async def get_available_models(self) -> list[str]:
        return ["abab6.5s-chat", "abab6.5-chat", "abab5.5-chat"]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("MiniMax API key not configured.")
        result = http_post(f"{self.base_url}/text/chatcompletion_v2", {"model": model, "messages": messages})
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        yield await self.chat(messages, model, **kwargs)
