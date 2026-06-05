"""Skills management — store, load, execute, and auto-generate skills."""
import json
import importlib.util
from pathlib import Path
from typing import Optional
from ibukun.constants import SKILLS_DIR
from ibukun.exceptions import SkillError


class SkillManager:
    """
    Manages IBUKUN skills — reusable Python functions created from agent interactions.
    Skills are stored as .py + .json metadata files.
    """

    def __init__(self, skills_dir: Optional[Path] = None):
        self.skills_dir = skills_dir or SKILLS_DIR
        self.skills_dir.mkdir(parents=True, exist_ok=True)

    def list_skills(self) -> list[dict]:
        """List all available skills."""
        skills = []
        for meta_file in self.skills_dir.glob("*.json"):
            try:
                with open(meta_file) as f:
                    meta = json.load(f)
                skills.append(meta)
            except Exception:
                continue
        return sorted(skills, key=lambda s: s.get("name", ""))

    def get_skill(self, name: str) -> Optional[dict]:
        """Get skill metadata."""
        meta_path = self.skills_dir / f"{name}.json"
        if not meta_path.exists():
            return None
        with open(meta_path) as f:
            return json.load(f)

    def create_skill(self, name: str, description: str, code: str, auto_generated: bool = False) -> dict:
        """Create a new skill."""
        # Validate name
        if not name.isidentifier():
            raise SkillError(f"Invalid skill name: '{name}'. Use alphanumeric characters and underscores.")

        py_path = self.skills_dir / f"{name}.py"
        meta_path = self.skills_dir / f"{name}.json"

        py_path.write_text(code, encoding="utf-8")

        meta = {
            "name": name,
            "description": description,
            "code": code,
            "auto_generated": auto_generated,
            "usage_count": 0,
            "created_at": __import__("time").time(),
        }
        with open(meta_path, "w") as f:
            json.dump(meta, f, indent=2)

        return meta

    def delete_skill(self, name: str) -> bool:
        """Delete a skill."""
        deleted = False
        for ext in (".py", ".json"):
            path = self.skills_dir / f"{name}{ext}"
            if path.exists():
                path.unlink()
                deleted = True
        return deleted

    def execute_skill(self, name: str, **kwargs) -> str:
        """Execute a skill with given arguments."""
        py_path = self.skills_dir / f"{name}.py"
        if not py_path.exists():
            raise SkillError(f"Skill '{name}' not found. Run 'ibukun skills list' to see available skills.")

        spec = importlib.util.spec_from_file_location(name, py_path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)

        if not hasattr(module, name):
            raise SkillError(f"Skill '{name}' must define a function named '{name}'")

        func = getattr(module, name)
        result = func(**kwargs)

        # Track usage
        meta_path = self.skills_dir / f"{name}.json"
        if meta_path.exists():
            with open(meta_path) as f:
                meta = json.load(f)
            meta["usage_count"] = meta.get("usage_count", 0) + 1
            with open(meta_path, "w") as f:
                json.dump(meta, f, indent=2)

        return str(result)

    def auto_generate(self, conversation: list[dict], provider_id: str = "qasimdev") -> Optional[dict]:
        """
        Auto-generate a skill from a conversation pattern.
        Triggered after 3+ tool calls or 5+ messages in a session.
        """
        if len(conversation) < 6:
            return None

        # Extract the task pattern
        user_messages = [m["content"] for m in conversation if m["role"] == "user"]
        assistant_messages = [m["content"] for m in conversation if m["role"] == "assistant"]

        if not user_messages:
            return None

        return None  # Skill auto-generation requires LLM call
