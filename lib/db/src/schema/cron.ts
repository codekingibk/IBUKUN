import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cronJobsTable = pgTable("cron_jobs", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  schedule: text("schedule").notNull(),
  naturalLanguage: text("natural_language"),
  task: text("task").notNull(),
  targetPlatform: text("target_platform"),
  enabled: boolean("enabled").default(true).notNull(),
  runCount: integer("run_count").default(0).notNull(),
  lastRun: timestamp("last_run"),
  nextRun: timestamp("next_run"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCronJobSchema = createInsertSchema(cronJobsTable);
export type InsertCronJob = z.infer<typeof insertCronJobSchema>;
export type CronJob = typeof cronJobsTable.$inferSelect;
