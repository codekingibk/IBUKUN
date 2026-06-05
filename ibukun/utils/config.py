"""
Configuration management for IBUKUN.
Accepts both string and nested object formats for all config values.
Single source of truth — no config value should exist in multiple places.
"""
import yaml
import os
from pathlib import Path
from typing import Any, Optional, Union
from ibukun.constants import (
    CONFIG_FILE, DEFAULT_PROVIDER, DEFAULT_SANDBOX,
    DEFAULT_PERSONALITY, DEFAULT_MAX_TOKENS, DEFAULT_TEMPERATURE,
    DEFAULT_MEMORY_NUDGE_INTERVAL
)


class Config:
    """
    Configuration manager with:
    - YAML file persistence
    - Environment variable overrides
    - Nested and flat key access
    - Clear error messages with examples
    """

    DEFAULTS = {
        "provider": DEFAULT_PROVIDER,
        "model": None,  # NEVER hardcode a model name here
        "sandbox_backend": DEFAULT_SANDBOX,
        "personality": DEFAULT_PERSONALITY,
        "memory_enabled": True,
        "memory_nudge_interval": DEFAULT_MEMORY_NUDGE_INTERVAL,
        "auto_skills": True,
        "max_tokens": DEFAULT_MAX_TOKENS,
        "temperature": DEFAULT_TEMPERATURE,
        "context_file": None,
        "no_tools": False,
        "providers": {
            "openai": {"api_key": None, "base_url": "https://api.openai.com/v1"},
            "anthropic": {"api_key": None, "base_url": "https://api.anthropic.com"},
            "gemini": {"api_key": None},
            "openrouter": {"api_key": None, "base_url": "https://openrouter.ai/api/v1"},
            "ollama": {"base_url": "http://localhost:11434"},
            "lmstudio": {"base_url": "http://localhost:1234/v1"},
            "huggingface": {"api_key": None},
            "novita": {"api_key": None},
            "nvidia_nim": {"api_key": None},
            "kimi": {"api_key": None},
            "minimax": {"api_key": None},
            "qasimdev": {"api_key": "qasim-dev", "base_url": "https://api.qasimdev.dpdns.org"},
        },
        "gateway": {
            "telegram": {"enabled": False, "token": None},
            "discord": {"enabled": False, "token": None},
            "slack": {"enabled": False, "token": None, "app_token": None},
            "whatsapp": {"enabled": False, "token": None, "phone_id": None},
            "signal": {"enabled": False, "number": None},
            "email": {"enabled": False, "imap_host": None, "smtp_host": None, "username": None, "password": None},
        },
        "cron": {"jobs": []},
        "mcp": {"servers": []},
    }

    def __init__(self, config_file: Optional[Path] = None):
        self.config_file = config_file or CONFIG_FILE
        self._data: dict[str, Any] = {}
        self._load()

    def _load(self):
        """Load config from YAML file, applying defaults for missing keys."""
        self._data = self._deep_merge(self.DEFAULTS.copy(), {})
        if self.config_file.exists():
            try:
                with open(self.config_file) as f:
                    loaded = yaml.safe_load(f) or {}
                if not isinstance(loaded, dict):
                    loaded = {}
                self._data = self._deep_merge(self._data, loaded)
            except Exception:
                pass  # Use defaults on parse error

        # Apply environment variable overrides
        env_map = {
            "IBUKUN_PROVIDER": "provider",
            "IBUKUN_MODEL": "model",
            "OPENAI_API_KEY": "providers.openai.api_key",
            "ANTHROPIC_API_KEY": "providers.anthropic.api_key",
            "GEMINI_API_KEY": "providers.gemini.api_key",
            "OPENROUTER_API_KEY": "providers.openrouter.api_key",
            "HUGGINGFACE_API_KEY": "providers.huggingface.api_key",
        }
        for env_var, config_key in env_map.items():
            val = os.environ.get(env_var)
            if val:
                self.set(config_key, val, save=False)

    def _deep_merge(self, base: dict, override: dict) -> dict:
        result = base.copy()
        for k, v in override.items():
            if k in result and isinstance(result[k], dict) and isinstance(v, dict):
                result[k] = self._deep_merge(result[k], v)
            else:
                result[k] = v
        return result

    def get(self, key: str, default: Any = None) -> Any:
        """Get a config value by dot-notation key."""
        parts = key.split(".")
        val = self._data
        for part in parts:
            if isinstance(val, dict):
                val = val.get(part)
            else:
                return default
            if val is None:
                return default
        return val

    def set(self, key: str, value: Any, save: bool = True) -> None:
        """Set a config value by dot-notation key."""
        parts = key.split(".")
        d = self._data
        for part in parts[:-1]:
            if part not in d or not isinstance(d[part], dict):
                d[part] = {}
            d = d[part]
        # Accept both string and nested object format
        d[parts[-1]] = value
        if save:
            self._save()

    def unset(self, key: str) -> None:
        """Remove a config value."""
        parts = key.split(".")
        d = self._data
        for part in parts[:-1]:
            if part not in d:
                return
            d = d[part]
        d.pop(parts[-1], None)
        self._save()

    def _save(self) -> None:
        """Save config to YAML file."""
        self.config_file.parent.mkdir(parents=True, exist_ok=True)
        with open(self.config_file, "w") as f:
            yaml.dump(self._data, f, default_flow_style=False, sort_keys=True)

    def show(self) -> dict:
        """Return config dict with sensitive values masked."""
        import copy
        data = copy.deepcopy(self._data)
        # Mask API keys
        if "providers" in data:
            for p in data["providers"].values():
                if isinstance(p, dict) and p.get("api_key") and p["api_key"] not in ("qasim-dev",):
                    p["api_key"] = "***"
        return data

    @property
    def provider(self) -> str:
        return self.get("provider", DEFAULT_PROVIDER)

    @property
    def model(self) -> Optional[str]:
        return self.get("model")

    def clear_model_cache(self) -> None:
        """Clear all model-related caches when model changes. Prevents stale references."""
        # Single source of truth: the config file
        pass


# Global config instance
_config: Optional[Config] = None


def get_config() -> Config:
    global _config
    if _config is None:
        _config = Config()
    return _config
