import { Link, useLocation } from "wouter";
import { Brain, Network, Settings2, Sparkles, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

function NavItem({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string }) {
  const [loc] = useLocation();
  const active = loc === href;
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-all",
        active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
      )}
      data-testid={`nav-${label.toLowerCase()}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}

export default function AppTopBar() {
  return (
    <div className="sticky top-0 z-30 border-b border-border/50 bg-background/60 backdrop-blur-lg h-10">
      <div className="h-full max-w-7xl mx-auto px-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-primary/25 via-accent/20 to-white/5 ring-1 ring-white/10 grid place-items-center">
            <Network className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className="text-[10px] text-muted-foreground leading-none">NeuralPrinciples</div>
            <div className="text-xs leading-none text-grad">OWL Workbench</div>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <NavItem href="/" icon={Brain} label="Workbench" />
          <NavItem href="/graph" icon={Sparkles} label="Graph" />
          <NavItem href="/ontology" icon={Shield} label="Ontology" />
          <NavItem href="/settings" icon={Settings2} label="Settings" />
        </div>
      </div>
    </div>
  );
}
