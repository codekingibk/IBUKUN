import { Router } from "express";
import { db } from "@workspace/db";
import { sessionsTable, messagesTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

// GET /sessions
router.get("/sessions", async (req, res) => {
  try {
    const sessions = await db
      .select()
      .from(sessionsTable)
      .orderBy(desc(sessionsTable.updatedAt));

    const result = await Promise.all(
      sessions.map(async (s) => {
        const [msgCount] = await db
          .select({ count: count() })
          .from(messagesTable)
          .where(eq(messagesTable.sessionId, s.id));
        return {
          id: s.id,
          name: s.name,
          created_at: s.createdAt.toISOString(),
          updated_at: s.updatedAt?.toISOString() ?? null,
          message_count: Number(msgCount?.count ?? 0),
          platform: s.platform ?? null,
        };
      })
    );

    return res.json(result);
  } catch (err) {
    req.log.error({ err }, "list sessions error");
    return res.status(500).json({ error: "Failed to list sessions" });
  }
});

// POST /sessions
router.post("/sessions", async (req, res) => {
  try {
    const { name } = req.body as { name: string };
    if (!name?.trim()) {
      return res.status(400).json({ error: "name is required" });
    }
    const id = randomUUID();
    const [session] = await db
      .insert(sessionsTable)
      .values({ id, name: name.trim(), platform: "web" })
      .returning();
    return res.status(201).json({
      id: session!.id,
      name: session!.name,
      created_at: session!.createdAt.toISOString(),
      updated_at: null,
      message_count: 0,
      platform: session!.platform ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "create session error");
    return res.status(500).json({ error: "Failed to create session" });
  }
});

// DELETE /sessions/:id
router.delete("/sessions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(messagesTable).where(eq(messagesTable.sessionId, id!));
    await db.delete(sessionsTable).where(eq(sessionsTable.id, id!));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "delete session error");
    return res.status(500).json({ error: "Failed to delete session" });
  }
});

export default router;
