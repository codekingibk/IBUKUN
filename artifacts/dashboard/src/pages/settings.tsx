import { useGetConfig, useUpdateConfig } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Save, CheckCircle } from "lucide-react";

const SANDBOX_BACKENDS = [
  { value: "local", label: "Local", desc: "Direct host execution (default)" },
  { value: "docker", label: "Docker", desc: "Container isolation via Docker daemon" },
  { value: "ssh", label: "SSH", desc: "Remote execution over SSH" },
  { value: "singularity", label: "Singularity", desc: "HPC-grade container sandbox" },
  { value: "modal", label: "Modal", desc: "Cloud sandbox via Modal.com" },
];

export default function Settings() {
  const { data: config, refetch } = useGetConfig();
  const updateConfig = useUpdateConfig();
  const [localConfig, setLocalConfig] = useState<Record<string, unknown>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (config) setLocalConfig(config as unknown as Record<string, unknown>);
  }, [config]);

  const handleSave = () => {
    updateConfig.mutate(
      {
        data: {
          sandbox_backend: localConfig["sandbox_backend"] as string | undefined,
          memory_enabled: localConfig["memory_enabled"] as boolean | undefined,
          auto_skills: localConfig["auto_skills"] as boolean | undefined,
          personality: localConfig["personality"] as string | undefined,
          max_tokens: localConfig["max_tokens"] ? Number(localConfig["max_tokens"]) : undefined,
          temperature: localConfig["temperature"] ? Number(localConfig["temperature"]) : undefined,
        },
      },
      {
        onSuccess: () => {
          refetch();
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        },
      }
    );
  };

  if (!config) return <div className="p-8 font-mono">LOADING CONFIGURATION...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 pb-24">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">System Config</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Agent behavioral parameters</p>
        </div>
        <Button
          className="rounded-none font-mono bg-primary text-black hover:bg-primary/80 min-w-[130px]"
          onClick={handleSave}
          disabled={updateConfig.isPending}
        >
          {saved ? (
            <><CheckCircle className="w-4 h-4 mr-2" /> SAVED</>
          ) : (
            <><Save className="w-4 h-4 mr-2" /> SAVE CONFIG</>
          )}
        </Button>
      </div>

      <div className="space-y-8">
        {/* Core behavior */}
        <Card className="p-6 bg-card border-card-border rounded-none space-y-6">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2 border-b border-border pb-2">
            <SettingsIcon className="w-5 h-5" /> Core Behavior
          </h2>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="font-mono text-sm text-muted-foreground uppercase">System Personality Prompt</label>
              <Textarea
                className="font-mono rounded-none border-border bg-black/40 min-h-[150px]"
                value={(localConfig["personality"] as string) || ""}
                onChange={(e) => setLocalConfig({ ...localConfig, personality: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="font-mono text-sm text-muted-foreground uppercase">Temperature</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  className="font-mono rounded-none border-border bg-black/40"
                  value={(localConfig["temperature"] as number) || 0}
                  onChange={(e) => setLocalConfig({ ...localConfig, temperature: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-sm text-muted-foreground uppercase">Max Tokens</label>
                <Input
                  type="number"
                  min="100"
                  max="32000"
                  className="font-mono rounded-none border-border bg-black/40"
                  value={(localConfig["max_tokens"] as number) || 0}
                  onChange={(e) => setLocalConfig({ ...localConfig, max_tokens: e.target.value })}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Capabilities toggles */}
        <Card className="p-6 bg-card border-card-border rounded-none space-y-6">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2 border-b border-border pb-2">
            <SettingsIcon className="w-5 h-5" /> Capabilities
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-border bg-black/40">
              <div className="space-y-1">
                <div className="font-mono font-bold">Autonomic Memory</div>
                <div className="font-mono text-xs text-muted-foreground">Allow agent to self-manage long-term memory streams</div>
              </div>
              <Switch
                checked={(localConfig["memory_enabled"] as boolean) || false}
                onCheckedChange={(c) => setLocalConfig({ ...localConfig, memory_enabled: c })}
              />
            </div>
            <div className="flex items-center justify-between p-4 border border-border bg-black/40">
              <div className="space-y-1">
                <div className="font-mono font-bold">Auto-Skill Generation</div>
                <div className="font-mono text-xs text-muted-foreground">Allow agent to write and register its own code skills</div>
              </div>
              <Switch
                checked={(localConfig["auto_skills"] as boolean) || false}
                onCheckedChange={(c) => setLocalConfig({ ...localConfig, auto_skills: c })}
              />
            </div>
          </div>
        </Card>

        {/* Sandbox backend selector */}
        <Card className="p-6 bg-card border-card-border rounded-none space-y-6">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2 border-b border-border pb-2">
            <SettingsIcon className="w-5 h-5" /> Execution Sandbox
          </h2>
          <div className="space-y-2">
            <label className="font-mono text-sm text-muted-foreground uppercase">Sandbox Backend</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SANDBOX_BACKENDS.map((b) => {
                const isSelected = (localConfig["sandbox_backend"] as string | undefined) === b.value
                  || (!localConfig["sandbox_backend"] && b.value === "local");
                return (
                  <div
                    key={b.value}
                    className={`p-3 border cursor-pointer transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-black/40 hover:border-primary/40"
                    }`}
                    onClick={() => setLocalConfig({ ...localConfig, sandbox_backend: b.value })}
                  >
                    <div className="font-mono font-bold text-sm uppercase">{b.label}</div>
                    <div className="font-mono text-xs text-muted-foreground mt-1">{b.desc}</div>
                    {isSelected && (
                      <div className="mt-2 text-[10px] font-mono uppercase tracking-widest text-primary">ACTIVE</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
