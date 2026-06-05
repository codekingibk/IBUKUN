import { pgTable, text, serial, boolean, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const agentConfigTable = pgTable("agent_config", {
  id: serial("id").primaryKey(),
  provider: text("provider").default("qasimdev").notNull(),
  model: text("model").default("general").notNull(),
  sandboxBackend: text("sandbox_backend").default("local").notNull(),
  memoryEnabled: boolean("memory_enabled").default(true).notNull(),
  memoryNudgeInterval: integer("memory_nudge_interval").default(300).notNull(),
  autoSkills: boolean("auto_skills").default(true).notNull(),
  personality: text("personality").default("default").notNull(),
  contextFile: text("context_file"),
  maxTokens: integer("max_tokens").default(4096).notNull(),
  temperature: real("temperature").default(0.7).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAgentConfigSchema = createInsertSchema(agentConfigTable).omit({ id: true });
export type InsertAgentConfig = z.infer<typeof insertAgentConfigSchema>;
export type AgentConfig = typeof agentConfigTable.$inferSelect;
