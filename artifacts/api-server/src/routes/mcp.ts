import { Router } from "express";
import { db } from "@workspace/db";
import { mcpServersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

// GET /mcp
router.get("/mcp", async (req, res) => {
  try {
    const servers = await db.select().from(mcpServersTable);
    return res.json(
      servers.map((s) => ({
        id: s.id,
        name: s.name,
        url: s.url,
        status: s.status,
        tool_count: s.toolCount,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "list mcp error");
    return res.status(500).json({ error: "Failed to list MCP servers" });
  }
});

// POST /mcp
router.post("/mcp", async (req, res) => {
  try {
    const { name, url } = req.body as { name: string; url: string };
    if (!name?.trim() || !url?.trim()) {
      return res.status(400).json({ error: "name and url are required" });
    }
    const id = randomUUID();
    const [server] = await db
      .insert(mcpServersTable)
      .values({ id, name: name.trim(), url: url.trim(), status: "connecting" })
      .returning();
    return res.status(201).json({
      id: server!.id,
      name: server!.name,
      url: server!.url,
      status: server!.status,
      tool_count: server!.toolCount,
    });
  } catch (err) {
    req.log.error({ err }, "add mcp error");
    return res.status(500).json({ error: "Failed to add MCP server" });
  }
});

// DELETE /mcp/:id
router.delete("/mcp/:id", async (req, res) => {
  try {
    await db.delete(mcpServersTable).where(eq(mcpServersTable.id, req.params.id!));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "remove mcp error");
    return res.status(500).json({ error: "Failed to remove MCP server" });
  }
});

export default router;
