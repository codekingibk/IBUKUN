"""Context file management — loads IBUKUN.md / AGENTS.md from project directories."""
from pathlib import Path
from typing import Optional
from ibukun.constants import CONTEXT_FILES, APP_DIR


class ContextManager:
    """
    Loads context files from current directory and global ~/.ibukun/context.md.
    Injects them into the system prompt for project-aware conversations.
    """

    def load(self, directory: Path = Path(".")) -> Optional[str]:
        """Load context from IBUKUN.md or AGENTS.md if it exists."""
        parts = []

        # Global context
        global_ctx = APP_DIR / "context.md"
        if global_ctx.exists():
            parts.append(global_ctx.read_text(encoding="utf-8"))

        # Local context (search up directory tree)
        local_ctx = self._find_context(directory)
        if local_ctx and local_ctx != global_ctx:
            parts.append(f"# Local Context ({local_ctx.name})\n" + local_ctx.read_text(encoding="utf-8"))

        return "\n\n".join(parts) if parts else None

    def _find_context(self, directory: Path) -> Optional[Path]:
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
        return None
