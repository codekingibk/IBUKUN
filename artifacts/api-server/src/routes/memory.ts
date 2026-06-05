import { Router } from "express";
import { db } from "@workspace/db";
import { memoryTable } from "@workspace/db";
import { desc, count, min, max, sql } from "drizzle-orm";

const router = Router();

// GET /memory
router.get("/memory", async (req, res) => {
  try {
    const { limit = "20" } = req.query as { limit?: string };
    const limitNum = Math.min(parseInt(limit) || 20, 100);
    const entries = await db
      .select()
      .from(memoryTable)
      .orderBy(desc(memoryTable.createdAt))
      .limit(limitNum);
    return res.json(
      entries.map((e) => ({
        id: String(e.id),
        content: e.content,
        summary: e.summary ?? null,
        session_id: e.sessionId,
        created_at: e.createdAt.toISOString(),
        relevance_score: e.relevanceScore ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "list memory error");
    return res.status(500).json({ error: "Failed to list memory" });
  }
});

// DELETE /memory
router.delete("/memory", async (req, res) => {
  try {
    await db.delete(memoryTable);
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "clear memory error");
    return res.status(500).json({ error: "Failed to clear memory" });
  }
});

// POST /memory/search
router.post("/memory/search", async (req, res) => {
  try {
    const { query, limit = 10 } = req.body as {
      query: string;
      limit?: number;
    };
    if (!query?.trim()) {
      return res.status(400).json({ error: "query is required" });
    }
    const limitNum = Math.min(limit || 10, 50);
    const lowerQuery = query.toLowerCase();

    // Postgres full-text search simulation using ILIKE
    const results = await db
      .select()
      .from(memoryTable)
      .where(sql`LOWER(${memoryTable.content}) LIKE ${'%' + lowerQuery + '%'}`)
      .orderBy(desc(memoryTable.createdAt))
      .limit(limitNum);

    return res.json(
      results.map((e) => ({
        id: String(e.id),
        content: e.content,
        summary: e.summary ?? null,
        session_id: e.sessionId,
        created_at: e.createdAt.toISOString(),
        relevance_score: 1.0,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "search memory error");
    return res.status(500).json({ error: "Failed to search memory" });
  }
});

// GET /memory/stats
router.get("/memory/stats", async (req, res) => {
  try {
    const [stats] = await db
      .select({
        total: count(),
        oldest: min(memoryTable.createdAt),
        newest: max(memoryTable.createdAt),
      })
      .from(memoryTable);

    const [sessionCount] = await db
      .select({ count: sql<number>`COUNT(DISTINCT ${memoryTable.sessionId})` })
      .from(memoryTable);

    return res.json({
      total_entries: Number(stats?.total ?? 0),
      total_sessions: Number(sessionCount?.count ?? 0),
      oldest_entry: stats?.oldest?.toISOString() ?? null,
      newest_entry: stats?.newest?.toISOString() ?? null,
      size_bytes: 0,
    });
  } catch (err) {
    req.log.error({ err }, "memory stats error");
    return res.status(500).json({ error: "Failed to get memory stats" });
  }
});

export default router;
