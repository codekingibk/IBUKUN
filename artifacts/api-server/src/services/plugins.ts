export interface PluginDef {
  name: string;
  description: string;
  enabled: boolean;
  version: string;
  author: string | null;
  hooks: string[];
}

const BUILTIN_PLUGINS: PluginDef[] = [
  {
    name: "logging",
    description: "Logs all agent actions and tool calls to structured JSON",
    enabled: true,
    version: "1.0.0",
    author: "IBUKUN",
    hooks: ["on_message", "on_tool_call", "on_model_change"],
  },
  {
    name: "memory_auto_tag",
    description: "Automatically tags and categorizes memory entries",
    enabled: true,
    version: "1.0.0",
    author: "IBUKUN",
    hooks: ["on_memory_updated"],
  },
  {
    name: "skill_tracker",
    description: "Tracks skill usage and suggests improvements",
    enabled: false,
    version: "1.0.0",
    author: "IBUKUN",
    hooks: ["on_skill_created", "on_tool_call"],
  },
  {
    name: "rate_limiter",
    description: "Limits request rate per session to prevent abuse",
    enabled: false,
    version: "1.0.0",
    author: "IBUKUN",
    hooks: ["on_message"],
  },
];

class PluginRegistry {
  private plugins: Map<string, PluginDef> = new Map();

  constructor() {
    for (const p of BUILTIN_PLUGINS) {
      this.plugins.set(p.name, { ...p });
    }
  }

  getAll(): PluginDef[] {
    return Array.from(this.plugins.values());
  }

  toggle(name: string, enabled: boolean): PluginDef | null {
    const plugin = this.plugins.get(name);
    if (!plugin) return null;
    plugin.enabled = enabled;
    return plugin;
  }
}

export const pluginRegistry = new PluginRegistry();
