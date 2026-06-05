import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Activity, MessageSquare, Cpu, Brain, Code2, Wrench, Network, Clock, Server, Plug, Settings } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." className="font-mono uppercase" />
      <CommandList className="font-mono uppercase text-sm">
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => runCommand(() => setLocation("/"))}>
            <Activity className="mr-2 h-4 w-4" />
            Dashboard
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/chat"))}>
            <MessageSquare className="mr-2 h-4 w-4" />
            Chat
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/models"))}>
            <Cpu className="mr-2 h-4 w-4" />
            Models
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/memory"))}>
            <Brain className="mr-2 h-4 w-4" />
            Memory
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/skills"))}>
            <Code2 className="mr-2 h-4 w-4" />
            Skills
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/tools"))}>
            <Wrench className="mr-2 h-4 w-4" />
            Tools
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/gateway"))}>
            <Network className="mr-2 h-4 w-4" />
            Gateway
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/cron"))}>
            <Clock className="mr-2 h-4 w-4" />
            Scheduler
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/mcp"))}>
            <Server className="mr-2 h-4 w-4" />
            MCP Servers
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setLocation("/plugins"))}>
            <Plug className="mr-2 h-4 w-4" />
            Plugins
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="System">
          <CommandItem onSelect={() => runCommand(() => setLocation("/settings"))}>
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
