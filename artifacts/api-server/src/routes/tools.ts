import { Router } from "express";
import { toolRegistry } from "../services/tools";

const router = Router();

// GET /tools
router.get("/tools", async (req, res) => {
  try {
    const tools = toolRegistry.getAll();
    return res.json(tools);
  } catch (err) {
    req.log.error({ err }, "list tools error");
    return res.status(500).json({ error: "Failed to list tools" });
  }
});

// POST /tools/:name/toggle
router.post("/tools/:name/toggle", async (req, res) => {
  try {
    const { name } = req.params;
    const { enabled } = req.body as { enabled: boolean };
    const tool = toolRegistry.toggle(name!, enabled);
    if (!tool) return res.status(404).json({ error: "Tool not found" });
    return res.json(tool);
  } catch (err) {
    req.log.error({ err }, "toggle tool error");
    return res.status(500).json({ error: "Failed to toggle tool" });
  }
});

export default router;
