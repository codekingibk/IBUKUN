"""NovitaAI provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_post


class NovitaProvider(BaseProvider):
    provider_id = "novita"
    provider_name = "NovitaAI"
    is_free = False
    default_base_url = "https://api.novita.ai/v3/openai"

    async def get_available_models(self) -> list[str]:
        return ["meta-llama/llama-3.1-70b-instruct", "mistralai/mixtral-8x7b-instruct"]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("NovitaAI API key not configured.")
        result = http_post(f"{self.base_url}/chat/completions", {"model": model, "messages": messages})
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        yield await self.chat(messages, model, **kwargs)
