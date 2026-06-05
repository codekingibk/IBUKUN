import { useGetMemoryStats, useListMemory, useClearMemory, useSearchMemory } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brain, Search, Trash2 } from "lucide-react";
import { useState } from "react";

export default function Memory() {
  const { data: stats, refetch: refetchStats } = useGetMemoryStats();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const { data: entries, refetch: refetchEntries } = useListMemory({});
  const searchMemory = useSearchMemory();
  const clearMemory = useClearMemory();

  const handleClear = () => {
    clearMemory.mutate(undefined, {
      onSuccess: () => {
        refetchStats();
        refetchEntries();
        setIsSearching(false);
        setSearchQuery("");
      },
    });
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    searchMemory.mutate({ data: { query: searchQuery } });
  };

  const displayEntries = isSearching ? (searchMemory.data ?? []) : (entries ?? []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold font-mono uppercase tracking-tighter text-primary">Memory Browser</h1>
          <p className="text-muted-foreground uppercase tracking-widest mt-2">Neural pathway inspection</p>
        </div>
        <Button variant="destructive" className="rounded-none font-mono" onClick={handleClear} disabled={clearMemory.isPending}>
          <Trash2 className="w-4 h-4 mr-2" />
          {clearMemory.isPending ? "PURGING..." : "PURGE MEMORY"}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-card border-card-border rounded-none">
          <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Total Entries</div>
          <div className="text-3xl font-bold font-mono text-primary">{stats?.total_entries ?? 0}</div>
        </Card>
        <Card className="p-4 bg-card border-card-border rounded-none">
          <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Total Sessions</div>
          <div className="text-3xl font-bold font-mono">{stats?.total_sessions ?? 0}</div>
        </Card>
        <Card className="p-4 bg-card border-card-border rounded-none col-span-2">
          <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Memory Status</div>
          <div className="flex items-center gap-2 mt-1">
            <Brain className="w-5 h-5 text-primary" />
            <span className="font-mono font-bold">
              {(stats?.total_entries ?? 0) > 0 ? "ACTIVE — MEMORY STREAM LIVE" : "EMPTY — NO MEMORIES STORED"}
            </span>
          </div>
        </Card>
      </div>

      <div className="flex gap-2">
        <Input
          className="rounded-none border-border bg-card font-mono flex-1"
          placeholder="SEARCH MEMORY STREAM..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <Button className="rounded-none font-mono" onClick={handleSearch} disabled={searchMemory.isPending}>
          <Search className="w-4 h-4 mr-2" />
          {searchMemory.isPending ? "SEARCHING..." : "SEARCH"}
        </Button>
        {isSearching && (
          <Button
            variant="outline"
            className="rounded-none font-mono"
            onClick={() => { setIsSearching(false); setSearchQuery(""); }}
          >
            CLEAR
          </Button>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-mono font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2">
          {isSearching ? `Search Results for "${searchQuery}"` : "Memory Stream"}
        </h2>
        <div className="space-y-4">
          {displayEntries.map(e => (
            <Card key={e.id} className="p-4 bg-black/40 border border-border rounded-none">
              <div className="flex justify-between items-start mb-2">
                <div className="text-xs text-muted-foreground font-mono">{new Date(e.created_at).toLocaleString()}</div>
                {e.session_id && (
                  <div className="text-xs font-mono text-primary/60 bg-primary/10 px-2 py-0.5">
                    SESSION: {e.session_id.slice(0, 8)}
                  </div>
                )}
              </div>
              <div className="font-mono text-sm">{e.content}</div>
              {e.summary && (
                <div className="mt-2 text-xs font-mono text-primary border-l-2 border-primary pl-2">{e.summary}</div>
              )}
            </Card>
          ))}
          {displayEntries.length === 0 && (
            <div className="p-12 text-center border border-border bg-black/20 font-mono text-muted-foreground">
              {isSearching ? `NO RESULTS FOR "${searchQuery}"` : "NO MEMORIES STORED YET"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
