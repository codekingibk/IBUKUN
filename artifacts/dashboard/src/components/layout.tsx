import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Activity, MessageSquare, Cpu, Brain, Code2, Wrench, 
  Network, Clock, Server, Plug, Settings, Command, Bot
} from "lucide-react";
import { 
  useHealthCheck, getHealthCheckQueryKey,
  useGetCurrentModel, getGetCurrentModelQueryKey 
} from "@workspace/api-client-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/models", label: "Models", icon: Cpu },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/skills", label: "Skills", icon: Code2 },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/subagents", label: "Subagents", icon: Bot },
  { href: "/gateway", label: "Gateway", icon: Network },
  { href: "/cron", label: "Scheduler", icon: Clock },
  { href: "/mcp", label: "MCP Servers", icon: Server },
  { href: "/plugins", label: "Plugins", icon: Plug },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 border-r border-border bg-sidebar flex flex-col h-full">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-8 h-8 bg-primary flex items-center justify-center text-primary-foreground font-bold font-mono">
          IB
        </div>
        <div className="flex flex-col">
          <span className="font-bold tracking-widest text-sm">IBUKUN OS</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest">v0.1.0-alpha</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm uppercase tracking-wider font-mono cursor-pointer transition-colors",
                  isActive 
                    ? "bg-primary text-primary-foreground font-bold" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}>
                  <Icon className="w-4 h-4" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground bg-black/50 p-2 border border-border">
          <Command className="w-3 h-3" />
          <span>CMD+K TO OPEN PALETTE</span>
        </div>
      </div>
    </div>
  );
}

export function StatusBar() {
  const { data: health } = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey(), refetchInterval: 10000 } });
  const { data: currentModel } = useGetCurrentModel({ query: { queryKey: getGetCurrentModelQueryKey(), refetchInterval: 30000 } });
  
  const isHealthy = health?.status === "ok";

  return (
    <div className="h-8 border-t border-border bg-sidebar flex items-center justify-between px-4 text-xs font-mono uppercase tracking-widest">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-none", isHealthy ? "bg-green-500 animate-pulse" : "bg-red-500")}></div>
          <span className={isHealthy ? "text-green-500" : "text-red-500"}>
            {isHealthy ? "SYSTEM ONLINE" : "SYSTEM OFFLINE"}
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-4 text-muted-foreground">
        {currentModel && (
          <div className="flex items-center gap-2">
            <Cpu className="w-3 h-3" />
            <span>{currentModel.provider} :: {currentModel.model}</span>
          </div>
        )}
        <span>LATENCY: 14MS</span>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen w-full bg-background text-foreground overflow-hidden dark">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto relative">
          {children}
        </main>
      </div>
      <StatusBar />
    </div>
  );
}
