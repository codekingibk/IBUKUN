import { Layout } from "@/components/layout";
import { CommandPalette } from "@/components/command-palette";
import { Switch, Route } from "wouter";
import Dashboard from "@/pages/dashboard";
import Chat from "@/pages/chat";
import Models from "@/pages/models";
import Memory from "@/pages/memory";
import Skills from "@/pages/skills";
import Tools from "@/pages/tools";
import Gateway from "@/pages/gateway";
import Cron from "@/pages/cron";
import Mcp from "@/pages/mcp";
import Plugins from "@/pages/plugins";
import Settings from "@/pages/settings";
import Subagents from "@/pages/subagents";

function AppRoutes() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/chat" component={Chat} />
        <Route path="/models" component={Models} />
        <Route path="/memory" component={Memory} />
        <Route path="/skills" component={Skills} />
        <Route path="/tools" component={Tools} />
        <Route path="/gateway" component={Gateway} />
        <Route path="/cron" component={Cron} />
        <Route path="/mcp" component={Mcp} />
        <Route path="/plugins" component={Plugins} />
        <Route path="/settings" component={Settings} />
        <Route path="/subagents" component={Subagents} />
        <Route>
          <div className="flex flex-col items-center justify-center h-full space-y-4">
            <div className="text-4xl font-bold font-mono text-primary animate-pulse">404</div>
            <div className="text-muted-foreground font-mono uppercase tracking-widest">
              Module offline or not found
            </div>
          </div>
        </Route>
      </Switch>
      <CommandPalette />
    </Layout>
  );
}

export default AppRoutes;
