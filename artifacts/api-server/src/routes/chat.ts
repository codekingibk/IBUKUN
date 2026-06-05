import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable, sessionsTable, memoryTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import { agentService } from "../services/agent";

const router = Router();

// POST /chat
router.post("/chat", async (req, res) => {
  try {
    const { content, session_id, provider, model } = req.body as {
      content: string;
      session_id?: string;
      provider?: string;
      model?: string;
    };

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ error: "content is required" });
    }

    let sessionId = session_id;

    // Create session if not provided
    if (!sessionId) {
      sessionId = randomUUID();
      await db.insert(sessionsTable).values({
        id: sessionId,
        name: `Session ${new Date().toLocaleString()}`,
        platform: "web",
      });
    }

    // Store user message
    await db.insert(messagesTable).values({
      sessionId,
      role: "user",
      content: content.trim(),
    });

    // Run agent
    const result = await agentService.chat(content.trim(), sessionId, {
      provider,
      model,
    });

    // Store assistant message
    await db.insert(messagesTable).values({
      sessionId,
      role: "assistant",
      content: result.content,
      model: result.model_used,
      tokens: result.tokens_used,
      toolCalls: result.tool_calls
        ? JSON.stringify(result.tool_calls)
        : undefined,
    });

    // Save to memory
    await db.insert(memoryTable).values({
      sessionId,
      content: `User: ${content.trim()}\nAssistant: ${result.content}`,
    });

    return res.json({
      content: result.content,
      session_id: sessionId,
      tokens_used: result.tokens_used,
      tool_calls: result.tool_calls ?? [],
      model_used: result.model_used,
      provider_used: result.provider_used,
    });
  } catch (err) {
    req.log.error({ err }, "chat error");
    return res.status(500).json({ error: "Failed to process message" });
  }
});

// GET /chat/history
router.get("/chat/history", async (req, res) => {
  try {
    const { session_id, limit = "50" } = req.query as {
      session_id?: string;
      limit?: string;
    };

    const limitNum = Math.min(parseInt(limit) || 50, 200);

    const conditions = session_id
      ? [eq(messagesTable.sessionId, session_id)]
      : [];

    const messages = await db
      .select()
      .from(messagesTable)
      .where(conditions.length > 0 ? conditions[0] : undefined)
      .orderBy(desc(messagesTable.createdAt))
      .limit(limitNum);

    return res.json(
      messages.reverse().map((m) => ({
        id: String(m.id),
        session_id: m.sessionId,
        role: m.role,
        content: m.content,
        created_at: m.createdAt.toISOString(),
        model: m.model ?? null,
        tokens: m.tokens ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "chat history error");
    return res.status(500).json({ error: "Failed to fetch history" });
  }
});

export default router;
