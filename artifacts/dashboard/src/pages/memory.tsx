import { useGetMemoryStats, useListMemory, useClearMemory } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Memory() {
  const { data: stats, refetch: refetchStats } = useGetMemoryStats();
  const { data: entries, refetch: refetchEntries } = useListMemory({});
  const clearMemory = useClearMemory();

  const handleClear = () => {
    clearMemory.mutate(undefined, {
      onSuccess: () => {
        refetchStats();
        refetchEntries();
      }
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Memory Browser</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Neural pathway inspection</p>
        </div>
        <Button variant="destructive" className="rounded-none font-mono" onClick={handleClear}>PURGE MEMORY</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 bg-card border-card-border rounded-none">
          <div className="text-sm font-mono text-muted-foreground">TOTAL ENTRIES</div>
          <div className="text-3xl font-bold font-mono">{stats?.total_entries || 0}</div>
        </Card>
        <Card className="p-4 bg-card border-card-border rounded-none">
          <div className="text-sm font-mono text-muted-foreground">TOTAL SESSIONS</div>
          <div className="text-3xl font-bold font-mono">{stats?.total_sessions || 0}</div>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Memory Stream</h2>
        <div className="space-y-4">
          {entries?.map(e => (
            <Card key={e.id} className="p-4 bg-black/40 border border-border rounded-none">
              <div className="text-xs text-muted-foreground font-mono mb-2">{new Date(e.created_at).toLocaleString()}</div>
              <div className="font-mono text-sm">{e.content}</div>
              {e.summary && <div className="mt-2 text-xs font-mono text-primary border-l border-primary pl-2">{e.summary}</div>}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
