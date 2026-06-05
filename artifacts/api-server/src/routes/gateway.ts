import { Router } from "express";
import { db } from "@workspace/db";
import { platformsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { gatewayService } from "../services/gateway";

const router = Router();

// GET /gateway/status
router.get("/gateway/status", async (req, res) => {
  try {
    const status = gatewayService.getStatus();
    const [{ total }] = await db
      .select({ total: sql<number>`SUM(${platformsTable.messageCount})` })
      .from(platformsTable);
    return res.json({
      running: status.running,
      enabled_platforms: status.enabledPlatforms,
      total_messages: Number(total ?? 0),
      uptime_seconds: status.uptimeSeconds ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "gateway status error");
    return res.status(500).json({ error: "Failed to get gateway status" });
  }
});

// GET /gateway/platforms
router.get("/gateway/platforms", async (req, res) => {
  try {
    const platforms = await db.select().from(platformsTable);
    return res.json(
      platforms.map((p) => ({
        name: p.name,
        display_name: p.displayName,
        enabled: p.enabled,
        configured: p.configured,
        status: p.status,
        message_count: p.messageCount,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "list platforms error");
    return res.status(500).json({ error: "Failed to list platforms" });
  }
});

// POST /gateway/platforms/:name/toggle
router.post("/gateway/platforms/:name/toggle", async (req, res) => {
  try {
    const { name } = req.params;
    const { enabled } = req.body as { enabled: boolean };
    const [platform] = await db
      .update(platformsTable)
      .set({ enabled })
      .where(eq(platformsTable.name, name!))
      .returning();
    if (!platform)
      return res.status(404).json({ error: "Platform not found" });
    return res.json({
      name: platform.name,
      display_name: platform.displayName,
      enabled: platform.enabled,
      configured: platform.configured,
      status: platform.status,
      message_count: platform.messageCount,
    });
  } catch (err) {
    req.log.error({ err }, "toggle platform error");
    return res.status(500).json({ error: "Failed to toggle platform" });
  }
});

export default router;
