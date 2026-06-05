import fetch from "node:http";

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
}

export abstract class BaseProvider {
  abstract id: string;
  abstract name: string;
  abstract description: string;
  abstract isFree: boolean;
  baseUrl: string | null = null;
  protected apiKey: string | null = null;
  protected _status: "available" | "unavailable" | "unconfigured" = "unconfigured";

  abstract getAvailableModels(): Promise<string[]>;
  abstract getDefaultModels(): string[];
  abstract chat(messages: Array<{ role: string; content: string }>, model: string, options?: Record<string, unknown>): Promise<{ content: string; tokens: number }>;

  supportsTools(): boolean { return false; }
  supportsVision(): boolean { return false; }
  isConfigured(): boolean { return this.apiKey !== null || this.isFree; }
  getStatus(): string { return this._status; }

  async configure(config: ProviderConfig): Promise<void> {
    if (config.apiKey) this.apiKey = config.apiKey;
    if (config.baseUrl) this.baseUrl = config.baseUrl;
    // Test connection
    try {
      await this.getAvailableModels();
      this._status = "available";
    } catch {
      this._status = "unconfigured";
    }
  }
}

class QasimDevProvider extends BaseProvider {
  id = "qasimdev";
  name = "QasimDev Free API";
  description = "Free AI provider — no API key required";
  isFree = true;
  baseUrl = "https://api.qasimdev.dpdns.org";
  protected apiKey = "qasim-dev";

  // Working endpoint: /api/groq/advanced?apiKey=qasim-dev&text=...&model=...
  // Response format: { success: true, data: { result: "...", usage: { total_tokens: N } } }
  private static GROQ_MODEL_MAP: Record<string, string> = {
    "general": "llama-3.1-8b-instant",
    "groq-llama-8b": "llama-3.1-8b-instant",
    "groq-llama-70b": "llama-3.3-70b-versatile",
    "groq-mixtral": "mixtral-8x7b-32768",
  };

  getDefaultModels() {
    return ["groq-llama-8b", "groq-llama-70b", "groq-mixtral", "general"];
  }

  isConfigured() { return true; }

  async getAvailableModels() {
    return this.getDefaultModels();
  }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    const lastUser = messages.filter(m => m.role === "user").pop();
    const text = lastUser?.content ?? "";

    const groqModel = QasimDevProvider.GROQ_MODEL_MAP[model] ?? "llama-3.1-8b-instant";
    const url = new URL("/api/groq/advanced", this.baseUrl!);
    url.searchParams.set("apiKey", this.apiKey ?? "qasim-dev");
    url.searchParams.set("text", text);
    url.searchParams.set("model", groqModel);

    const response = await globalThis.fetch(url.toString(), { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`QasimDev API error: ${response.status}`);
    const data = await response.json() as Record<string, unknown>;

    // Response: { success: true, data: { result: "...", usage: { total_tokens: N } } }
    const inner = data["data"] as Record<string, unknown> | undefined;
    const content = String(
      inner?.["result"] ?? data["result"] ?? data["reply"] ?? data["response"] ?? JSON.stringify(data)
    );
    const tokens = Number((inner?.["usage"] as Record<string, number> | undefined)?.["total_tokens"] ?? Math.ceil(content.length / 4));
    this._status = "available";
    return { content, tokens };
  }
}

class OpenAIProvider extends BaseProvider {
  id = "openai";
  name = "OpenAI";
  description = "GPT-4, GPT-3.5 and more";
  isFree = false;

