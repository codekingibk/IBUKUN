import { Card } from "@/components/ui/card";
import { Activity, MessageSquare, Brain, Wrench, Code2, Clock } from "lucide-react";
import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey(), refetchInterval: 5000 },
  });

  const provider = stats?.current_provider?.toUpperCase() ?? "—";
  const model = stats?.current_model?.toUpperCase() ?? "—";

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">System Overview</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">IBUKUN Agent Core Diagnostics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 bg-card border-card-border space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="font-mono text-sm text-muted-foreground uppercase">Messages</h3>
            <MessageSquare className="w-4 h-4 text-primary" />
          </div>
          <div className="text-4xl font-bold text-foreground font-mono">
            {isLoading ? "—" : (stats?.total_messages ?? 0)}
          </div>
        </Card>

        <Card className="p-6 bg-card border-card-border space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="font-mono text-sm text-muted-foreground uppercase">Memory Nodes</h3>
            <Brain className="w-4 h-4 text-primary" />
          </div>
          <div className="text-4xl font-bold text-foreground font-mono">
            {isLoading ? "—" : (stats?.memory_entries ?? 0)}
          </div>
        </Card>

        <Card className="p-6 bg-card border-card-border space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="font-mono text-sm text-muted-foreground uppercase">Active Sessions</h3>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="text-4xl font-bold text-foreground font-mono">
            {isLoading ? "—" : (stats?.active_sessions ?? 0)}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Active Configuration</h2>
          <div className="space-y-2 font-mono text-sm">
            <div className="flex justify-between p-3 bg-black/40 border border-border">
              <span className="text-muted-foreground">Provider</span>
              <span className="text-primary">{provider}</span>
            </div>
            <div className="flex justify-between p-3 bg-black/40 border border-border">
              <span className="text-muted-foreground">Model</span>
              <span className="text-primary">{model}</span>
            </div>
            <div className="flex justify-between p-3 bg-black/40 border border-border">
              <span className="text-muted-foreground">Gateway</span>
              <span className={stats?.gateway_running ? "text-green-500" : "text-red-500"}>
                {stats?.gateway_running ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-black/40 border border-border">
              <span className="text-muted-foreground">Uptime</span>
              <span className="text-foreground">{stats ? formatUptime(stats.uptime_seconds) : "—"}</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Capabilities</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-black/40 border border-border flex flex-col items-center justify-center gap-2">
              <Wrench className="w-6 h-6 text-primary" />
              <span className="font-mono text-2xl font-bold">{isLoading ? "—" : (stats?.tools_enabled ?? 0)}</span>
              <span className="text-xs uppercase text-muted-foreground tracking-widest">Tools</span>
            </div>
            <div className="p-4 bg-black/40 border border-border flex flex-col items-center justify-center gap-2">
              <Code2 className="w-6 h-6 text-primary" />
              <span className="font-mono text-2xl font-bold">{isLoading ? "—" : (stats?.skills_count ?? 0)}</span>
              <span className="text-xs uppercase text-muted-foreground tracking-widest">Skills</span>
            </div>
            <div className="p-4 bg-black/40 border border-border flex flex-col items-center justify-center gap-2 col-span-2">
              <Clock className="w-6 h-6 text-primary" />
              <span className="font-mono text-2xl font-bold">{isLoading ? "—" : (stats?.active_sessions ?? 0)}</span>
              <span className="text-xs uppercase text-muted-foreground tracking-widest">Sessions</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
