import { useGetConfig, useUpdateConfig } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Save } from "lucide-react";

export default function Settings() {
  const { data: config, refetch } = useGetConfig();
  const updateConfig = useUpdateConfig();
  const [localConfig, setLocalConfig] = useState<any>({});

  useEffect(() => {
    if (config) {
      setLocalConfig(config);
    }
  }, [config]);

  const handleSave = () => {
    // Only send the fields we can update, assuming ConfigUpdate type
    updateConfig.mutate({ 
      data: {
        sandbox_backend: localConfig.sandbox_backend,
        memory_enabled: localConfig.memory_enabled,
        auto_skills: localConfig.auto_skills,
        personality: localConfig.personality,
        max_tokens: localConfig.max_tokens ? Number(localConfig.max_tokens) : undefined,
        temperature: localConfig.temperature ? Number(localConfig.temperature) : undefined
      }
    }, {
      onSuccess: () => refetch()
    });
  };

  if (!config) return <div className="p-8 font-mono">LOADING CONFIGURATION...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 pb-24">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">System Config</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Agent behavioral parameters</p>
        </div>
        <Button className="rounded-none font-mono bg-primary text-black hover:bg-primary/80" onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" /> SAVE CONFIG
        </Button>
      </div>

      <div className="space-y-8">
        <Card className="p-6 bg-card border-card-border rounded-none space-y-6">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2 border-b border-border pb-2">
            <SettingsIcon className="w-5 h-5" /> Core Behavior
          </h2>
          
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-2">
              <label className="font-mono text-sm text-muted-foreground uppercase">System Personality Prompt</label>
              <Textarea 
                className="font-mono rounded-none border-border bg-black/40 min-h-[150px]"
                value={localConfig.personality || ""}
                onChange={(e) => setLocalConfig({...localConfig, personality: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="font-mono text-sm text-muted-foreground uppercase">Temperature</label>
                <Input 
                  type="number" 
                  step="0.1" 
                  className="font-mono rounded-none border-border bg-black/40"
                  value={localConfig.temperature || 0}
                  onChange={(e) => setLocalConfig({...localConfig, temperature: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-sm text-muted-foreground uppercase">Max Tokens</label>
                <Input 
                  type="number" 
                  className="font-mono rounded-none border-border bg-black/40"
                  value={localConfig.max_tokens || 0}
                  onChange={(e) => setLocalConfig({...localConfig, max_tokens: e.target.value})}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-card border-card-border rounded-none space-y-6">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2 border-b border-border pb-2">
            <SettingsIcon className="w-5 h-5" /> Capabilities
          </h2>
          
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 border border-border bg-black/40">
              <div className="space-y-1">
                <div className="font-mono font-bold">Autonomic Memory</div>
                <div className="font-mono text-xs text-muted-foreground">Allow agent to self-manage long-term memory streams</div>
              </div>
              <Switch 
                checked={localConfig.memory_enabled || false}
                onCheckedChange={(c) => setLocalConfig({...localConfig, memory_enabled: c})}
              />
            </div>
            
            <div className="flex items-center justify-between p-4 border border-border bg-black/40">
              <div className="space-y-1">
                <div className="font-mono font-bold">Auto-Skill Generation</div>
                <div className="font-mono text-xs text-muted-foreground">Allow agent to write and execute its own code skills</div>
              </div>
              <Switch 
                checked={localConfig.auto_skills || false}
                onCheckedChange={(c) => setLocalConfig({...localConfig, auto_skills: c})}
              />
            </div>
            
            <div className="space-y-2">
              <label className="font-mono text-sm text-muted-foreground uppercase">Sandbox Backend</label>
              <Input 
                className="font-mono rounded-none border-border bg-black/40"
                value={localConfig.sandbox_backend || ""}
                onChange={(e) => setLocalConfig({...localConfig, sandbox_backend: e.target.value})}
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
