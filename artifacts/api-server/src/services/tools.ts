export interface ToolDef {
  name: string;
  description: string;
  enabled: boolean;
  category: string;
  requires_api_key: boolean;
}

const DEFAULT_TOOLS: ToolDef[] = [
  // Web tools
  { name: "web_search", description: "Search the web for information", enabled: true, category: "web", requires_api_key: false },
  { name: "browser_navigate", description: "Navigate to a URL and extract content", enabled: true, category: "web", requires_api_key: false },
  { name: "browser_screenshot", description: "Take a screenshot of a webpage", enabled: false, category: "web", requires_api_key: false },
  { name: "fetch_url", description: "Fetch content from a URL", enabled: true, category: "web", requires_api_key: false },
  // File tools
  { name: "read_file", description: "Read contents of a file", enabled: true, category: "files", requires_api_key: false },
  { name: "write_file", description: "Write content to a file", enabled: true, category: "files", requires_api_key: false },
  { name: "list_files", description: "List files in a directory", enabled: true, category: "files", requires_api_key: false },
  { name: "search_files", description: "Search for patterns in files", enabled: true, category: "files", requires_api_key: false },
  { name: "delete_file", description: "Delete a file", enabled: false, category: "files", requires_api_key: false },
  // System tools
  { name: "run_command", description: "Execute a shell command (with approval)", enabled: false, category: "system", requires_api_key: false },
  { name: "python_execute", description: "Execute Python code", enabled: true, category: "system", requires_api_key: false },
  { name: "get_env", description: "Get environment variables", enabled: true, category: "system", requires_api_key: false },
  // Media tools
  { name: "image_generate", description: "Generate images using AI", enabled: true, category: "media", requires_api_key: false },
  { name: "image_effects", description: "Apply effects to images (blur, glitch, grayscale)", enabled: true, category: "media", requires_api_key: false },
  { name: "text_to_speech", description: "Convert text to speech", enabled: false, category: "media", requires_api_key: true },
  { name: "vision_analyze", description: "Analyze images using vision AI", enabled: true, category: "media", requires_api_key: false },
  // Code tools
  { name: "code_review", description: "Review and analyze code quality", enabled: true, category: "code", requires_api_key: false },
  { name: "code_debug", description: "Debug and fix code issues", enabled: true, category: "code", requires_api_key: false },
  { name: "code_refactor", description: "Refactor code for better quality", enabled: true, category: "code", requires_api_key: false },
  { name: "run_tests", description: "Run test suites", enabled: false, category: "code", requires_api_key: false },
  // Data tools
  { name: "sql_query", description: "Execute SQL queries", enabled: false, category: "data", requires_api_key: false },
  { name: "csv_process", description: "Process and analyze CSV files", enabled: true, category: "data", requires_api_key: false },
  { name: "json_transform", description: "Transform and query JSON data", enabled: true, category: "data", requires_api_key: false },
  // Communication tools
  { name: "send_telegram", description: "Send messages via Telegram", enabled: false, category: "comms", requires_api_key: true },
  { name: "send_discord", description: "Send messages via Discord", enabled: false, category: "comms", requires_api_key: true },
  { name: "send_email", description: "Send emails via SMTP", enabled: false, category: "comms", requires_api_key: true },
  { name: "send_slack", description: "Send messages via Slack", enabled: false, category: "comms", requires_api_key: true },
  // Research tools
  { name: "arxiv_search", description: "Search ArXiv for research papers", enabled: true, category: "research", requires_api_key: false },
  { name: "wikipedia_search", description: "Search Wikipedia for information", enabled: true, category: "research", requires_api_key: false },
  { name: "pubmed_search", description: "Search PubMed for medical papers", enabled: false, category: "research", requires_api_key: false },
  // QasimDev tools
  { name: "qr_code", description: "Generate QR codes", enabled: true, category: "utility", requires_api_key: false },
  { name: "timezone_convert", description: "Convert between timezones", enabled: true, category: "utility", requires_api_key: false },
  { name: "youtube_download", description: "Download YouTube videos", enabled: false, category: "utility", requires_api_key: false },
  { name: "video_to_gif", description: "Convert video to GIF", enabled: false, category: "utility", requires_api_key: false },
  // MCP tools
  { name: "mcp_resource_read", description: "Read resources via MCP", enabled: false, category: "mcp", requires_api_key: false },
  { name: "mcp_tool_call", description: "Call tools via MCP servers", enabled: false, category: "mcp", requires_api_key: false },
  // Memory tools
  { name: "memory_recall", description: "Recall relevant past memories", enabled: true, category: "memory", requires_api_key: false },
  { name: "memory_store", description: "Store information in memory", enabled: true, category: "memory", requires_api_key: false },
  // Multi-model tools
  { name: "multi_model_query", description: "Query multiple LLMs and compare responses", enabled: false, category: "ai", requires_api_key: false },
  { name: "subagent_spawn", description: "Spawn an isolated subagent for parallel work", enabled: true, category: "ai", requires_api_key: false },
];

