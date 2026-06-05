import { providerRegistry } from "./providers";
import { configService } from "./config";
import { toolRegistry } from "./tools";

interface ChatOptions {
  provider?: string;
  model?: string;
}

interface AgentResult {
  content: string;
  tokens_used: number;
  tool_calls: Array<{ name: string; args: Record<string, unknown>; result: string; status: string }>;
  model_used: string;
  provider_used: string;
}

const SYSTEM_PROMPT = `You are IBUKUN, an autonomous AI agent. You are direct, precise, and capable.
You remember past conversations and continuously learn from interactions.
You have access to tools including web search, file operations, code execution, and more.
When unsure about a model or tool, you check availability rather than assuming.
You never hardcode model names — you always use the configured model.`;

class AgentService {
  async chat(
    content: string,
    sessionId: string,
    options: ChatOptions = {}
  ): Promise<AgentResult> {
    const cfg = await configService.get();
    const providerId = options.provider ?? cfg.provider;
    const model = options.model ?? cfg.model;

    const provider = providerRegistry.get(providerId);
    if (!provider) {
      throw new Error(`Unknown provider: ${providerId}. Available providers: ${providerRegistry.getAll().map(p => p.id).join(", ")}`);
    }

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content },
    ];

    // Check for slash commands
    if (content.startsWith("/")) {
      const result = await this.handleSlashCommand(content, sessionId);
      if (result) return { ...result, provider_used: providerId, model_used: model };
    }

    // Check if tools are available
    const canUseTools = provider.supportsTools();
    const enabledTools = toolRegistry.getAll().filter(t => t.enabled);

    let toolCalls: AgentResult["tool_calls"] = [];
    let finalContent: string;
    let totalTokens = 0;

    // Simple tool invocation via prompt if tools not natively supported
    if (enabledTools.length > 0 && !canUseTools) {
      const toolList = enabledTools.map(t => `- ${t.name}: ${t.description}`).join("\n");
      messages[0]!.content += `\n\nAvailable tools:\n${toolList}\nTo use a tool, respond with: USE_TOOL:<name>:<json_args>`;
    }

    try {
      const result = await provider.chat(messages, model);
      finalContent = result.content;
      totalTokens = result.tokens;

      // Parse tool invocations from response
      const toolPattern = /USE_TOOL:(\w+):(\{[^}]+\})/g;
      let match;
      while ((match = toolPattern.exec(finalContent)) !== null) {
        const [, toolName, argsStr] = match;
        try {
          const args = JSON.parse(argsStr!) as Record<string, unknown>;
          const toolResult = await toolRegistry.execute(toolName!, args);
          toolCalls.push({ name: toolName!, args, result: toolResult, status: "success" });
        } catch (e) {
          toolCalls.push({ name: toolName!, args: {}, result: e instanceof Error ? e.message : "error", status: "error" });
        }
      }

      // Clean tool invocations from visible response
      finalContent = finalContent.replace(/USE_TOOL:\w+:\{[^}]+\}/g, "").trim();

    } catch (err) {
      if (err instanceof Error && err.message.includes("not found")) {
        throw err; // Re-throw "model not found" with helpful context
      }
      // Fallback to QasimDev free API
      if (providerId !== "qasimdev") {
        const fallback = providerRegistry.get("qasimdev")!;
        const result = await fallback.chat(messages, "general");
        finalContent = `[Fallback to QasimDev - ${err instanceof Error ? err.message : "provider error"}]\n\n${result.content}`;
        totalTokens = result.tokens;
      } else {
        throw err;
      }
    }

    return {
      content: finalContent || "I processed your request.",
      tokens_used: totalTokens,
      tool_calls: toolCalls,
      model_used: model,
      provider_used: providerId,
    };
  }

  private async handleSlashCommand(
    command: string,
    sessionId: string
  ): Promise<Omit<AgentResult, "provider_used" | "model_used"> | null> {
    const [cmd, ...args] = command.slice(1).split(" ");

    switch (cmd) {
      case "help":
        return {
          content: `**IBUKUN Slash Commands**

/new, /reset — Start fresh conversation
/model <provider:model> — Change model
/retry — Retry last response
/undo — Undo last message
/compress — Compress conversation context
/usage — Show token usage
/skills — List all skills
/memory search <query> — Search memory
/status — Show system status
/help — Show this help`,
          tokens_used: 0,
          tool_calls: [],
        };
      case "status": {
        const cfg = await configService.get();
        return {
          content: `**Agent Status**\nProvider: ${cfg.provider}\nModel: ${cfg.model}\nMemory: ${cfg.memoryEnabled ? "enabled" : "disabled"}\nSession: ${sessionId}`,
          tokens_used: 0,
          tool_calls: [],
        };
      }
      default:
        return null;
    }
  }
}

export const agentService = new AgentService();
