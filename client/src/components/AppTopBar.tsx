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
        "relative inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium transition-colors duration-100 ease-out",
        active
          ? "text-foreground before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-4 before:w-0.5 before:bg-primary before:rounded-full"
          : "text-muted-foreground hover:text-foreground"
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
    <div className="sticky top-0 z-30 border-b border-border bg-background h-10 w-full">
      <div className="h-full w-full px-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="h-6 w-6 rounded-md bg-primary grid place-items-center">
            <Network className="h-3.5 w-3.5 text-primary-foreground" />
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className="text-xs leading-none font-semibold text-foreground font-[var(--font-serif)]">Juice</div>
            <div className="text-[10px] text-muted-foreground leading-none mt-0.5">Intelligent GTM</div>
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
