import { useListTools, useToggleTool } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

export default function Tools() {
  const { data: tools, refetch } = useListTools();
  const toggleTool = useToggleTool();

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Tool Manager</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">System execution interfaces</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools?.map(t => (
          <Card key={t.name} className="p-4 bg-card border-card-border rounded-none space-y-4">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <h3 className="font-mono font-bold">{t.name}</h3>
              <Switch 
                checked={t.enabled} 
                onCheckedChange={(c) => toggleTool.mutate({ name: t.name, data: { enabled: c } }, { onSuccess: () => refetch() })}
              />
            </div>
            <p className="font-mono text-sm text-muted-foreground h-16 overflow-hidden text-ellipsis">{t.description}</p>
            <div className="text-xs font-mono uppercase text-primary tracking-widest">
              CAT: {t.category}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
