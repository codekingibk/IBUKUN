# IBUKUN — Autonomous AI Agent Platform

> "Not a coding copilot tethered to an IDE or a chatbot wrapper around a single API.  
> An autonomous agent that lives on your server, remembers what it learns, and gets more capable the longer it runs."

MIT License | Compatible with Hermes Agent by Nous Research

## Quick Start

```bash
# No API key required — works out of the box with QasimDev free provider
pip install ibukun
ibukun                    # Start interactive chat
ibukun doctor             # Verify all providers
ibukun model list         # List all available models
```

## Web Dashboard

```bash
pip install "ibukun[web]"
ibukun web                # Open http://localhost:8000
```

## Providers (14+ supported)

| Provider | Free? | Models |
|----------|-------|--------|
| QasimDev | Yes (default) | general, groq-llama-70b, gemini, mistral, kimi |
| Ollama | Yes (local) | Any installed model |
| LM Studio | Yes (local) | Any loaded model |
| OpenAI | API key | GPT-4o, GPT-4, GPT-3.5 |
| Anthropic | API key | Claude 3.5 Sonnet/Haiku, Claude 3 Opus |
| Google Gemini | API key | Gemini 1.5 Pro/Flash |
| OpenRouter | API key | 200+ models |
| Hugging Face | API key | Inference API models |
| NovitaAI | API key | Llama, Mixtral |
| NVIDIA NIM | API key | Nemotron, Llama |
| Kimi/Moonshot | API key | Long context models |
| MiniMax | API key | abab models |

```bash
# Switch providers
ibukun model openai:gpt-4o
ibukun model anthropic:claude-3-5-sonnet-20241022
ibukun model ollama:llama3.2       # Requires ollama installed
ibukun model qasimdev:groq-llama-70b  # Free!
```

## CLI Commands

```bash
ibukun                          # Start TUI
ibukun chat                     # Interactive chat
ibukun ask "question"           # Single question
ibukun model list               # All available models
ibukun model set openai gpt-4o  # Switch model
ibukun config show              # Show all config
ibukun config set <key> <value> # Set config value
ibukun memory stats             # Memory statistics
ibukun memory search "query"    # Search memory
ibukun skills list              # List skills
ibukun doctor                   # Diagnostics
ibukun setup                    # Interactive setup
ibukun web                      # Web dashboard
ibukun version                  # Version info
```

## Slash Commands (in chat)

```
/new, /reset     — Start fresh conversation
/model p:m       — Switch model
/status          — Agent status
/memory search q — Search memory
/compress        — Compress context
/undo            — Undo last message
/usage           — Token usage
/help            — Show commands
```

## Installation

```bash
# Basic (no extras needed for QasimDev free API)
pip install ibukun

# With TUI and full CLI
pip install "ibukun[full]"

# With web dashboard
pip install "ibukun[web]"

# Everything
pip install "ibukun[all]"
```

## Configuration

```bash
# Set API keys
ibukun config set providers.openai.api_key sk-...
ibukun config set providers.anthropic.api_key sk-ant-...

# Configure Ollama (change host if remote)
ibukun config set providers.ollama.base_url http://localhost:11434

# Memory settings
ibukun config set memory_enabled true
ibukun config set memory_nudge_interval 300
```

## Critical Design Decisions

- **No hardcoded model names** — ALL model references come from config or runtime API queries
- **Dynamic model discovery** — `get_available_models()` always queries the live API
- **Graceful tool fallback** — checks tool support BEFORE sending tool calls
- **Single source of truth** — one config file, cache cleared on model change
- **Cross-platform paths** — uses `pathlib` everywhere, never string concatenation

## Architecture

```
ibukun/
├── agent/          Core agent loop, personalities, context
├── providers/      14+ LLM provider implementations
├── memory/         SQLite FTS5 persistent memory
├── skills/         Auto-generated reusable skill functions
├── tools/          40+ tools (web, files, system, media, data)
├── gateway/        Telegram, Discord, Slack, WhatsApp, Signal, Email
├── cron/           Natural language scheduler
├── mcp/            Model Context Protocol client
├── plugins/        Hook-based plugin system
├── trajectory/     Agent trajectory recording for research
├── cli/            Complete CLI with all commands
├── web/            FastAPI web dashboard backend
└── utils/          Config, paths, HTTP, logging
```
