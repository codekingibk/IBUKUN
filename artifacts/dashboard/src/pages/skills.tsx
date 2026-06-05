import { useListSkills, useCreateSkill, useDeleteSkill } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Code2, Plus, Trash2, X, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

export default function Skills() {
  const { data: skills, refetch } = useListSkills();
  const createSkill = useCreateSkill();
  const deleteSkill = useDeleteSkill();

  const [showDialog, setShowDialog] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", code: "" });

  const handleCreate = () => {
    if (!form.name.trim() || !form.description.trim() || !form.code.trim()) return;
    createSkill.mutate(
      { data: { name: form.name, description: form.description, code: form.code } },
      {
        onSuccess: () => {
          setShowDialog(false);
          setForm({ name: "", description: "", code: "" });
          refetch();
        },
      }
    );
  };

  const handleDelete = (name: string) => {
    deleteSkill.mutate({ name }, { onSuccess: () => refetch() });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Skills Hub</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Agent capability extensions</p>
        </div>
        <Button className="rounded-none font-mono" onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> NEW SKILL
        </Button>
      </div>

      {showDialog && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl bg-card border-card-border rounded-none p-6 space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="font-mono font-bold text-xl uppercase text-primary flex items-center gap-2">
                <Code2 className="w-5 h-5" /> Create New Skill
              </h2>
              <Button variant="ghost" size="icon" className="rounded-none" onClick={() => setShowDialog(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="font-mono text-xs uppercase text-muted-foreground">Skill Name *</label>
                  <Input
                    className="rounded-none border-border bg-black/40 font-mono"
                    placeholder="e.g. summarize_text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value.replace(/\s/g, "_") })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-xs uppercase text-muted-foreground">Description *</label>
                  <Input
                    className="rounded-none border-border bg-black/40 font-mono"
                    placeholder="What this skill does"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="font-mono text-xs uppercase text-muted-foreground">Skill Code *</label>
                <Textarea
                  className="rounded-none border-border bg-black/40 font-mono text-xs min-h-[200px]"
                  placeholder={`async def run(args):\n    # Your skill implementation\n    text = args.get("text", "")\n    return {"result": text[:100]}`}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                className="flex-1 rounded-none bg-primary text-black hover:bg-primary/80 font-mono"
                onClick={handleCreate}
                disabled={createSkill.isPending || !form.name.trim() || !form.description.trim() || !form.code.trim()}
              >
                {createSkill.isPending ? "CREATING..." : "CREATE SKILL"}
              </Button>
              <Button variant="outline" className="rounded-none font-mono" onClick={() => setShowDialog(false)}>
                CANCEL
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {skills?.map(s => (
          <Card key={s.name} className="bg-card border-card-border rounded-none overflow-hidden">
            <div className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-primary flex-shrink-0" />
                  <h3 className="font-mono font-bold text-lg">{s.name}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {s.auto_generated && <Badge className="rounded-none bg-primary/20 text-primary text-[10px] uppercase">AUTO-GEN</Badge>}
                  <Button variant="ghost" size="icon" className="rounded-none text-destructive hover:bg-destructive/20 w-7 h-7" onClick={() => handleDelete(s.name)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <p className="font-mono text-sm text-muted-foreground">{s.description}</p>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="text-xs font-mono text-muted-foreground">USAGE: {s.usage_count}</span>
                {s.code && (
                  <Button variant="ghost" size="sm" className="rounded-none font-mono text-xs h-6" onClick={() => setExpanded(expanded === s.name ? null : s.name)}>
                    {expanded === s.name ? <ChevronDown className="w-3 h-3 mr-1" /> : <ChevronRight className="w-3 h-3 mr-1" />}
                    {expanded === s.name ? "HIDE CODE" : "VIEW CODE"}
                  </Button>
                )}
              </div>
            </div>
            {expanded === s.name && s.code && (
              <div className="border-t border-border bg-black/60 p-4">
                <pre className="font-mono text-xs text-green-400 overflow-x-auto whitespace-pre">{s.code}</pre>
              </div>
            )}
          </Card>
        ))}
        {(!skills || skills.length === 0) && (
          <div className="col-span-full p-16 text-center border border-border bg-black/20 space-y-3">
            <Code2 className="w-10 h-10 text-muted-foreground mx-auto" />
            <div className="font-mono text-muted-foreground">NO SKILLS — CREATE ONE OR LET THE AGENT AUTO-GENERATE</div>
          </div>
        )}
      </div>
    </div>
  );
}
