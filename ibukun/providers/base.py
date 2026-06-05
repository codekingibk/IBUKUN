"""
Abstract base class for all IBUKUN providers.
ALL providers must implement this interface exactly.
"""
from abc import ABC, abstractmethod
from typing import AsyncIterator, Optional


class BaseProvider(ABC):
    """
    Abstract provider interface.
    
    CRITICAL: Never hardcode model names. Always query get_available_models()
    or use the model from user configuration.
    """
    
    provider_id: str = ""
    provider_name: str = ""
    is_free: bool = False
    default_base_url: Optional[str] = None

    def __init__(self, config: dict):
        self.config = config
        self.api_key: Optional[str] = config.get("api_key")
        self.base_url: str = config.get("base_url", self.default_base_url or "")

    @abstractmethod
    async def chat(
        self,
        messages: list[dict],
        model: str,
        **kwargs
    ) -> str:
        """Send chat messages and return response text."""
        raise NotImplementedError

    @abstractmethod
    async def stream_chat(
        self,
        messages: list[dict],
        model: str,
        **kwargs
    ) -> AsyncIterator[str]:
        """Stream chat response token by token."""
        raise NotImplementedError

    @abstractmethod
    async def get_available_models(self) -> list[str]:
        """
        Dynamically fetch available models from the provider.
        NEVER return a hardcoded list — always query the API.
        If the API is unavailable, return an empty list (not a hardcoded list).
        """
        raise NotImplementedError

    def supports_tools(self) -> bool:
        """Whether this provider supports OpenAI-style tool/function calling."""
        return False

    def supports_vision(self) -> bool:
        """Whether this provider supports image inputs."""
        return False

    def is_configured(self) -> bool:
        """Whether this provider has the required credentials."""
        return self.is_free or bool(self.api_key)

    async def check_model_supports_tools(self, model: str) -> bool:
        """
        Check if a specific model supports tool calling before using tools.
        Always check BEFORE sending tool calls to avoid BadRequestError.
        """
        return self.supports_tools()

    def _build_messages(self, messages: list[dict]) -> list[dict]:
        """Normalize messages to provider format."""
        return messages
