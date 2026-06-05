"""
Persistent memory using SQLite with FTS5 full-text search.
Implements cross-session memory with LLM-powered summarization.
"""
import sqlite3
import json
import time
from pathlib import Path
from typing import Optional
from ibukun.constants import MEMORY_DB


class MemoryStore:
    """
    FTS5-backed persistent memory store.
    Survives across sessions, searchable by full-text query.
    """

    def __init__(self, db_path: Optional[Path] = None):
        self.db_path = db_path or MEMORY_DB
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _init_db(self):
        with self._conn() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS memories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    content TEXT NOT NULL,
                    summary TEXT,
                    tags TEXT DEFAULT '[]',
                    created_at REAL NOT NULL,
                    relevance_score REAL DEFAULT 1.0
                )
            """)
            # FTS5 virtual table for full-text search
            conn.execute("""
                CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts
                USING fts5(content, summary, content_rowid=id)
            """)
            # Sessions table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    platform TEXT DEFAULT 'cli',
                    created_at REAL NOT NULL,
                    updated_at REAL NOT NULL
                )
            """)
            # Trigger to keep FTS in sync
            conn.execute("""
                CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
                    INSERT INTO memories_fts(rowid, content, summary) 
                    VALUES (new.id, new.content, COALESCE(new.summary, ''));
                END
            """)
            conn.execute("""
                CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
                    DELETE FROM memories_fts WHERE rowid = old.id;
                END
            """)
            conn.commit()

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def store(self, session_id: str, content: str, summary: Optional[str] = None) -> int:
        """Store a memory entry."""
        with self._conn() as conn:
            cur = conn.execute(
                "INSERT INTO memories (session_id, content, summary, created_at) VALUES (?, ?, ?, ?)",
                (session_id, content, summary, time.time())
            )
            conn.commit()
            return cur.lastrowid

    def search(self, query: str, limit: int = 10) -> list[dict]:
        """Full-text search across all memories."""
        with self._conn() as conn:
            results = conn.execute("""
                SELECT m.*, rank
                FROM memories_fts
                JOIN memories m ON memories_fts.rowid = m.id
                WHERE memories_fts MATCH ?
                ORDER BY rank
                LIMIT ?
            """, (query, limit)).fetchall()
            return [dict(r) for r in results]

    def get_recent(self, session_id: Optional[str] = None, limit: int = 20) -> list[dict]:
        """Get recent memories, optionally filtered by session."""
        with self._conn() as conn:
            if session_id:
                rows = conn.execute(
                    "SELECT * FROM memories WHERE session_id = ? ORDER BY created_at DESC LIMIT ?",
                    (session_id, limit)
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM memories ORDER BY created_at DESC LIMIT ?",
                    (limit,)
                ).fetchall()
            return [dict(r) for r in rows]

    def get_stats(self) -> dict:
        """Get memory statistics."""
        with self._conn() as conn:
            total = conn.execute("SELECT COUNT(*) FROM memories").fetchone()[0]
            sessions = conn.execute("SELECT COUNT(DISTINCT session_id) FROM memories").fetchone()[0]
            oldest = conn.execute("SELECT MIN(created_at) FROM memories").fetchone()[0]
            newest = conn.execute("SELECT MAX(created_at) FROM memories").fetchone()[0]
            return {
                "total_entries": total,
                "total_sessions": sessions,
                "oldest_entry": oldest,
                "newest_entry": newest,
            }

    def clear(self):
        """Clear all memories."""
        with self._conn() as conn:
            conn.execute("DELETE FROM memories")
            conn.execute("DELETE FROM memories_fts")
            conn.commit()

    def export_json(self, path: Path):
        """Export memories to JSON."""
        memories = self.get_recent(limit=99999)
        with open(path, "w") as f:
            json.dump(memories, f, indent=2)

    def import_json(self, path: Path):
        """Import memories from JSON."""
        with open(path) as f:
            memories = json.load(f)
        for m in memories:
            self.store(m["session_id"], m["content"], m.get("summary"))
