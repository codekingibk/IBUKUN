import { Router } from "express";
import { db } from "@workspace/db";
import { cronJobsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

// POST /cron/parse — natural language → cron expression via AI
router.post("/cron/parse", async (req, res) => {
  try {
    const { natural_language } = req.body as { natural_language?: string };
    if (!natural_language?.trim()) {
      return res.status(400).json({ error: "natural_language is required" });
    }
    const prompt = `Convert the following schedule description to a standard 5-field cron expression. Reply with ONLY the cron expression, nothing else.\n\nSchedule: "${natural_language}"\n\nExamples:\n- "every hour" → 0 * * * *\n- "every day at 9am" → 0 9 * * *\n- "every monday at noon" → 0 12 * * 1\n- "every 30 minutes" → */30 * * * *\n- "every weekday at 8am" → 0 8 * * 1-5`;
    const url = new URL("https://api.qasimdev.dpdns.org/api/groq/advanced");
    url.searchParams.set("apiKey", "qasim-dev");
    url.searchParams.set("model", "llama-3.1-8b-instant");
    url.searchParams.set("text", prompt);
    const apiRes = await globalThis.fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    const data = await apiRes.json() as Record<string, unknown>;
    const inner = data["data"] as Record<string, unknown> | undefined;
    const raw = String(inner?.["result"] ?? "0 * * * *").trim();
    const match = raw.match(/[\d\*][^\n\r]*/);
    const expression = match?.[0]?.trim() ?? "0 * * * *";
    return res.json({ expression, natural_language });
  } catch (err) {
    req.log.error({ err }, "cron parse error");
    return res.json({ expression: "0 * * * *", natural_language: req.body.natural_language });
  }
});

function formatJob(j: typeof cronJobsTable.$inferSelect) {
  return {
    id: j.id,
    name: j.name,
    schedule: j.schedule,
    natural_language: j.naturalLanguage ?? null,
    enabled: j.enabled,
    created_at: j.createdAt.toISOString(),
    last_run: j.lastRun?.toISOString() ?? null,
    next_run: j.nextRun?.toISOString() ?? null,
    run_count: j.runCount,
    target_platform: j.targetPlatform ?? null,
  };
}

// GET /cron
router.get("/cron", async (req, res) => {
  try {
    const jobs = await db
      .select()
      .from(cronJobsTable)
      .orderBy(desc(cronJobsTable.createdAt));
    return res.json(jobs.map(formatJob));
  } catch (err) {
    req.log.error({ err }, "list cron error");
    return res.status(500).json({ error: "Failed to list cron jobs" });
  }
});

// POST /cron
router.post("/cron", async (req, res) => {
  try {
    const { name, schedule, task, target_platform } = req.body as {
      name: string;
      schedule: string;
      task: string;
      target_platform?: string;
    };
    if (!name?.trim() || !schedule?.trim() || !task?.trim()) {
      return res
        .status(400)
        .json({ error: "name, schedule, and task are required" });
    }
    const id = randomUUID();
    const [job] = await db
      .insert(cronJobsTable)
      .values({
        id,
        name: name.trim(),
        schedule: schedule.trim(),
        naturalLanguage: schedule.trim(),
        task: task.trim(),
        targetPlatform: target_platform,
      })
      .returning();
    return res.status(201).json(formatJob(job!));
  } catch (err) {
    req.log.error({ err }, "create cron error");
    return res.status(500).json({ error: "Failed to create cron job" });
  }
});

// DELETE /cron/:id
router.delete("/cron/:id", async (req, res) => {
  try {
    await db
      .delete(cronJobsTable)
      .where(eq(cronJobsTable.id, req.params.id!));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "delete cron error");
    return res.status(500).json({ error: "Failed to delete cron job" });
  }
});

// POST /cron/:id/toggle
router.post("/cron/:id/toggle", async (req, res) => {
  try {
    const { enabled } = req.body as { enabled: boolean };
    const [job] = await db
      .update(cronJobsTable)
      .set({ enabled })
      .where(eq(cronJobsTable.id, req.params.id!))
      .returning();
    if (!job) return res.status(404).json({ error: "Job not found" });
    return res.json(formatJob(job));
  } catch (err) {
    req.log.error({ err }, "toggle cron error");
    return res.status(500).json({ error: "Failed to toggle cron job" });
  }
});

export default router;
