import { useListMcpServers, useAddMcpServer, useRemoveMcpServer } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Mcp() {
  const { data: servers, refetch } = useListMcpServers();
  const removeServer = useRemoveMcpServer();

  const handleRemove = (id: string) => {
    removeServer.mutate({ id }, { onSuccess: () => refetch() });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">MCP Servers</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Model Context Protocol integration</p>
        </div>
        <Button className="rounded-none font-mono">ADD SERVER</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {servers?.map(s => (
          <Card key={s.id} className="p-6 bg-card border-card-border rounded-none space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-primary" />
                <div>
                  <h3 className="font-mono font-bold text-lg">{s.name}</h3>
                  <div className="font-mono text-xs text-muted-foreground truncate max-w-[200px]">{s.url}</div>
                </div>
              </div>
              <Badge variant={s.status === 'connected' ? "default" : "destructive"} className="rounded-none uppercase">
                {s.status}
              </Badge>
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t border-border">
              <div className="font-mono text-sm">
                <span className="text-muted-foreground">TOOLS PROVIDED: </span>
                <span className="font-bold text-primary">{s.tool_count || 0}</span>
              </div>
              <Button variant="ghost" size="icon" className="rounded-none text-destructive hover:bg-destructive/20" onClick={() => handleRemove(s.id)}>
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
        
        {(!servers || servers.length === 0) && (
          <div className="col-span-full p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
            NO MCP SERVERS CONNECTED
          </div>
        )}
      </div>
    </div>
  );
}
