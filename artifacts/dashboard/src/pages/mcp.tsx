import { useListMcpServers, useAddMcpServer, useRemoveMcpServer } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash, Server, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

export default function Mcp() {
  const { data: servers, refetch } = useListMcpServers();
  const addServer = useAddMcpServer();
  const removeServer = useRemoveMcpServer();

  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ name: "", url: "" });

  const handleRemove = (id: string) => {
    removeServer.mutate({ id }, { onSuccess: () => refetch() });
  };

  const handleAdd = () => {
    if (!form.name.trim() || !form.url.trim()) return;
    addServer.mutate(
      { data: { name: form.name, url: form.url } },
      {
        onSuccess: () => {
          setShowDialog(false);
          setForm({ name: "", url: "" });
          refetch();
        },
      }
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">MCP Servers</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Model Context Protocol integration</p>
        </div>
        <Button className="rounded-none font-mono" onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> ADD SERVER
        </Button>
      </div>

      {showDialog && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-card border-card-border rounded-none p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-mono font-bold text-xl uppercase text-primary">Add MCP Server</h2>
              <Button variant="ghost" size="icon" className="rounded-none" onClick={() => setShowDialog(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Server Name *</label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder="e.g. GitHub MCP"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Server URL *</label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder="e.g. http://localhost:3001"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                className="flex-1 rounded-none bg-primary text-black hover:bg-primary/80 font-mono"
                onClick={handleAdd}
                disabled={addServer.isPending}
              >
                {addServer.isPending ? "CONNECTING..." : "ADD SERVER"}
              </Button>
              <Button variant="outline" className="rounded-none font-mono" onClick={() => setShowDialog(false)}>
                CANCEL
              </Button>
            </div>
          </Card>
        </div>
      )}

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
              <Badge variant={s.status === "connected" ? "default" : "destructive"} className="rounded-none uppercase">
                {s.status}
              </Badge>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-border">
              <div className="font-mono text-sm">
                <span className="text-muted-foreground">TOOLS PROVIDED: </span>
                <span className="font-bold text-primary">{s.tool_count || 0}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-none text-destructive hover:bg-destructive/20"
                onClick={() => handleRemove(s.id)}
              >
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
        {(!servers || servers.length === 0) && (
          <div className="col-span-full p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
            NO MCP SERVERS CONNECTED — CLICK "ADD SERVER" TO CONNECT ONE
          </div>
        )}
      </div>
    </div>
  );
}
