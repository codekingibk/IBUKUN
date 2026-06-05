import { db } from "@workspace/db";
import { agentConfigTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export type ConfigUpdate = Partial<{
  provider: string;
  model: string;
  sandboxBackend: string;
  memoryEnabled: boolean;
  memoryNudgeInterval: number;
  autoSkills: boolean;
  personality: string;
  contextFile: string | null;
  maxTokens: number;
  temperature: number;
}>;

class ConfigService {
  private cache: typeof agentConfigTable.$inferSelect | null = null;

  async get() {
    if (this.cache) return this.cache;
    const rows = await db.select().from(agentConfigTable).limit(1);
    if (rows.length === 0) {
      const [inserted] = await db.insert(agentConfigTable).values({}).returning();
      this.cache = inserted!;
    } else {
      this.cache = rows[0]!;
    }
    return this.cache;
  }

  async update(updates: ConfigUpdate) {
    const current = await this.get();
    const [updated] = await db
      .update(agentConfigTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(agentConfigTable.id, current.id))
      .returning();
    this.cache = updated!;
    return updated!;
  }
}

export const configService = new ConfigService();