  getDefaultModels() { return ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"]; }

  async getAvailableModels() {
    if (!this.apiKey) return this.getDefaultModels();
    try {
      const res = await globalThis.fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return this.getDefaultModels();
      const data = await res.json() as { data: Array<{ id: string }> };
      return data.data.map(m => m.id).filter(id => id.startsWith("gpt"));
    } catch {
      return this.getDefaultModels();
    }
  }

  supportsTools() { return true; }
  supportsVision() { return true; }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("OpenAI API key not configured");
    const res = await globalThis.fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages, max_tokens: 2048 }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`OpenAI error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }>; usage: { total_tokens: number } };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: data.usage.total_tokens };
  }
}

class AnthropicProvider extends BaseProvider {
  id = "anthropic";
  name = "Anthropic";
  description = "Claude 3 Opus, Sonnet, and Haiku";
  isFree = false;

  getDefaultModels() { return ["claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022", "claude-3-opus-20240229"]; }
  async getAvailableModels() { return this.getDefaultModels(); }
  supportsVision() { return true; }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("Anthropic API key not configured");
    const res = await globalThis.fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model, messages, max_tokens: 2048 }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Anthropic error: ${res.status}`);
    const data = await res.json() as { content: Array<{ text: string }>; usage: { input_tokens: number; output_tokens: number } };
    this._status = "available";
    return { content: data.content[0]!.text, tokens: data.usage.input_tokens + data.usage.output_tokens };
  }
}

class GeminiProvider extends BaseProvider {
  id = "gemini";
  name = "Google Gemini";
  description = "Gemini 1.5 Pro and Flash";
  isFree = false;

  getDefaultModels() { return ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash-exp"]; }
  async getAvailableModels() { return this.getDefaultModels(); }
  supportsVision() { return true; }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("Gemini API key not configured");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;
    const contents = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const res = await globalThis.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
    const data = await res.json() as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> };
    this._status = "available";
    return { content: data.candidates[0]!.content.parts[0]!.text, tokens: 0 };
  }
}

class OpenRouterProvider extends BaseProvider {
  id = "openrouter";
  name = "OpenRouter";
  description = "200+ models via one API";
  isFree = false;
  baseUrl = "https://openrouter.ai/api/v1";

  getDefaultModels() { return ["anthropic/claude-3.5-sonnet", "openai/gpt-4o", "meta-llama/llama-3.3-70b-instruct:free", "mistralai/mistral-7b-instruct:free"]; }

  async getAvailableModels() {
    if (!this.apiKey) return this.getDefaultModels();
    try {
      const res = await globalThis.fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json() as { data: Array<{ id: string }> };
      return data.data.map(m => m.id).slice(0, 50);
    } catch {
      return this.getDefaultModels();
    }
  }

  supportsTools() { return true; }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("OpenRouter API key not configured");
    const res = await globalThis.fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages, max_tokens: 2048 }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`OpenRouter error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }>; usage: { total_tokens: number } };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: data.usage?.total_tokens ?? 0 };
  }
}

class OllamaProvider extends BaseProvider {
  id = "ollama";
  name = "Ollama";
  description = "Local models via Ollama";
  isFree = true;
  baseUrl = "http://localhost:11434";

  getDefaultModels() { return []; }

  async getAvailableModels() {
    try {
      const res = await globalThis.fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const data = await res.json() as { models: Array<{ name: string }> };
      this._status = "available";
      return data.models.map(m => m.name);
    } catch {
      this._status = "unavailable";
      return [];
    }
  }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!model) throw new Error("No model specified. Run 'ibukun model list' to see available models.");
    const res = await globalThis.fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream: false }),
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) {
      const err = await res.text();
      if (err.includes("not found")) throw new Error(`Model '${model}' not found. Run 'ollama pull ${model}' to download it.`);
      throw new Error(`Ollama error: ${res.status}`);
    }
    const data = await res.json() as { message: { content: string } };
    this._status = "available";
    return { content: data.message.content, tokens: 0 };
  }
}

class NovitaProvider extends BaseProvider {
  id = "novita";
  name = "NovitaAI";
  description = "NovitaAI inference platform";
  isFree = false;
  baseUrl = "https://api.novita.ai/v3/openai";

  getDefaultModels() { return ["meta-llama/llama-3.1-70b-instruct", "mistralai/mixtral-8x7b-instruct"]; }
  async getAvailableModels() { return this.getDefaultModels(); }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("NovitaAI API key not configured");
    const res = await globalThis.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Novita error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: 0 };
  }
}

class HuggingFaceProvider extends BaseProvider {
  id = "huggingface";
  name = "Hugging Face";
  description = "Hugging Face Inference API";
  isFree = false;

  getDefaultModels() { return ["meta-llama/Llama-3.2-11B-Vision-Instruct", "mistralai/Mistral-7B-Instruct-v0.3"]; }
  async getAvailableModels() { return this.getDefaultModels(); }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("Hugging Face API key not configured");
    const lastUser = messages.filter(m => m.role === "user").pop()?.content ?? "";
    const res = await globalThis.fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ inputs: lastUser }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`HuggingFace error: ${res.status}`);
    const data = await res.json() as Array<{ generated_text: string }>;
    this._status = "available";
    return { content: data[0]?.generated_text ?? "", tokens: 0 };
  }
}

class NvidiaNimProvider extends BaseProvider {
  id = "nvidia_nim";
  name = "NVIDIA NIM";
  description = "NVIDIA inference microservices";
  isFree = false;
  baseUrl = "https://integrate.api.nvidia.com/v1";

  getDefaultModels() { return ["meta/llama-3.1-70b-instruct", "nvidia/llama-3.1-nemotron-70b-instruct"]; }
  async getAvailableModels() { return this.getDefaultModels(); }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("NVIDIA NIM API key not configured");
    const res = await globalThis.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`NVIDIA NIM error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: 0 };
  }
}

