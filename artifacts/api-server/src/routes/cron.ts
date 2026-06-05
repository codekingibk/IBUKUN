import { Router } from "express";
import { db } from "@workspace/db";
import { cronJobsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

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
