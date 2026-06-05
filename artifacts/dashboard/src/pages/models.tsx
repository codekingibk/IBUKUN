import { useListProviders, useListModels, useGetCurrentModel, useSwitchModel } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function Models() {
  const { data: providers } = useListProviders();
  const { data: models } = useListModels();
  const { data: currentModel, refetch: refetchCurrent } = useGetCurrentModel();
  const switchModel = useSwitchModel();

  const handleSwitch = (provider: string, model: string) => {
    switchModel.mutate({ data: { provider, model } }, {
      onSuccess: () => refetchCurrent()
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Models & Providers</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">Manage AI capabilities and endpoints</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Providers</h2>
          {providers?.map(p => (
            <Card key={p.id} className="p-4 bg-card border-card-border rounded-none space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-lg">{p.name}</span>
                <Badge variant={p.configured ? "default" : "destructive"} className="rounded-none uppercase tracking-widest">
                  {p.configured ? "CONFIGURED" : "PENDING"}
                </Badge>
              </div>
              <div className="text-sm font-mono text-muted-foreground">STATUS: {p.status}</div>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Available Models</h2>
          {models?.providers.map(p => (
            <div key={p.provider} className="space-y-2">
              <h3 className="font-mono font-bold text-primary">{p.provider}</h3>
              <div className="grid grid-cols-1 gap-2">
                {p.models.map(m => (
                  <div key={m} className="p-3 bg-black/40 border border-border flex justify-between items-center">
                    <span className="font-mono text-sm">{m}</span>
                    {currentModel?.model === m ? (
                      <Badge className="rounded-none bg-primary text-black">ACTIVE</Badge>
                    ) : (
                      <Button size="sm" variant="outline" className="rounded-none" onClick={() => handleSwitch(p.provider, m)}>SWITCH</Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