class KimiProvider extends BaseProvider {
  id = "kimi";
  name = "Kimi / Moonshot";
  description = "Long-context AI by Moonshot AI";
  isFree = false;
  baseUrl = "https://api.moonshot.cn/v1";

  getDefaultModels() { return ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"]; }
  async getAvailableModels() { return this.getDefaultModels(); }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("Kimi API key not configured");
    const res = await globalThis.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Kimi error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: 0 };
  }
}

class LMStudioProvider extends BaseProvider {
  id = "lmstudio";
  name = "LM Studio";
  description = "Local LM Studio server";
  isFree = true;
  baseUrl = "http://localhost:1234/v1";

  getDefaultModels() { return []; }

  async getAvailableModels() {
    try {
      const res = await globalThis.fetch(`${this.baseUrl}/models`, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const data = await res.json() as { data: Array<{ id: string }> };
      return data.data.map(m => m.id);
    } catch {
      return [];
    }
  }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    const res = await globalThis.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) throw new Error(`LM Studio error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: 0 };
  }
}

class MiniMaxProvider extends BaseProvider {
  id = "minimax";
  name = "MiniMax";
  description = "MiniMax AI models";
  isFree = false;
  baseUrl = "https://api.minimax.chat/v1";

  getDefaultModels() { return ["abab6.5s-chat", "abab6.5-chat"]; }
  async getAvailableModels() { return this.getDefaultModels(); }

  async chat(messages: Array<{ role: string; content: string }>, model: string) {
    if (!this.apiKey) throw new Error("MiniMax API key not configured");
    const res = await globalThis.fetch(`${this.baseUrl}/text/chatcompletion_v2`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`MiniMax error: ${res.status}`);
    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    this._status = "available";
    return { content: data.choices[0]!.message.content, tokens: 0 };
  }
}

class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();

  constructor() {
    const all: BaseProvider[] = [
      new QasimDevProvider(),
      new OpenAIProvider(),
      new AnthropicProvider(),
      new GeminiProvider(),
      new OpenRouterProvider(),
      new OllamaProvider(),
      new LMStudioProvider(),
      new HuggingFaceProvider(),
      new NovitaProvider(),
      new NvidiaNimProvider(),
      new KimiProvider(),
      new MiniMaxProvider(),
    ];
    for (const p of all) {
      p._status = p.isFree ? "available" : "unconfigured";
      this.providers.set(p.id, p);
    }
  }

  get(id: string): BaseProvider | undefined { return this.providers.get(id); }
  getAll(): BaseProvider[] { return Array.from(this.providers.values()); }
}

export const providerRegistry = new ProviderRegistry();
