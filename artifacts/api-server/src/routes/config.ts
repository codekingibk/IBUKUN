import { Router } from "express";
import { configService } from "../services/config";

const router = Router();

// GET /config
router.get("/config", async (req, res) => {
  try {
    const cfg = await configService.get();
    return res.json({
      provider: cfg.provider,
      model: cfg.model,
      sandbox_backend: cfg.sandboxBackend,
      memory_enabled: cfg.memoryEnabled,
      memory_nudge_interval: cfg.memoryNudgeInterval,
      auto_skills: cfg.autoSkills,
      personality: cfg.personality,
      context_file: cfg.contextFile ?? null,
      max_tokens: cfg.maxTokens,
      temperature: cfg.temperature,
    });
  } catch (err) {
    req.log.error({ err }, "get config error");
    return res.status(500).json({ error: "Failed to get config" });
  }
});

// PATCH /config
router.patch("/config", async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    if (body.provider !== undefined) updates.provider = body.provider;
    if (body.model !== undefined) updates.model = body.model;
    if (body.sandbox_backend !== undefined)
      updates.sandboxBackend = body.sandbox_backend;
    if (body.memory_enabled !== undefined)
      updates.memoryEnabled = body.memory_enabled;
    if (body.auto_skills !== undefined) updates.autoSkills = body.auto_skills;
    if (body.personality !== undefined) updates.personality = body.personality;
    if (body.max_tokens !== undefined) updates.maxTokens = body.max_tokens;
    if (body.temperature !== undefined)
      updates.temperature = body.temperature;

    const cfg = await configService.update(updates);
    return res.json({
      provider: cfg.provider,
      model: cfg.model,
      sandbox_backend: cfg.sandboxBackend,
      memory_enabled: cfg.memoryEnabled,
      memory_nudge_interval: cfg.memoryNudgeInterval,
      auto_skills: cfg.autoSkills,
      personality: cfg.personality,
      context_file: cfg.contextFile ?? null,
      max_tokens: cfg.maxTokens,
      temperature: cfg.temperature,
    });
  } catch (err) {
    req.log.error({ err }, "update config error");
    return res.status(500).json({ error: "Failed to update config" });
  }
});

export default router;
