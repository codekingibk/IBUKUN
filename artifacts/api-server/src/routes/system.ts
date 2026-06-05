import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable, memoryTable, skillsTable, sessionsTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";
import { providerRegistry } from "../services/providers";
import { configService } from "../services/config";
import { toolRegistry } from "../services/tools";
import { gatewayService } from "../services/gateway";

const router = Router();
const startTime = Date.now();

// GET /stats
router.get("/stats", async (req, res) => {
  try {
    const [msgCount] = await db.select({ count: count() }).from(messagesTable);
    const [memCount] = await db.select({ count: count() }).from(memoryTable);
    const [skillCount] = await db.select({ count: count() }).from(skillsTable);
    const [sessionCount] = await db.select({ count: count() }).from(sessionsTable);

    const cfg = await configService.get();
    const enabledTools = toolRegistry
      .getAll()
      .filter((t) => t.enabled).length;
    const gatewayStatus = gatewayService.getStatus();

    return res.json({
      total_messages: Number(msgCount?.count ?? 0),
      active_sessions: Number(sessionCount?.count ?? 0),
      memory_entries: Number(memCount?.count ?? 0),
      skills_count: Number(skillCount?.count ?? 0),
      tools_enabled: enabledTools,
      uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
      current_provider: cfg.provider,
      current_model: cfg.model,
      gateway_running: gatewayStatus.running,
    });
  } catch (err) {
    req.log.error({ err }, "stats error");
    return res.status(500).json({ error: "Failed to get stats" });
  }
});

// GET /doctor
router.get("/doctor", async (req, res) => {
  try {
    const checks: Array<{
      name: string;
      status: string;
      message: string;
      details: string | null;
    }> = [];
    const recommendations: string[] = [];

    // DB check
    try {
      await db.select({ count: count() }).from(messagesTable);
      checks.push({
        name: "Database",
        status: "ok",
        message: "PostgreSQL connected",
        details: null,
      });
    } catch (e) {
      checks.push({
        name: "Database",
        status: "error",
        message: "Database connection failed",
        details: e instanceof Error ? e.message : null,
      });
      recommendations.push("Check DATABASE_URL environment variable");
    }

    // Local/optional providers — warnings from these don't affect overall status
    const LOCAL_OPTIONAL = new Set(["ollama", "lmstudio"]);

    // Provider checks
    for (const provider of providerRegistry.getAll()) {
      const isOptionalLocal = LOCAL_OPTIONAL.has(provider.id);
      try {
        const models = await provider.getAvailableModels();
        const hasModels = models.length > 0;
        checks.push({
          name: `Provider: ${provider.name}`,
          status: hasModels ? "ok" : (isOptionalLocal ? "info" : "warning"),
          message: hasModels
            ? `${models.length} models available`
            : isOptionalLocal
            ? "Not running (optional — start server to enable)"
            : "No models found",
          details: provider.isFree ? "Free provider" : null,
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        checks.push({
          name: `Provider: ${provider.name}`,
          status: isOptionalLocal ? "info" : (provider.isFree ? "warning" : "error"),
          message: isOptionalLocal
            ? "Not running (optional local provider)"
            : provider.isFree
            ? "Optional provider unavailable"
            : "Provider unavailable",
          details: msg,
        });
        if (!provider.isConfigured() && !provider.isFree && !isOptionalLocal) {
          recommendations.push(
            `Configure ${provider.name} with an API key via /providers/${provider.id}/configure`
          );
        }
      }
    }

    // Tool check
    const enabledTools = toolRegistry.getAll().filter((t) => t.enabled).length;
    checks.push({
      name: "Tools",
      status: enabledTools > 0 ? "ok" : "warning",
      message: `${enabledTools} tools enabled`,
      details: null,
    });

    // Overall: ignore "info" status checks (optional local providers)
    const scored = checks.filter((c) => c.status !== "info");
    const overall = scored.every((c) => c.status === "ok")
      ? "healthy"
      : scored.some((c) => c.status === "error")
      ? "degraded"
      : "warning";

    return res.json({ overall_status: overall, checks, recommendations });
  } catch (err) {
    req.log.error({ err }, "doctor error");
    return res.status(500).json({ error: "Failed to run diagnostics" });
  }
});

export default router;
