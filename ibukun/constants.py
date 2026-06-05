"""
IBUKUN Constants
CRITICAL: Never hardcode any model names here. All model references must come
from configuration or API queries at runtime.
"""
import os
from pathlib import Path

# Version
VERSION = "1.0.0"

# App directories (cross-platform using pathlib)
APP_NAME = "ibukun"
if os.name == "nt":  # Windows
    APP_DIR = Path(os.environ.get("LOCALAPPDATA", "~")) / "Ibukun"
else:
    APP_DIR = Path.home() / ".ibukun"

SKILLS_DIR = APP_DIR / "skills"
PLUGINS_DIR = APP_DIR / "plugins"
MCP_DIR = APP_DIR / "mcp" / "servers"
MEMORY_DB = APP_DIR / "memory.db"
CONFIG_FILE = APP_DIR / "config.yaml"
TRAJECTORIES_DIR = APP_DIR / "trajectories"

# API paths
QASIMDEV_BASE_URL = "https://api.qasimdev.dpdns.org"
QASIMDEV_API_KEY = "qasim-dev"

# Default values (NOT model names - those come from config)
DEFAULT_PROVIDER = "qasimdev"
DEFAULT_SANDBOX = "local"
DEFAULT_PERSONALITY = "default"
DEFAULT_MAX_TOKENS = 4096
DEFAULT_TEMPERATURE = 0.7
DEFAULT_MEMORY_NUDGE_INTERVAL = 300  # seconds

# Sandbox backends
SANDBOX_BACKENDS = ["local", "docker", "ssh", "singularity", "modal"]

# Gateway platforms
GATEWAY_PLATFORMS = ["telegram", "discord", "slack", "whatsapp", "signal", "email"]

# Context files
CONTEXT_FILES = ["IBUKUN.md", "AGENTS.md", ".ibukun.md"]

# Slash commands
SLASH_COMMANDS = [
    "/new", "/reset", "/model", "/personality", "/retry", "/undo",
    "/compress", "/usage", "/insights", "/skills", "/stop", "/status",
    "/sethome", "/cron", "/backend", "/memory", "/session", "/platforms",
    "/help",
]
