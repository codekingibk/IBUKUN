import { useListSkills } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Code2 } from "lucide-react";

export default function Skills() {
  const { data: skills } = useListSkills();

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Skills Hub</h1>
        <p className="text-muted-foreground uppercase tracking-widest mt-2">Agent capability extensions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {skills?.map(s => (
          <Card key={s.name} className="p-6 bg-card border-card-border rounded-none space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-primary" />
                <h3 className="font-mono font-bold text-lg">{s.name}</h3>
              </div>
              {s.auto_generated && <Badge className="rounded-none bg-primary/20 text-primary">AUTO-GEN</Badge>}
            </div>
            <p className="font-mono text-sm text-muted-foreground">{s.description}</p>
            <div className="text-xs font-mono text-muted-foreground border-t border-border pt-2">
              USAGE COUNT: {s.usage_count}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
