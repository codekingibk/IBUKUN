"""
Cross-platform path utilities using pathlib.
NEVER use string concatenation for paths — always use pathlib.
"""
from pathlib import Path
import os
from ibukun.constants import APP_DIR, SKILLS_DIR, PLUGINS_DIR, MCP_DIR, TRAJECTORIES_DIR


def ensure_dirs() -> None:
    """Create all required IBUKUN directories."""
    for d in [APP_DIR, SKILLS_DIR, PLUGINS_DIR, MCP_DIR, TRAJECTORIES_DIR]:
        d.mkdir(parents=True, exist_ok=True)


def get_skill_path(name: str) -> Path:
    return SKILLS_DIR / f"{name}.py"


def get_skill_meta_path(name: str) -> Path:
    return SKILLS_DIR / f"{name}.json"


def get_plugin_path(name: str) -> Path:
    return PLUGINS_DIR / f"{name}.py"


def get_mcp_server_path(name: str) -> Path:
    return MCP_DIR / f"{name}.json"


def find_context_file(directory: Path = Path(".")) -> Optional[Path]:
    """Find IBUKUN.md or AGENTS.md in current or parent directories."""
    from ibukun.constants import CONTEXT_FILES
    current = directory.resolve()
    while True:
        for name in CONTEXT_FILES:
            path = current / name
            if path.exists():
                return path
        parent = current.parent
        if parent == current:
            break
        current = parent
    # Check global context
    global_ctx = APP_DIR / "context.md"
    return global_ctx if global_ctx.exists() else None


from typing import Optional
