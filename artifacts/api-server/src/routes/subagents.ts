import { Router } from "express";
import { randomUUID } from "crypto";
import { agentService } from "../services/agent";

export interface SubagentTask {
  id: string;
  task: string;
  status: "running" | "completed" | "failed" | "cancelled";
  created_at: string;
  completed_at: string | null;
  result: string | null;
  error: string | null;
  session_id: string;
  tokens_used: number;
  model_used: string;
  provider_used: string;
}

const subagents = new Map<string, SubagentTask>();

const router = Router();

// GET /subagents
router.get("/subagents", (_req, res) => {
  const list = Array.from(subagents.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return res.json(list);
});

// POST /subagents — spawn an isolated subagent
router.post("/subagents", async (req, res) => {
  const { task, provider, model } = req.body as {
    task?: string;
    provider?: string;
    model?: string;
  };

  if (!task?.trim()) {
    return res.status(400).json({ error: "task is required" });
  }

  const id = randomUUID();
  const sessionId = randomUUID();

  const subagent: SubagentTask = {
    id,
    task: task.trim(),
    status: "running",
    created_at: new Date().toISOString(),
    completed_at: null,
    result: null,
    error: null,
    session_id: sessionId,
    tokens_used: 0,
    model_used: model ?? "general",
    provider_used: provider ?? "qasimdev",
  };

  subagents.set(id, subagent);

  // Run async — isolated context, no shared conversation
  void agentService
    .chat(task.trim(), sessionId, { provider, model })
    .then((result) => {
      subagent.status = "completed";
      subagent.completed_at = new Date().toISOString();
      subagent.result = result.content;
      subagent.tokens_used = result.tokens_used;
      subagent.model_used = result.model_used;
      subagent.provider_used = result.provider_used;
    })
    .catch((err) => {
      subagent.status = "failed";
      subagent.completed_at = new Date().toISOString();
      subagent.error = err instanceof Error ? err.message : "Unknown error";
    });

  return res.status(202).json(subagent);
});

// DELETE /subagents/:id
router.delete("/subagents/:id", (req, res) => {
  const { id } = req.params;
  const subagent = subagents.get(id!);
  if (!subagent) return res.status(404).json({ error: "Subagent not found" });
  subagent.status = "cancelled";
  subagent.completed_at = new Date().toISOString();
  subagents.delete(id!);
  return res.status(204).send();
});

// DELETE /subagents — clear completed
router.delete("/subagents", (_req, res) => {
  for (const [id, s] of subagents) {
    if (s.status !== "running") subagents.delete(id);
  }
  return res.status(204).send();
});

export default router;
