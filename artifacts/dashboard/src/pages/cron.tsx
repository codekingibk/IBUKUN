import { useListCronJobs, useCreateCronJob, useDeleteCronJob, useToggleCronJob } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Trash, Clock } from "lucide-react";

export default function Cron() {
  const { data: jobs, refetch } = useListCronJobs();
  const deleteJob = useDeleteCronJob();
  const toggleJob = useToggleCronJob();

  // Omitted create job form for brevity, would be a dialog

  const handleDelete = (id: string) => {
    deleteJob.mutate({ id }, { onSuccess: () => refetch() });
  };

  const handleToggle = (id: string, enabled: boolean) => {
    toggleJob.mutate({ id, data: { enabled } }, { onSuccess: () => refetch() });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Scheduler</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Autonomous task execution timeline</p>
        </div>
        <Button className="rounded-none font-mono">NEW SCHEDULE</Button>
      </div>

      <div className="space-y-4">
        {jobs?.map(job => (
          <Card key={job.id} className="p-6 bg-card border-card-border rounded-none flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center justify-center bg-black/40 border border-border p-3 min-w-32">
                <Clock className="w-5 h-5 text-primary mb-1" />
                <span className="font-mono text-xs font-bold">{job.schedule}</span>
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-lg">{job.name}</h3>
                <div className="font-mono text-xs text-muted-foreground">
                  NEXT RUN: {job.next_run ? new Date(job.next_run).toLocaleString() : 'N/A'}
                </div>
                {job.natural_language && (
                  <div className="font-mono text-sm text-primary">"{job.natural_language}"</div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="font-mono text-xs text-muted-foreground text-right">
                <div>RUNS: {job.run_count || 0}</div>
                <div>LAST: {job.last_run ? new Date(job.last_run).toLocaleString() : 'NEVER'}</div>
              </div>
              <Switch 
                checked={job.enabled} 
                onCheckedChange={(c) => handleToggle(job.id, c)}
              />
              <Button variant="ghost" size="icon" className="rounded-none text-destructive hover:bg-destructive/20 hover:text-destructive" onClick={() => handleDelete(job.id)}>
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
        
        {(!jobs || jobs.length === 0) && (
          <div className="p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
            NO SCHEDULED TASKS ACTIVE
          </div>
        )}
      </div>
    </div>
  );
}
