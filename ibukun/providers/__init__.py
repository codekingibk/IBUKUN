"""
Provider registry — loads all providers.
NEVER hardcode model names in this module.
All model names come from runtime API queries or user configuration.
"""
from ibukun.providers.base import BaseProvider
from ibukun.providers.qasimdev import QasimDevProvider
from ibukun.providers.openai import OpenAIProvider
from ibukun.providers.anthropic import AnthropicProvider
from ibukun.providers.gemini import GeminiProvider
from ibukun.providers.openrouter import OpenRouterProvider
from ibukun.providers.ollama import OllamaProvider
from ibukun.providers.lmstudio import LMStudioProvider
from ibukun.providers.huggingface import HuggingFaceProvider
from ibukun.providers.novita import NovitaProvider
from ibukun.providers.nvidia_nim import NvidiaNIMProvider
from ibukun.providers.kimi import KimiProvider
from ibukun.providers.minimax import MiniMaxProvider

# Registry of all providers — add new ones here
ALL_PROVIDERS: list[type[BaseProvider]] = [
    QasimDevProvider,
    OpenAIProvider,
    AnthropicProvider,
    GeminiProvider,
    OpenRouterProvider,
    OllamaProvider,
    LMStudioProvider,
    HuggingFaceProvider,
    NovitaProvider,
    NvidiaNIMProvider,
    KimiProvider,
    MiniMaxProvider,
]

PROVIDER_IDS = [p.provider_id for p in ALL_PROVIDERS]


def get_provider_class(provider_id: str) -> type[BaseProvider]:
    for cls in ALL_PROVIDERS:
        if cls.provider_id == provider_id:
            return cls
    raise ValueError(f"Unknown provider: '{provider_id}'. Available: {', '.join(PROVIDER_IDS)}")


def create_provider(provider_id: str, config: dict) -> BaseProvider:
    cls = get_provider_class(provider_id)
    return cls(config)
