---
name: Doctor status — optional local providers
description: How to prevent Ollama/LM Studio from degrading overall_status when they're not running
---

## Rule
Ollama (`id: "ollama"`) and LM Studio (`id: "lmstudio"`) are optional local providers.
When they are not running, their check status should be `"info"` (not `"warning"` or `"error"`).
The overall_status computation must filter out `"info"` entries before deciding healthy/warning/degraded.

```ts
const LOCAL_OPTIONAL = new Set(["ollama", "lmstudio"]);
// ...
const scored = checks.filter((c) => c.status !== "info");
const overall = scored.every((c) => c.status === "ok") ? "healthy"
  : scored.some((c) => c.status === "error") ? "degraded"
  : "warning";
```

**Why:** These providers are never going to be "available" in a cloud/hosted environment. Treating their absence as a warning permanently degrades overall_status, alarming users who have a healthy system.

**How to apply:** Any new optional/local provider added to the registry should be added to `LOCAL_OPTIONAL` in `system.ts` doctor route.