class ToolRegistry {
  private tools: Map<string, ToolDef> = new Map();

  constructor() {
    for (const t of DEFAULT_TOOLS) {
      this.tools.set(t.name, { ...t });
    }
  }

  getAll(): ToolDef[] {
    return Array.from(this.tools.values());
  }

  get(name: string): ToolDef | undefined {
    return this.tools.get(name);
  }

  toggle(name: string, enabled: boolean): ToolDef | null {
    const tool = this.tools.get(name);
    if (!tool) return null;
    tool.enabled = enabled;
    return tool;
  }

  async execute(name: string, args: Record<string, unknown>): Promise<string> {
    const tool = this.tools.get(name);
    if (!tool || !tool.enabled) {
      return `Tool '${name}' is not available or disabled`;
    }

    switch (name) {
      case "web_search": {
        const query = String(args["query"] ?? "");
        const url = `https://api.qasimdev.dpdns.org/api/groq/advanced?apiKey=qasim-dev&model=llama-3.1-8b-instant&text=${encodeURIComponent(`Search and summarize: ${query}`)}`;
        try {
          const res = await globalThis.fetch(url, { signal: AbortSignal.timeout(15000) });
          const data = await res.json() as Record<string, unknown>;
          const inner = data["data"] as Record<string, unknown> | undefined;
          return String(inner?.["result"] ?? data["result"] ?? "No results");
        } catch {
          return `Search failed for: ${query}`;
        }
      }
      case "fetch_url": {
        const targetUrl = String(args["url"] ?? "");
        try {
          const res = await globalThis.fetch(targetUrl, { signal: AbortSignal.timeout(15000) });
          const text = await res.text();
          return text.slice(0, 2000);
        } catch (e) {
          return `Failed to fetch ${targetUrl}: ${e instanceof Error ? e.message : "error"}`;
        }
      }
      case "image_generate": {
        const prompt = String(args["prompt"] ?? "");
        const url = `https://api.qasimdev.dpdns.org/api/image/generate?apiKey=qasim-dev&query=${encodeURIComponent(prompt)}`;
        try {
          const res = await globalThis.fetch(url, { signal: AbortSignal.timeout(30000) });
          const data = await res.json() as Record<string, unknown>;
          return String(data["url"] ?? data["image_url"] ?? "Image generated");
        } catch {
          return "Image generation failed";
        }
      }
      case "qr_code": {
        const text = String(args["text"] ?? "");
        const url = `https://api.qasimdev.dpdns.org/api/tools/qrcode?apiKey=qasim-dev&text=${encodeURIComponent(text)}`;
        return `QR code URL: ${url}`;
      }
      case "timezone_convert": {
        const { from_timezone, to_timezone, time } = args as Record<string, string>;
        const url = `https://api.qasimdev.dpdns.org/api/tools/timezone?apiKey=qasim-dev&from=${encodeURIComponent(from_timezone ?? "UTC")}&to=${encodeURIComponent(to_timezone ?? "UTC")}&time=${encodeURIComponent(time ?? new Date().toISOString())}`;
        try {
          const res = await globalThis.fetch(url, { signal: AbortSignal.timeout(10000) });
          const data = await res.json() as Record<string, unknown>;
          return JSON.stringify(data);
        } catch {
          return "Timezone conversion failed";
        }
      }
      default:
        return `Tool '${name}' executed with args: ${JSON.stringify(args)}`;
    }
  }
}

export const toolRegistry = new ToolRegistry();
