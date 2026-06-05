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

// GET /chat/stream — SSE streaming endpoint
router.get("/chat/stream", async (req, res) => {
  const { content, session_id, provider, model } = req.query as {
    content?: string;
    session_id?: string;
    provider?: string;
    model?: string;
  };

  if (!content?.trim()) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (data: object) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    if (typeof (res as unknown as { flush?: () => void }).flush === "function") {
      (res as unknown as { flush: () => void }).flush();
    }
  };

  let sessionId = session_id;

  try {
    if (!sessionId) {
      sessionId = randomUUID();
      await db.insert(sessionsTable).values({
        id: sessionId,
        name: `Session ${new Date().toLocaleString()}`,
        platform: "web",
      });
    }

    await db.insert(messagesTable).values({
      sessionId,
      role: "user",
      content: content.trim(),
    });

    send({ type: "session", session_id: sessionId });

    const result = await agentService.chat(content.trim(), sessionId, { provider, model });

    // Stream word-by-word for natural feel
    const words = result.content.split(/(\s+)/);
    for (const chunk of words) {
      if (chunk) {
        send({ type: "token", text: chunk });
        await new Promise<void>((r) => setTimeout(r, 15));
      }
    }

    await db.insert(messagesTable).values({
      sessionId,
      role: "assistant",
      content: result.content,
      model: result.model_used,
      tokens: result.tokens_used,
      toolCalls: result.tool_calls?.length
        ? JSON.stringify(result.tool_calls)
        : undefined,
    });

    await db.insert(memoryTable).values({
      sessionId,
      content: `User: ${content.trim()}\nAssistant: ${result.content}`,
    });

    send({
      type: "done",
      content: result.content,
      tokens_used: result.tokens_used,
      model_used: result.model_used,
      provider_used: result.provider_used,
      tool_calls: result.tool_calls ?? [],
    });
  } catch (err) {
    req.log.error({ err }, "chat stream error");
    send({ type: "error", message: err instanceof Error ? err.message : "Agent error" });
  }

  res.end();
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
