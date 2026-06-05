import { Router } from "express";
import { pluginRegistry } from "../services/plugins";

const router = Router();

// GET /plugins
router.get("/plugins", async (req, res) => {
  try {
    return res.json(pluginRegistry.getAll());
  } catch (err) {
    req.log.error({ err }, "list plugins error");
    return res.status(500).json({ error: "Failed to list plugins" });
  }
});

// POST /plugins/:name/toggle
router.post("/plugins/:name/toggle", async (req, res) => {
  try {
    const { name } = req.params;
    const { enabled } = req.body as { enabled: boolean };
    const plugin = pluginRegistry.toggle(name!, enabled);
    if (!plugin) return res.status(404).json({ error: "Plugin not found" });
    return res.json(plugin);
  } catch (err) {
    req.log.error({ err }, "toggle plugin error");
    return res.status(500).json({ error: "Failed to toggle plugin" });
  }
});

export default router;
