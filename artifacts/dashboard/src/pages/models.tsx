import { useListProviders, useListModels, useGetCurrentModel, useSwitchModel } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Key, X, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Providers that need base_url even though they're "free" (local providers)
const NEEDS_BASEURL = new Set(["ollama", "lmstudio"]);

export default function Models() {
  const { data: providers, refetch: refetchProviders } = useListProviders();
  const { data: models } = useListModels();
  const { data: currentModel, refetch: refetchCurrent } = useGetCurrentModel();
  const switchModel = useSwitchModel();

  const [configuring, setConfiguring] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const handleSwitch = (provider: string, model: string) => {
    switchModel.mutate({ data: { provider, model } }, {
      onSuccess: () => refetchCurrent(),
    });
  };

  const handleConfigure = async (providerId: string) => {
    if (!apiKey && !baseUrl) return;
    setSaving(true);
    try {
      await fetch(`${BASE}/api/providers/${providerId}/configure`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey || undefined,
          base_url: baseUrl || undefined,
        }),
      });
      await refetchProviders();
      setSaveMsg("Saved!");
      setTimeout(() => {
        setConfiguring(null);
        setApiKey("");
        setBaseUrl("");
        setSaveMsg("");
      }, 800);
    } finally {
      setSaving(false);
    }
  };

  const configuringProvider = providers?.find((p) => p.id === configuring);
  const needsBaseUrl = configuring ? NEEDS_BASEURL.has(configuring) : false;
  const needsApiKey = configuring ? !NEEDS_BASEURL.has(configuring) : false;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Models & Providers</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">Manage AI capabilities and endpoints</p>
      </div>

      {configuring && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-card border-card-border rounded-none p-6 space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="font-mono font-bold text-xl uppercase text-primary flex items-center gap-2">
                <Key className="w-5 h-5" /> Configure {configuringProvider?.name}
              </h2>
              <Button variant="ghost" size="icon" className="rounded-none" onClick={() => { setConfiguring(null); setApiKey(""); setBaseUrl(""); }}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-4">
              {needsApiKey && (
                <div className="space-y-2">
                  <label className="font-mono text-xs uppercase text-muted-foreground">API Key *</label>
                  <Input
                    type="password"
                    className="rounded-none border-border bg-black/40 font-mono"
                    placeholder="sk-..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">
                  Base URL {needsBaseUrl ? "*" : "(optional override)"}
                </label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder={
                    configuring === "ollama"
                      ? "http://localhost:11434"
                      : configuring === "lmstudio"
                      ? "http://localhost:1234"
                      : "https://api.example.com"
                  }
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                />
              </div>
              {needsBaseUrl && (
                <div className="text-xs font-mono text-muted-foreground">
                  Point to your locally running {configuringProvider?.name} instance.
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button
                className="flex-1 rounded-none bg-primary text-black hover:bg-primary/80 font-mono"
                onClick={() => handleConfigure(configuring)}
                disabled={saving || (!apiKey && !baseUrl)}
              >
                {saveMsg || (saving ? "SAVING..." : "SAVE & TEST")}
              </Button>
              <Button variant="outline" className="rounded-none font-mono" onClick={() => { setConfiguring(null); setApiKey(""); setBaseUrl(""); }}>
                CANCEL
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Providers panel */}
        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">
            Providers ({providers?.length ?? 0})
          </h2>
          {providers?.map((p) => {
            const showConfig = !p.is_free || NEEDS_BASEURL.has(p.id);
            return (
              <Card key={p.id} className="p-4 bg-card border-card-border rounded-none space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold">{p.name}</span>
                    {p.is_free && <span className="text-[10px] font-mono text-green-500 uppercase bg-green-500/10 px-1">FREE</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {p.configured ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-muted-foreground" />
                    )}
                    <Badge
                      variant={p.configured ? "default" : "outline"}
                      className="rounded-none uppercase tracking-widest text-[10px]"
                    >
                      {p.configured ? "READY" : "PENDING"}
                    </Badge>
                  </div>
                </div>
                <div className="text-xs font-mono text-muted-foreground">{p.description}</div>
                <div className="flex justify-between items-center pt-1 border-t border-border">
                  <span className="font-mono text-xs text-muted-foreground">
                    STATUS:{" "}
                    <span className={cn(p.status === "available" ? "text-green-400" : "text-yellow-400")}>
                      {p.status.toUpperCase()}
                    </span>
                  </span>
                  {showConfig ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-none font-mono text-xs h-7"
                      onClick={() => setConfiguring(p.id)}
                    >
                      <Key className="w-3 h-3 mr-1" />
                      {NEEDS_BASEURL.has(p.id) ? "SET URL" : "CONFIG"}
                    </Button>
                  ) : (
                    <span className="text-xs font-mono text-green-500">NO KEY NEEDED</span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Models panel */}
        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">
            Available Models ({models?.total_count ?? 0})
          </h2>
          {models?.providers.map((p) => (
            <div key={p.provider} className="space-y-2">
              <h3 className="font-mono font-bold text-sm text-primary uppercase tracking-wider">{p.provider}</h3>
              <div className="grid grid-cols-1 gap-1">
                {p.models.map((m) => {
                  const isActive =
                    currentModel?.provider === p.provider && currentModel?.model === m;
                  return (
                    <div
                      key={m}
                      className={cn(
                        "p-2 border flex justify-between items-center",
                        isActive ? "border-primary bg-primary/10" : "border-border bg-black/40"
                      )}
                    >
                      <span className="font-mono text-xs">{m}</span>
                      {isActive ? (
                        <Badge className="rounded-none bg-primary text-black text-[10px] uppercase">ACTIVE</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-none h-6 text-xs font-mono"
                          onClick={() => handleSwitch(p.provider, m)}
                        >
                          USE
                        </Button>
                      )}
                    </div>
                  );
                })}
                {p.models.length === 0 && (
                  <div className="p-2 border border-border bg-black/20 font-mono text-xs text-muted-foreground">
                    {NEEDS_BASEURL.has(p.provider)
                      ? "Start local server + set URL above"
                      : "Configure API key to load models"}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
