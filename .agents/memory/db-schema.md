---
name: IBUKUN DB schema and seeding
description: Drizzle schema tables and seeding requirements for initial data
---

# IBUKUN Database Schema

Tables: sessions, messages, memory_entries, skills, cron_jobs, agent_config, mcp_servers, platforms

## Seeding Required on Fresh DB
Must insert platform rows (telegram, discord, slack, whatsapp, signal, email) and one agent_config row using `ON CONFLICT DO NOTHING`.

**Why:** These don't auto-seed from drizzle-kit push. Missing platforms causes /api/gateway/platforms to return [].

**How to apply:** Run seed SQL after `pnpm --filter @workspace/db run push` in new environments.
