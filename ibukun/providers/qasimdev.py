"""
QasimDev Free API Provider — an ADDITIONAL free provider.
No API key required. Falls back gracefully when unavailable.
"""
from typing import AsyncIterator, Optional
from ibukun.providers.base import BaseProvider
from ibukun.utils.http import http_get, http_post


class QasimDevProvider(BaseProvider):
    """
    Free AI provider using QasimDev API.
    Available endpoints:
    - /api/ai/chat — General chat
    - /api/groq/advanced — Groq models
    - /api/gemini — Gemini fallback
    - /api/mistral — Code generation
    - /api/kimi — Long context
    - /api/image/generate — Image generation
    - /api/tools/qrcode — QR codes
    - /api/tools/timezone — Timezone conversion
    """
    provider_id = "qasimdev"
    provider_name = "QasimDev Free API"
    is_free = True
    default_base_url = "https://api.qasimdev.dpdns.org"

    # Model mapping: logical name -> endpoint + params
    MODEL_MAP = {
        "general": ("/api/ai/chat", {}),
        "groq-llama-70b": ("/api/groq/advanced", {"model": "llama-3.3-70b-versatile"}),
        "groq-llama-8b": ("/api/groq/advanced", {"model": "llama-3.1-8b-instant"}),
        "gemini": ("/api/gemini", {}),
        "mistral": ("/api/mistral", {}),
        "kimi": ("/api/kimi", {}),
    }

    def __init__(self, config: dict):
        super().__init__(config)
        self.api_key = config.get("api_key", "qasim-dev")

    async def get_available_models(self) -> list[str]:
        """Returns available QasimDev models."""
        return list(self.MODEL_MAP.keys())

    async def chat(self, messages: list[dict], model: str, **kwargs) -> str:
        query = messages[-1]["content"] if messages else ""
        endpoint, extra_params = self.MODEL_MAP.get(model, ("/api/ai/chat", {}))
        params = {"apiKey": self.api_key, "query": query, **extra_params}
        
        try:
            url = f"{self.base_url}{endpoint}"
            result = http_get(url, params=params, timeout=30)
            
            # Handle various response formats
            content = (
                result.get("reply")
                or result.get("response")
                or result.get("result")
                or result.get("text")
                or result.get("content")
                or str(result)
            )
            return str(content)
        except Exception as e:
            raise RuntimeError(f"QasimDev API error: {e}") from e

    async def stream_chat(self, messages: list[dict], model: str, **kwargs) -> AsyncIterator[str]:
        # QasimDev doesn't support streaming — return full response as single chunk
        content = await self.chat(messages, model, **kwargs)
        yield content

    def generate_image(self, prompt: str) -> str:
        """Generate an image using QasimDev API."""
        params = {"apiKey": self.api_key, "query": prompt}
        result = http_get(f"{self.base_url}/api/image/generate", params=params)
        return result.get("url", result.get("image_url", ""))

    def generate_qr_code(self, text: str) -> str:
        """Generate QR code URL."""
        params = {"apiKey": self.api_key, "text": text}
        result = http_get(f"{self.base_url}/api/tools/qrcode", params=params)
        return result.get("url", "")

    def convert_timezone(self, from_tz: str, to_tz: str, time: str) -> dict:
        """Convert timezone."""
        params = {"apiKey": self.api_key, "from": from_tz, "to": to_tz, "time": time}
        return http_get(f"{self.base_url}/api/tools/timezone", params=params)

    def apply_image_effect(self, image_url: str, effect: str) -> str:
        """Apply image effect (blur, sharpen, grayscale, sepia, glitch)."""
        params = {"apiKey": self.api_key, "url": image_url}
        result = http_get(f"{self.base_url}/api/canvas/{effect}", params=params)
        return result.get("url", "")
