import { Router } from "express";
import { providerRegistry } from "../services/providers";
import { configService } from "../services/config";

const router = Router();

// GET /models
router.get("/models", async (req, res) => {
  try {
    const providers = providerRegistry.getAll();
    const results = await Promise.all(
      providers.map(async (p) => {
        try {
          const models = await p.getAvailableModels();
          return {
            provider: p.id,
            models,
            status: "available",
            error: null,
          };
        } catch (e) {
          return {
            provider: p.id,
            models: [] as string[],
            status: "error",
            error: e instanceof Error ? e.message : "Unknown error",
          };
        }
      })
    );
    return res.json({
      providers: results,
      total_count: results.reduce((sum, r) => sum + r.models.length, 0),
    });
  } catch (err) {
    req.log.error({ err }, "list models error");
    return res.status(500).json({ error: "Failed to list models" });
  }
});

// GET /models/current
router.get("/models/current", async (req, res) => {
  try {
    const cfg = await configService.get();
    const provider = providerRegistry.get(cfg.provider);
    return res.json({
      provider: cfg.provider,
      model: cfg.model,
      supports_tools: provider?.supportsTools() ?? false,
      supports_vision: provider?.supportsVision() ?? false,
    });
  } catch (err) {
    req.log.error({ err }, "get current model error");
    return res.status(500).json({ error: "Failed to get current model" });
  }
});

// POST /models/switch
router.post("/models/switch", async (req, res) => {
  try {
    const { provider, model } = req.body as {
      provider: string;
      model: string;
    };
    if (!provider || !model) {
      return res.status(400).json({ error: "provider and model are required" });
    }
    const p = providerRegistry.get(provider);
    if (!p) {
      return res.status(400).json({ error: `Unknown provider: ${provider}` });
    }
    await configService.update({ provider, model });
    return res.json({
      provider,
      model,
      supports_tools: p.supportsTools(),
      supports_vision: p.supportsVision(),
    });
  } catch (err) {
    req.log.error({ err }, "switch model error");
    return res.status(500).json({ error: "Failed to switch model" });
  }
});

// GET /providers
router.get("/providers", async (req, res) => {
  try {
    const providers = providerRegistry.getAll();
    const result = providers.map((p) => ({
      id: p.id,
      name: p.name,
      status: p.getStatus(),
      configured: p.isConfigured(),
      base_url: p.baseUrl ?? null,
      model_count: p.getDefaultModels().length,
      description: p.description,
      is_free: p.isFree,
    }));
    return res.json(result);
  } catch (err) {
    req.log.error({ err }, "list providers error");
    return res.status(500).json({ error: "Failed to list providers" });
  }
});

// POST /providers/:id/configure
router.post("/providers/:id/configure", async (req, res) => {
  try {
    const { id } = req.params;
    const { api_key, base_url } = req.body as {
      api_key?: string;
      base_url?: string;
    };
    const provider = providerRegistry.get(id!);
    if (!provider) {
      return res.status(404).json({ error: `Provider not found: ${id}` });
    }
    await provider.configure({ apiKey: api_key, baseUrl: base_url });
    return res.json({
      id: provider.id,
      name: provider.name,
      status: provider.getStatus(),
      configured: provider.isConfigured(),
      base_url: provider.baseUrl ?? null,
      model_count: provider.getDefaultModels().length,
      description: provider.description,
      is_free: provider.isFree,
    });
  } catch (err) {
    req.log.error({ err }, "configure provider error");
    return res.status(500).json({ error: "Failed to configure provider" });
  }
});

export default router;
