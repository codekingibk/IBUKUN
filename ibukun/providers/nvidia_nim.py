"""NVIDIA NIM provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_post


class NvidiaNIMProvider(BaseProvider):
    provider_id = "nvidia_nim"
    provider_name = "NVIDIA NIM"
    is_free = False
    default_base_url = "https://integrate.api.nvidia.com/v1"

    async def get_available_models(self) -> list[str]:
        return ["meta/llama-3.1-70b-instruct", "nvidia/llama-3.1-nemotron-70b-instruct"]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("NVIDIA NIM API key not configured.")
        result = http_post(f"{self.base_url}/chat/completions", {"model": model, "messages": messages})
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        yield await self.chat(messages, model, **kwargs)
