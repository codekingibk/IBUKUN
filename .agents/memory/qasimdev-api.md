---
name: QasimDev API working endpoints
description: The only confirmed working QasimDev API endpoint and its exact request/response format
---

# QasimDev API — Working Endpoints

**Base URL:** `https://api.qasimdev.dpdns.org`

## Working: /api/groq/advanced

- **Method:** GET
- **Params:** `apiKey=qasim-dev`, `text=<message>`, `model=<groq model id>`
- **Response:** `{ success: true, data: { result: "...", usage: { total_tokens: N } } }`
- **Timeout:** 30s recommended

### Model IDs (Groq)
- `llama-3.1-8b-instant` — fast, default
- `llama-3.3-70b-versatile` — slower, better
- `mixtral-8x7b-32768` — code

**Why:** `/api/ai/chat`, `/api/gemini`, `/api/mistral`, `/api/kimi` all return 404. Only Groq advanced endpoint is live.

**How to apply:** When calling QasimDev for chat, always use `/api/groq/advanced` with `text` param, not `query`.
