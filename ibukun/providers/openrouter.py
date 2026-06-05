"""OpenRouter provider — 200+ models via one API."""
from typing import AsyncIterator
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_get, http_post


class OpenRouterProvider(BaseProvider):
    provider_id = "openrouter"
    provider_name = "OpenRouter"
    is_free = False
    default_base_url = "https://openrouter.ai/api/v1"

    def supports_tools(self) -> bool:
        return True

    async def get_available_models(self) -> list[str]:
        if not self.api_key:
            return []
        try:
            import urllib.request, json
            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/models",
                headers={"Authorization": f"Bearer {self.api_key}"}
            )
            with urllib.request.urlopen(req, timeout=10) as r:
                data = json.loads(r.read())
            return [m["id"] for m in data.get("data", [])]
        except Exception:
            return []

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        if not self.api_key:
            raise RuntimeError("OpenRouter API key not configured. Run: ibukun config set providers.openrouter.api_key YOUR_KEY")
        data = {"model": model, "messages": messages}
        result = http_post(f"{self.base_url}/chat/completions", data)
        if "error" in result:
            raise RuntimeError(f"OpenRouter: {result['error'].get('message', str(result['error']))}")
        return result["choices"][0]["message"]["content"]

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        content = await self.chat(messages, model, **kwargs)
        yield content
