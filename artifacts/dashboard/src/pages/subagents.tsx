import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Bot, Plus, Trash2, RefreshCw, X, CheckCircle, AlertCircle, Loader2, Clock } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface SubagentTask {
  id: string;
  task: string;
  status: "running" | "completed" | "failed" | "cancelled";
  created_at: string;
  completed_at: string | null;
  result: string | null;
  error: string | null;
  session_id: string;
  tokens_used: number;
  model_used: string;
  provider_used: string;
}

function useSubagents() {
  return useQuery<SubagentTask[]>({
    queryKey: ["subagents"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/subagents`);
      return res.json();
    },
    refetchInterval: 2000,
  });
}

function useSpawnSubagent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { task: string }) => {
      const res = await fetch(`${BASE}/api/subagents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json() as Promise<SubagentTask>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subagents"] }),
  });
}

function useClearSubagents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fetch(`${BASE}/api/subagents`, { method: "DELETE" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subagents"] }),
  });
}

function useDeleteSubagent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await fetch(`${BASE}/api/subagents/${id}`, { method: "DELETE" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subagents"] }),
  });
}

const STATUS_CONFIG = {
  running: { color: "text-yellow-400", icon: Loader2, label: "RUNNING", spin: true },
  completed: { color: "text-green-400", icon: CheckCircle, label: "DONE", spin: false },
  failed: { color: "text-red-400", icon: AlertCircle, label: "FAILED", spin: false },
  cancelled: { color: "text-muted-foreground", icon: X, label: "CANCELLED", spin: false },
} as const;

export default function Subagents() {
  const { data: subagents, isFetching } = useSubagents();
  const spawn = useSpawnSubagent();
  const clear = useClearSubagents();
  const deleteOne = useDeleteSubagent();

  const [showDialog, setShowDialog] = useState(false);
  const [task, setTask] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const running = subagents?.filter(s => s.status === "running").length ?? 0;

  const handleSpawn = () => {
    if (!task.trim()) return;
    spawn.mutate({ task }, {
      onSuccess: () => {
        setTask("");
        setShowDialog(false);
      },
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Subagents</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Isolated parallel task delegation</p>
        </div>
        <div className="flex gap-2">
          {(subagents?.some(s => s.status !== "running")) && (
            <Button variant="outline" className="rounded-none font-mono" onClick={() => clear.mutate()}>
              CLEAR COMPLETED
            </Button>
          )}
          <Button className="rounded-none font-mono" onClick={() => setShowDialog(true)}>
            <Plus className="w-4 h-4 mr-2" /> SPAWN SUBAGENT
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total", value: subagents?.length ?? 0, color: "text-foreground" },
          { label: "Running", value: running, color: "text-yellow-400" },
          { label: "Completed", value: subagents?.filter(s => s.status === "completed").length ?? 0, color: "text-green-400" },
          { label: "Failed", value: subagents?.filter(s => s.status === "failed").length ?? 0, color: "text-red-400" },
        ].map(stat => (
          <Card key={stat.label} className="p-4 bg-card border-card-border rounded-none text-center">
            <div className="text-xs font-mono text-muted-foreground uppercase mb-1">{stat.label}</div>
            <div className={cn("text-2xl font-bold font-mono", stat.color)}>{stat.value}</div>
          </Card>
        ))}
      </div>

      {/* Spawn dialog */}
      {showDialog && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl bg-card border-card-border rounded-none p-6 space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="font-mono font-bold text-xl uppercase text-primary flex items-center gap-2">
                <Bot className="w-5 h-5" /> Spawn Subagent
              </h2>
              <Button variant="ghost" size="icon" className="rounded-none" onClick={() => setShowDialog(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase text-muted-foreground">Task / Objective *</label>
              <Textarea
                className="rounded-none border-border bg-black/40 font-mono min-h-[120px]"
                placeholder="e.g. Search for recent AI papers on agent memory and summarize the top 3 findings"
                value={task}
                onChange={(e) => setTask(e.target.value)}
              />
              <div className="text-xs font-mono text-muted-foreground">The subagent runs in an isolated session with its own context.</div>
            </div>
            <div className="flex gap-3">
              <Button
                className="flex-1 rounded-none bg-primary text-black hover:bg-primary/80 font-mono"
                onClick={handleSpawn}
                disabled={spawn.isPending || !task.trim()}
              >
                {spawn.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> SPAWNING...</> : "SPAWN SUBAGENT"}
              </Button>
              <Button variant="outline" className="rounded-none font-mono" onClick={() => setShowDialog(false)}>CANCEL</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Subagent list */}
      <div className="space-y-3">
        {isFetching && running > 0 && (
          <div className="flex items-center gap-2 text-xs font-mono text-yellow-400">
            <RefreshCw className="w-3 h-3 animate-spin" /> POLLING — {running} SUBAGENT{running !== 1 ? "S" : ""} RUNNING
          </div>
        )}

        {subagents?.map(s => {
          const cfg = STATUS_CONFIG[s.status];
          const Icon = cfg.icon;
          const isExpanded = expandedId === s.id;

          return (
            <Card key={s.id} className="bg-card border-card-border rounded-none overflow-hidden">
              <div
                className="p-4 flex items-center gap-4 cursor-pointer hover:bg-black/20"
                onClick={() => setExpandedId(isExpanded ? null : s.id)}
              >
                <Icon className={cn("w-5 h-5 flex-shrink-0", cfg.color, cfg.spin && "animate-spin")} />
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-sm font-bold truncate">{s.task}</div>
                  <div className="font-mono text-xs text-muted-foreground mt-0.5">
                    {new Date(s.created_at).toLocaleString()} · {s.provider_used}/{s.model_used}
                    {s.tokens_used > 0 && ` · ${s.tokens_used} tokens`}
                  </div>
                </div>
                <Badge className={cn("rounded-none font-mono text-[10px] uppercase tracking-widest", cfg.color, "bg-transparent border border-current")}>
                  {cfg.label}
                </Badge>
                {s.status === "running" && (
                  <Button variant="ghost" size="icon" className="rounded-none text-destructive w-6 h-6" onClick={(e) => { e.stopPropagation(); deleteOne.mutate(s.id); }}>
                    <X className="w-3 h-3" />
                  </Button>
                )}
              </div>

              {isExpanded && (s.result || s.error) && (
                <div className="border-t border-border p-4 bg-black/40">
                  <div className="text-xs font-mono text-muted-foreground uppercase mb-2">
                    {s.error ? "Error Output" : "Agent Output"}
                  </div>
                  <pre className={cn("font-mono text-sm whitespace-pre-wrap break-words", s.error ? "text-red-400" : "text-foreground")}>
                    {s.error ?? s.result}
                  </pre>
                  {s.completed_at && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-mono text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      Completed {new Date(s.completed_at).toLocaleString()}
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}

        {(!subagents || subagents.length === 0) && (
          <div className="p-16 text-center border border-border bg-black/20 space-y-3">
            <Bot className="w-10 h-10 text-muted-foreground mx-auto" />
            <div className="font-mono text-muted-foreground">NO SUBAGENTS — SPAWN ONE TO DELEGATE PARALLEL TASKS</div>
          </div>
        )}
      </div>
    </div>
  );
}
