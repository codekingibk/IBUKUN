import { useGetGatewayStatus, useListPlatforms, useTogglePlatform } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

export default function Gateway() {
  const { data: status, refetch: refetchStatus } = useGetGatewayStatus();
  const { data: platforms, refetch: refetchPlatforms } = useListPlatforms();
  const togglePlatform = useTogglePlatform();

  const handleToggle = (name: string, enabled: boolean) => {
    togglePlatform.mutate({ name, data: { enabled } }, {
      onSuccess: () => {
        refetchStatus();
        refetchPlatforms();
      }
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Gateway Control</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">External communication interfaces</p>
      </div>

      <div className="flex gap-4">
        <Card className="p-6 bg-card border-card-border rounded-none flex-1">
          <div className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Gateway Status</div>
          <div className="mt-2 flex items-center gap-4">
            <Badge variant={status?.running ? "default" : "destructive"} className="rounded-none font-mono text-lg px-4 py-1">
              {status?.running ? "ONLINE" : "OFFLINE"}
            </Badge>
            {status?.uptime_seconds && (
              <span className="font-mono text-muted-foreground">
                UPTIME: {Math.floor(status.uptime_seconds / 3600)}H {Math.floor((status.uptime_seconds % 3600) / 60)}M
              </span>
            )}
          </div>
        </Card>
        <Card className="p-6 bg-card border-card-border rounded-none flex-1">
          <div className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Total Messages</div>
          <div className="mt-2 font-mono font-bold text-3xl">{status?.total_messages || 0}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {platforms?.map(p => (
          <Card key={p.name} className="p-6 bg-black/40 border border-border rounded-none space-y-6 flex flex-col">
            <div className="flex justify-between items-start border-b border-border pb-4">
              <div>
                <h3 className="font-mono font-bold text-xl">{p.display_name}</h3>
                <div className="text-xs font-mono text-muted-foreground uppercase mt-1">STATUS: {p.status}</div>
              </div>
              <Switch 
                checked={p.enabled} 
                disabled={!p.configured}
                onCheckedChange={(c) => handleToggle(p.name, c)}
              />
            </div>
            
            <div className="flex justify-between items-center mt-auto pt-4">
              <Badge variant={p.configured ? "outline" : "destructive"} className="rounded-none uppercase tracking-widest text-[10px]">
                {p.configured ? "CONFIGURED" : "NEEDS CONFIG"}
              </Badge>
              <div className="font-mono text-sm text-muted-foreground">
                MSG: {p.message_count || 0}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
