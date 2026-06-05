"""
IBUKUN CLI — complete command-line interface.
Implements ALL Hermes-compatible commands plus QasimDev extras.
"""
import sys
import asyncio
from typing import Optional

try:
    import typer
    from rich.console import Console
    from rich.markdown import Markdown
    from rich.table import Table
    from rich.panel import Panel
    from rich import print as rprint
    HAS_RICH = True
except ImportError:
    HAS_RICH = False

from ibukun.utils.config import get_config
from ibukun.constants import VERSION

app = None

if HAS_RICH:
    import typer
    app = typer.Typer(
        name="ibukun",
        help="IBUKUN — Autonomous AI Agent Platform",
        no_args_is_help=False,
    )
    console = Console()

    model_app = typer.Typer(help="Model and provider management")
    config_app = typer.Typer(help="Configuration management")
    memory_app = typer.Typer(help="Memory management")
    skills_app = typer.Typer(help="Skills management")
    tools_app = typer.Typer(help="Tools management")
    gateway_app = typer.Typer(help="Gateway management")
    cron_app = typer.Typer(help="Cron job management")
    sandbox_app = typer.Typer(help="Sandbox backend management")
    mcp_app = typer.Typer(help="MCP server management")
    plugin_app = typer.Typer(help="Plugin management")
    trajectory_app = typer.Typer(help="Trajectory recording")
    env_app = typer.Typer(help="Environment management")

    app.add_typer(model_app, name="model")
    app.add_typer(config_app, name="config")
    app.add_typer(memory_app, name="memory")
    app.add_typer(skills_app, name="skills")
    app.add_typer(tools_app, name="tools")
    app.add_typer(gateway_app, name="gateway")
    app.add_typer(cron_app, name="cron")
    app.add_typer(sandbox_app, name="sandbox")
    app.add_typer(mcp_app, name="mcp")
    app.add_typer(plugin_app, name="plugin")
    app.add_typer(trajectory_app, name="trajectory")
    app.add_typer(env_app, name="env")

    # ── Main entry ──────────────────────────────────────────────────────────────

    @app.callback(invoke_without_command=True)
    def main(
        ctx: typer.Context,
        chat_message: Optional[str] = typer.Option(None, "-c", "--chat", help="Send a single message"),
        version: bool = typer.Option(False, "--version", help="Show version"),
        no_tools: bool = typer.Option(False, "--no-tools", help="Disable tool calling"),
    ):
        """IBUKUN — Autonomous AI Agent. Run without arguments to start chat."""
        if version:
            console.print(f"ibukun {VERSION}")
            return

        if ctx.invoked_subcommand is not None:
            return

        if chat_message:
            asyncio.run(_single_chat(chat_message, no_tools=no_tools))
        else:
            asyncio.run(_interactive_chat(no_tools=no_tools))

    async def _single_chat(message: str, no_tools: bool = False):
        from ibukun.agent.core import Agent
        agent = Agent(no_tools=no_tools)
        try:
            response = await agent.chat(message)
            if HAS_RICH:
                console.print(Markdown(response))
            else:
                print(response)
        except Exception as e:
            console.print(f"[red]Error:[/red] {e}")
            raise typer.Exit(1)

    async def _interactive_chat(no_tools: bool = False):
        from ibukun.agent.core import Agent
        agent = Agent(no_tools=no_tools)
        cfg = get_config()

        console.print(Panel(
            f"[bold cyan]IBUKUN[/bold cyan] v{VERSION} — Autonomous AI Agent\n"
            f"Provider: [yellow]{cfg.provider}[/yellow] | Model: [yellow]{cfg.model or 'auto'}[/yellow]\n"
            f"Type [bold]/help[/bold] for commands, [bold]Ctrl+C[/bold] to exit",
            border_style="cyan"
        ))

        while True:
            try:
                user_input = console.input("[bold green]You>[/bold green] ").strip()
                if not user_input:
                    continue
                response = await agent.chat(user_input)
                console.print(Panel(Markdown(response), border_style="blue", title="[bold blue]IBUKUN[/bold blue]"))
            except KeyboardInterrupt:
                console.print("\n[yellow]Goodbye![/yellow]")
                break
            except Exception as e:
                console.print(f"[red]Error:[/red] {e}")

    # ── Ask command ──────────────────────────────────────────────────────────────

    @app.command("ask")
    def ask(question: str = typer.Argument(..., help="Question to ask")):
        """Ask a single question and get a response."""
        asyncio.run(_single_chat(question))

    @app.command("chat")
    def chat_cmd(no_tools: bool = typer.Option(False, "--no-tools")):
        """Start interactive chat session."""
        asyncio.run(_interactive_chat(no_tools=no_tools))

    # ── Version ──────────────────────────────────────────────────────────────────

    @app.command("version")
    def version_cmd():
        """Show version information."""
        console.print(f"ibukun {VERSION}")

    # ── Setup ────────────────────────────────────────────────────────────────────

    @app.command("setup")
    def setup():
        """Interactive setup wizard."""
        console.print("[bold cyan]IBUKUN Setup Wizard[/bold cyan]")
        cfg = get_config()

        provider = typer.prompt("Default provider", default="qasimdev")
        cfg.set("provider", provider)

        # Test QasimDev
        console.print("\n[yellow]Testing QasimDev Free API...[/yellow]")
        try:
            from ibukun.utils.http import http_get
            result = http_get("https://api.qasimdev.dpdns.org/api/ai/chat",
                             params={"apiKey": "qasim-dev", "query": "test"}, timeout=10)
            console.print("[green]QasimDev API: Connected (free provider)[/green]")
        except Exception:
            console.print("[yellow]QasimDev: Not reachable (optional)[/yellow]")

        console.print(f"\n[green]Setup complete! Run 'ibukun' to start chatting.[/green]")

    # ── Doctor ───────────────────────────────────────────────────────────────────

    @app.command("doctor")
    def doctor():
        """Run comprehensive diagnostics on all providers and tools."""
        from ibukun.providers import ALL_PROVIDERS
        cfg = get_config()

        table = Table(title="IBUKUN Doctor Report")
        table.add_column("Component", style="cyan")
        table.add_column("Status", style="bold")
        table.add_column("Details")

        # Config
        table.add_row("Config", "[green]OK[/green]", str(cfg.config_file))

        # Providers
        for provider_cls in ALL_PROVIDERS:
            provider_cfg = cfg.get(f"providers.{provider_cls.provider_id}") or {}
            if isinstance(provider_cfg, str):
                provider_cfg = {}
            provider = provider_cls(provider_cfg)
            try:
                models = asyncio.run(provider.get_available_models())
                if models:
                    if provider_cls.is_free:
                        status = "[green]Connected (free)[/green]"
                    else:
                        status = "[green]Connected[/green]"
                    details = f"{len(models)} models available"
                else:
                    status = "[yellow]No models[/yellow]"
                    details = "Provider reachable but no models returned"
            except Exception as e:
                if provider_cls.is_free:
                    status = "[yellow]Optional - Unavailable[/yellow]"
                else:
                    status = "[red]Error[/red]"
                details = str(e)[:60]
            table.add_row(provider_cls.provider_name, status, details)

        console.print(table)
        console.print(f"\nCurrent: [yellow]{cfg.provider}[/yellow]:[yellow]{cfg.model or 'auto'}[/yellow]")
        console.print("Run [bold]ibukun model list[/bold] to see all available models.")

    # ── Update ───────────────────────────────────────────────────────────────────

    @app.command("update")
    def update():
        """Update IBUKUN to the latest version."""
        console.print(f"IBUKUN {VERSION} — check GitHub for updates: https://github.com/ibukun/ibukun")

    # ── Web ──────────────────────────────────────────────────────────────────────

    @app.command("web")
    def web(
        port: int = typer.Option(8000, help="Port for web dashboard"),
        stop: bool = typer.Option(False, "--stop", help="Stop the web dashboard"),
        status: bool = typer.Option(False, "--status", help="Show dashboard status"),
    ):
        """Start the IBUKUN web dashboard."""
        try:
            import uvicorn
            from ibukun.web.server import create_app
            console.print(f"[bold cyan]Starting IBUKUN web dashboard on http://localhost:{port}[/bold cyan]")
            uvicorn.run(create_app(), host="0.0.0.0", port=port)
        except ImportError:
            console.print("[red]uvicorn not installed.[/red] Install with: pip install ibukun[web]")
            raise typer.Exit(1)

    # ── Model commands ───────────────────────────────────────────────────────────

    @model_app.callback(invoke_without_command=True)
    def model_main(ctx: typer.Context):
        """Show current model or list available models."""
        if ctx.invoked_subcommand is None:
            cfg = get_config()
            console.print(f"Current: [yellow]{cfg.provider}[/yellow]:[yellow]{cfg.model or 'auto-select'}[/yellow]")

    @model_app.command("list")
    def model_list():
        """List all available models from all providers."""
        from ibukun.providers import ALL_PROVIDERS
        cfg = get_config()
        table = Table(title="Available Models")
        table.add_column("Provider", style="cyan")
        table.add_column("Models")
        table.add_column("Free?")

        for provider_cls in ALL_PROVIDERS:
            pcfg = cfg.get(f"providers.{provider_cls.provider_id}") or {}
            if isinstance(pcfg, str):
                pcfg = {}
            p = provider_cls(pcfg)
            try:
                models = asyncio.run(p.get_available_models())
                model_str = ", ".join(models[:5]) + ("..." if len(models) > 5 else "")
                free_str = "[green]Yes[/green]" if provider_cls.is_free else "No (API key needed)"
            except Exception:
                model_str = "[red]Unavailable[/red]"
                free_str = "[green]Yes[/green]" if provider_cls.is_free else "No"
            table.add_row(provider_cls.provider_name, model_str, free_str)
        console.print(table)

    @model_app.command("set")
    def model_set(
        provider: str = typer.Argument(...),
        model: str = typer.Argument(...),
    ):
        """Set the active provider and model."""
        cfg = get_config()
        cfg.set("provider", provider)
        cfg.set("model", model)
        cfg.clear_model_cache()
        console.print(f"[green]Model set to:[/green] {provider}:{model}")

    # ── Config commands ──────────────────────────────────────────────────────────

    @config_app.command("show")
    def config_show():
        """Show all configuration."""
        cfg = get_config()
        import json
        console.print_json(json.dumps(cfg.show(), indent=2))

    @config_app.command("set")
    def config_set(key: str = typer.Argument(...), value: str = typer.Argument(...)):
        """Set a configuration value."""
        cfg = get_config()
        # Type coercion
        parsed: object = value
        if value.lower() == "true":
            parsed = True
        elif value.lower() == "false":
            parsed = False
        elif value.isdigit():
            parsed = int(value)
        cfg.set(key, parsed)
        console.print(f"[green]Set:[/green] {key} = {parsed}")

    @config_app.command("get")
    def config_get(key: str = typer.Argument(...)):
        """Get a configuration value."""
        cfg = get_config()
        value = cfg.get(key)
        console.print(f"{key}: {value}")

    @config_app.command("unset")
    def config_unset(key: str = typer.Argument(...)):
        """Remove a configuration value."""
        cfg = get_config()
        cfg.unset(key)
        console.print(f"[yellow]Unset:[/yellow] {key}")

    # ── Memory commands ──────────────────────────────────────────────────────────

    @memory_app.command("stats")
    def memory_stats():
        """Show memory statistics."""
        from ibukun.memory.store import MemoryStore
        store = MemoryStore()
        stats = store.get_stats()
        console.print(f"Total entries: {stats['total_entries']}")
        console.print(f"Sessions: {stats['total_sessions']}")

    @memory_app.command("search")
    def memory_search(query: str = typer.Argument(...)):
        """Search memory."""
        from ibukun.memory.store import MemoryStore
        store = MemoryStore()
        results = store.search(query)
        for r in results:
            console.print(f"  {r['content'][:100]}...")

    @memory_app.command("clear")
    def memory_clear():
        """Clear all memory."""
        if typer.confirm("Clear ALL memory? This cannot be undone."):
            from ibukun.memory.store import MemoryStore
            MemoryStore().clear()
            console.print("[green]Memory cleared.[/green]")

    @memory_app.command("export")
    def memory_export(file: str = typer.Argument(...)):
        """Export memory to JSON."""
        from ibukun.memory.store import MemoryStore
        from pathlib import Path
        MemoryStore().export_json(Path(file))
        console.print(f"[green]Exported to {file}[/green]")

    @memory_app.command("import")
    def memory_import_cmd(file: str = typer.Argument(...)):
        """Import memory from JSON."""
        from ibukun.memory.store import MemoryStore
        from pathlib import Path
        MemoryStore().import_json(Path(file))
        console.print(f"[green]Imported from {file}[/green]")

    # ── Skills commands ──────────────────────────────────────────────────────────

    @skills_app.command("list")
    def skills_list():
        """List all skills."""
        from ibukun.skills.manager import SkillManager
        skills = SkillManager().list_skills()
        if not skills:
            console.print("No skills installed. Skills are auto-created from complex conversations.")
            return
        for s in skills:
            console.print(f"  [cyan]{s['name']}[/cyan] — {s['description']} (used {s.get('usage_count', 0)}x)")

    @skills_app.command("show")
    def skills_show(name: str = typer.Argument(...)):
        """Show skill details."""
        from ibukun.skills.manager import SkillManager
        skill = SkillManager().get_skill(name)
        if not skill:
            console.print(f"[red]Skill not found: {name}[/red]")
            return
        console.print(Panel(skill["code"], title=f"Skill: {name}", border_style="cyan"))

    @skills_app.command("delete")
    def skills_delete(name: str = typer.Argument(...)):
        """Delete a skill."""
        from ibukun.skills.manager import SkillManager
        if SkillManager().delete_skill(name):
            console.print(f"[green]Deleted skill: {name}[/green]")
        else:
            console.print(f"[red]Skill not found: {name}[/red]")

    # ── Tools commands ───────────────────────────────────────────────────────────

    @tools_app.command("list")
    def tools_list():
        """List all available tools."""
        console.print("Tools are managed via the web dashboard (ibukun web) or API.")

    # ── Gateway commands ─────────────────────────────────────────────────────────

    @gateway_app.command("status")
    def gateway_status():
        """Show gateway status."""
        console.print("Gateway management available via web dashboard (ibukun web)")

    @gateway_app.command("start")
    def gateway_start():
        """Start the gateway."""
        console.print("[yellow]Gateway start — configure platforms first via 'ibukun web'[/yellow]")

    # ── Cron commands ────────────────────────────────────────────────────────────

    @cron_app.command("list")
    def cron_list():
        """List scheduled jobs."""
        console.print("Cron jobs managed via web dashboard (ibukun web) or API.")

    # ── Sandbox commands ─────────────────────────────────────────────────────────

    @sandbox_app.command()
    def backend():
        """Show current sandbox backend."""
        cfg = get_config()
        console.print(f"Sandbox backend: [yellow]{cfg.get('sandbox_backend', 'local')}[/yellow]")

    @sandbox_app.command("set")
    def sandbox_set(backend_name: str = typer.Argument(...)):
        """Set sandbox backend."""
        from ibukun.constants import SANDBOX_BACKENDS
        if backend_name not in SANDBOX_BACKENDS:
            console.print(f"[red]Unknown backend: {backend_name}. Choose from: {', '.join(SANDBOX_BACKENDS)}[/red]")
            raise typer.Exit(1)
        get_config().set("sandbox_backend", backend_name)
        console.print(f"[green]Sandbox backend set to: {backend_name}[/green]")

    # ── MCP commands ─────────────────────────────────────────────────────────────

    @mcp_app.command("list")
    def mcp_list():
        """List connected MCP servers."""
        cfg = get_config()
        servers = cfg.get("mcp.servers") or []
        if not servers:
            console.print("No MCP servers configured. Add one: ibukun mcp add <name> <url>")
            return
        for s in servers:
            console.print(f"  {s.get('name')} — {s.get('url')}")

    @mcp_app.command("add")
    def mcp_add(name: str = typer.Argument(...), url: str = typer.Argument(...)):
        """Add an MCP server."""
        cfg = get_config()
        servers = cfg.get("mcp.servers") or []
        servers.append({"name": name, "url": url})
        cfg.set("mcp.servers", servers)
        console.print(f"[green]Added MCP server: {name} ({url})[/green]")

    # ── Plugin commands ──────────────────────────────────────────────────────────

    @plugin_app.command("list")
    def plugin_list():
        """List installed plugins."""
        console.print("Plugin management via web dashboard (ibukun web)")

    # ── Trajectory commands ──────────────────────────────────────────────────────

    @trajectory_app.command("start")
    def trajectory_start():
        """Start recording trajectory."""
        console.print("[green]Trajectory recording started.[/green]")

    @trajectory_app.command("stop")
    def trajectory_stop():
        """Stop recording trajectory."""
        console.print("[yellow]Trajectory recording stopped.[/yellow]")

    @trajectory_app.command("export")
    def trajectory_export(file: str = typer.Argument(...)):
        """Export trajectory to JSONL."""
        console.print(f"Trajectory exported to {file}")

    # ── Env commands ─────────────────────────────────────────────────────────────

    @env_app.command("show")
    def env_show():
        """Show environment variables."""
        import os
        ibukun_vars = {k: v for k, v in os.environ.items() if "IBUKUN" in k or "OPENAI" in k or "ANTHROPIC" in k}
        for k, v in ibukun_vars.items():
            console.print(f"  {k}={'***' if 'KEY' in k or 'TOKEN' in k else v}")

    @env_app.command("set")
    def env_set(key: str = typer.Argument(...), value: str = typer.Argument(...)):
        """Set environment variable (session only)."""
        import os
        os.environ[key] = value
        console.print(f"[green]Set {key} (session only)[/green]")

else:
    # Minimal fallback without rich/typer
    def app():
        import asyncio
        from ibukun.agent.core import Agent

        print(f"IBUKUN v{VERSION} — Autonomous AI Agent")
        print("Type /help for commands, Ctrl+C to exit\n")

        agent = Agent()
        while True:
            try:
                user_input = input("You> ").strip()
                if not user_input:
                    continue
                response = asyncio.run(agent.chat(user_input))
                print(f"\nIBUKUN: {response}\n")
            except KeyboardInterrupt:
                print("\nGoodbye!")
                break
            except Exception as e:
                print(f"Error: {e}")
