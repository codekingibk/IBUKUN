"""IBUKUN custom exceptions"""


class IbukunError(Exception):
    """Base exception for all IBUKUN errors"""


class ProviderError(IbukunError):
    """Raised when a provider encounters an error"""
    def __init__(self, provider: str, message: str):
        self.provider = provider
        super().__init__(f"[{provider}] {message}")


class ModelNotFoundError(ProviderError):
    """Raised when a model is not found - always suggests ibukun model list"""
    def __init__(self, provider: str, model: str):
        super().__init__(provider, f"Model '{model}' not found. Run 'ibukun model list' to see available models.")


class ToolNotSupportedError(ProviderError):
    """Raised when tools are not supported by the model"""
    def __init__(self, provider: str, model: str):
        super().__init__(provider, f"Model '{model}' does not support tool calling. Use --no-tools flag or switch to a capable model.")


class ConfigError(IbukunError):
    """Raised for configuration errors with helpful messages"""
    def __init__(self, key: str, message: str, example: str = ""):
        self.key = key
        suggestion = f"\nExample: ibukun config set {key} {example}" if example else ""
        super().__init__(f"Config error for '{key}': {message}{suggestion}")


class SandboxError(IbukunError):
    """Raised for sandbox execution errors"""


class MemoryError(IbukunError):
    """Raised for memory system errors"""


class GatewayError(IbukunError):
    """Raised for gateway/platform errors"""


class SkillError(IbukunError):
    """Raised for skill system errors"""


class PluginError(IbukunError):
    """Raised for plugin system errors"""


class MCPError(IbukunError):
    """Raised for MCP protocol errors"""
