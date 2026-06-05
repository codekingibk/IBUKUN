import { useListPlugins, useTogglePlugin } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plug } from "lucide-react";

export default function Plugins() {
  const { data: plugins, refetch } = useListPlugins();
  const togglePlugin = useTogglePlugin();

  const handleToggle = (name: string, enabled: boolean) => {
    togglePlugin.mutate({ name, data: { enabled } }, { onSuccess: () => refetch() });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Plugins</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">Core system extensions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plugins?.map(p => (
          <Card key={p.name} className="p-6 bg-card border-card-border rounded-none space-y-4">
            <div className="flex justify-between items-start border-b border-border pb-4">
              <div className="flex items-start gap-3">
                <Plug className="w-5 h-5 text-primary mt-1" />
                <div>
                  <h3 className="font-mono font-bold text-xl">{p.name}</h3>
                  <div className="font-mono text-xs text-muted-foreground mt-1">v{p.version} {p.author && `by ${p.author}`}</div>
                </div>
              </div>
              <Switch 
                checked={p.enabled} 
                onCheckedChange={(c) => handleToggle(p.name, c)}
              />
            </div>
            
            <p className="font-mono text-sm text-muted-foreground">{p.description}</p>
            
            {p.hooks && p.hooks.length > 0 && (
              <div className="pt-2">
                <div className="text-xs font-mono uppercase text-muted-foreground mb-2">Registered Hooks</div>
                <div className="flex flex-wrap gap-2">
                  {p.hooks.map(h => (
                    <Badge key={h} variant="outline" className="rounded-none bg-black/40 font-mono text-[10px] tracking-widest border-primary/30 text-primary">
                      {h}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>
        ))}
        
        {(!plugins || plugins.length === 0) && (
          <div className="col-span-full p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
            NO PLUGINS INSTALLED
          </div>
        )}
      </div>
    </div>
  );
}
