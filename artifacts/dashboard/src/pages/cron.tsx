import { useListCronJobs, useCreateCronJob, useDeleteCronJob, useToggleCronJob } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash, Clock, Plus, X, Wand2, Loader2 } from "lucide-react";
import { useState } from "react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Cron() {
  const { data: jobs, refetch } = useListCronJobs();
  const createJob = useCreateCronJob();
  const deleteJob = useDeleteCronJob();
  const toggleJob = useToggleCronJob();

  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ name: "", schedule: "0 * * * *", task: "", natural_language: "" });
  const [parsing, setParsing] = useState(false);

  const handleDelete = (id: string) => {
    deleteJob.mutate({ id }, { onSuccess: () => refetch() });
  };

  const handleToggle = (id: string, enabled: boolean) => {
    toggleJob.mutate({ id, data: { enabled } }, { onSuccess: () => refetch() });
  };

  const handleParseNL = async () => {
    if (!form.natural_language.trim()) return;
    setParsing(true);
    try {
      const res = await fetch(`${BASE}/api/cron/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ natural_language: form.natural_language }),
      });
      const data = await res.json() as { expression: string };
      setForm(f => ({ ...f, schedule: data.expression }));
    } finally {
      setParsing(false);
    }
  };

  const handleCreate = () => {
    if (!form.name.trim() || !form.schedule.trim()) return;
    createJob.mutate(
      { data: { name: form.name, schedule: form.schedule, task: form.task } },
      {
        onSuccess: () => {
          setShowDialog(false);
          setForm({ name: "", schedule: "0 * * * *", task: "", natural_language: "" });
          refetch();
        },
      }
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Scheduler</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Autonomous task execution timeline</p>
        </div>
        <Button className="rounded-none font-mono" onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> NEW SCHEDULE
        </Button>
      </div>

      {showDialog && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-card border-card-border rounded-none p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-mono font-bold text-xl uppercase text-primary">New Scheduled Task</h2>
              <Button variant="ghost" size="icon" className="rounded-none" onClick={() => setShowDialog(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Task Name *</label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder="e.g. Daily Summary"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              {/* Natural language input */}
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-1">
                  <Wand2 className="w-3 h-3 text-primary" /> Natural Language Schedule
                </label>
                <div className="flex gap-2">
                  <Input
                    className="rounded-none border-border bg-black/40 font-mono flex-1"
                    placeholder='e.g. "every day at 9am" or "every monday noon"'
                    value={form.natural_language}
                    onChange={(e) => setForm({ ...form, natural_language: e.target.value })}
                    onKeyDown={(e) => e.key === "Enter" && handleParseNL()}
                  />
                  <Button
                    variant="outline"
                    className="rounded-none font-mono shrink-0"
                    onClick={handleParseNL}
                    disabled={parsing || !form.natural_language.trim()}
                  >
                    {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : "PARSE"}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Cron Expression *</label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder="0 * * * *"
                  value={form.schedule}
                  onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                />
                <div className="text-xs font-mono text-muted-foreground">Format: min hour day month weekday</div>
              </div>

              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Task / Prompt</label>
                <Input
                  className="rounded-none border-border bg-black/40 font-mono"
                  placeholder="e.g. Summarize today's news and send to Telegram"
                  value={form.task}
                  onChange={(e) => setForm({ ...form, task: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                className="flex-1 rounded-none bg-primary text-black hover:bg-primary/80 font-mono"
                onClick={handleCreate}
                disabled={createJob.isPending || !form.name.trim() || !form.schedule.trim() || !form.task.trim()}
              >
                {createJob.isPending ? "CREATING..." : "CREATE SCHEDULE"}
              </Button>
              <Button variant="outline" className="rounded-none font-mono" onClick={() => setShowDialog(false)}>
                CANCEL
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        {jobs?.map(job => (
          <Card key={job.id} className="p-6 bg-card border-card-border rounded-none flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center justify-center bg-black/40 border border-border p-3 min-w-32">
                <Clock className="w-5 h-5 text-primary mb-1" />
                <span className="font-mono text-xs font-bold">{job.schedule}</span>
                {job.natural_language && (
                  <span className="font-mono text-[10px] text-primary/60 mt-1 text-center">"{job.natural_language}"</span>
                )}
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-lg">{job.name}</h3>
                <div className="font-mono text-xs text-muted-foreground">
                  NEXT RUN: {job.next_run ? new Date(job.next_run).toLocaleString() : "N/A"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="font-mono text-xs text-muted-foreground text-right">
                <div>RUNS: {job.run_count || 0}</div>
                <div>LAST: {job.last_run ? new Date(job.last_run).toLocaleString() : "NEVER"}</div>
              </div>
              <Switch checked={job.enabled} onCheckedChange={(c) => handleToggle(job.id, c)} />
              <Button
                variant="ghost"
                size="icon"
                className="rounded-none text-destructive hover:bg-destructive/20 hover:text-destructive"
                onClick={() => handleDelete(job.id)}
              >
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
        {(!jobs || jobs.length === 0) && (
          <div className="p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
            NO SCHEDULED TASKS — TYPE A NATURAL LANGUAGE SCHEDULE OR ENTER A CRON EXPRESSION
          </div>
        )}
      </div>
    </div>
  );
}
