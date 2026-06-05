import { useListTools, useToggleTool } from "@workspace/api-client-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  web: "Web & Browser",
  files: "File System",
  system: "System & Shell",
  media: "Media & Vision",
  code: "Code Intelligence",
  data: "Data Processing",
  comms: "Communications",
  research: "Research",
  ai: "AI & Agents",
  memory: "Memory",
  utility: "Utilities",
  mcp: "MCP Protocol",
};

export default function Tools() {
  const { data: tools, refetch } = useListTools();
  const toggleTool = useToggleTool();

  const grouped = (tools ?? []).reduce<Record<string, typeof tools>>((acc, t) => {
    const cat = t.category ?? "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat]!.push(t);
    return acc;
  }, {});

  const totalEnabled = (tools ?? []).filter(t => t.enabled).length;
  const totalTools = (tools ?? []).length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Tool Manager</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">System execution interfaces</p>
        </div>
        <div className="text-right font-mono">
          <div className="text-3xl font-bold text-primary">{totalEnabled}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-widest">of {totalTools} enabled</div>
        </div>
      </div>

      <div className="space-y-10">
        {Object.entries(grouped).map(([cat, catTools]) => {
          if (!catTools || catTools.length === 0) return null;
          const enabledCount = catTools.filter(t => t.enabled).length;
          return (
            <div key={cat} className="space-y-3">
              <div className="flex items-center gap-3 border-b border-border pb-2">
                <h2 className="font-mono font-bold text-sm uppercase tracking-widest text-primary">
                  {CATEGORY_LABELS[cat] ?? cat.toUpperCase()}
                </h2>
                <Badge variant="outline" className="rounded-none font-mono text-[10px] border-primary/30 text-primary">
                  {enabledCount}/{catTools.length}
                </Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {catTools.map(t => (
                  <div
                    key={t.name}
                    className={cn(
                      "p-4 border rounded-none space-y-3 transition-colors",
                      t.enabled
                        ? "border-primary/30 bg-primary/5"
                        : "border-border bg-black/20 opacity-60"
                    )}
                  >
                    <div className="flex justify-between items-center">
                      <h3 className="font-mono font-bold text-sm">{t.name}</h3>
                      <Switch
                        checked={t.enabled}
                        onCheckedChange={(c) =>
                          toggleTool.mutate({ name: t.name, data: { enabled: c } }, { onSuccess: () => refetch() })
                        }
                      />
                    </div>
                    <p className="font-mono text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {t.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
