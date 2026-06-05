"""Hugging Face Inference API provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
import urllib.request, json


class HuggingFaceProvider(BaseProvider):
    provider_id = "huggingface"
    provider_name = "Hugging Face"
    is_free = False

    async def get_available_models(self) -> list[str]:
        return [
            "meta-llama/Llama-3.2-11B-Vision-Instruct",
            "mistralai/Mistral-7B-Instruct-v0.3",
            "HuggingFaceH4/zephyr-7b-beta",
        ]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("Hugging Face API key not configured.")
        prompt = messages[-1]["content"] if messages else ""
        body = json.dumps({"inputs": prompt}).encode()
        req = urllib.request.Request(
            f"https://api-inference.huggingface.co/models/{model}",
            data=body,
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            result = json.loads(r.read())
        if isinstance(result, list):
            return result[0].get("generated_text", "")
        return str(result)

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
