"""Google Gemini provider."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_post
import urllib.request, json


class GeminiProvider(BaseProvider):
    provider_id = "gemini"
    provider_name = "Google Gemini"
    is_free = False

    def supports_vision(self) -> bool:
        return True

    async def get_available_models(self) -> list[str]:
        return ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash-exp", "gemini-1.0-pro"]

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("Gemini API key not configured. Run: ibukun config set providers.gemini.api_key YOUR_KEY")
        contents = [
            {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
            for m in messages if m["role"] != "system"
        ]
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
        body = json.dumps({"contents": contents}).encode()
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as r:
            result = json.loads(r.read())
        return result["candidates"][0]["content"]["parts"][0]["text"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
