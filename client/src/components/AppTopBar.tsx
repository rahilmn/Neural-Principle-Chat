import { Link, useLocation } from "wouter";
import {
  Brain,
  Network,
  Settings2,
  Sparkles,
  Shield,
  Github,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function NavItem({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
}) {
  const [loc] = useLocation();
  const active = loc === href;

  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200",
        active
          ? "bg-primary/12 text-primary ring-1 ring-primary/20 shadow-[0_10px_30px_-18px] shadow-primary/35"
          : "text-muted-foreground hover:text-foreground hover:bg-white/5",
      )}
      data-testid={`nav-${label.toLowerCase()}`}
    >
      <Icon
        className={cn(
          "h-4 w-4 transition-transform duration-200",
          !active && "group-hover:-rotate-6",
        )}
      />
      <span>{label}</span>
    </Link>
  );
}

export default function AppTopBar() {
  return (
    <div className="sticky top-0 z-30 border-b border-border/70 bg-background/40 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-9 w-9 rounded-2xl bg-gradient-to-br from-primary/25 via-accent/20 to-white/5 ring-1 ring-white/10 shadow-lg shadow-black/30 grid place-items-center">
              <Network className="h-5 w-5 text-primary" />
              <span className="pulse-dot absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_0_4px] shadow-primary/15" />
            </div>
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground leading-none">
                NeuralPrinciples
              </div>
              <div className="text-base sm:text-lg leading-none">
                <span className="text-grad">OWL Chatworkbench</span>
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <NavItem href="/" icon={Brain} label="Workbench" />
            <NavItem href="/graph" icon={Sparkles} label="Graph" />
            <NavItem href="/ontology" icon={Shield} label="Ontology" />
            <NavItem href="/settings" icon={Settings2} label="Settings" />
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://github.com/"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex"
            >
              <Button
                variant="secondary"
                className="rounded-xl"
                data-testid="btn-github"
              >
                <Github className="h-4 w-4" />
                <span className="hidden lg:inline">Docs</span>
              </Button>
            </a>

            <Link href="/" className="md:hidden">
              <Button
                variant="secondary"
                className="rounded-xl"
                data-testid="btn-home"
              >
                <Brain className="h-4 w-4" />
                Home
              </Button>
            </Link>
          </div>
        </div>

        <div className="md:hidden pb-3 -mt-1 flex items-center gap-1.5 overflow-x-auto subtle-scroll">
          <NavItem href="/" icon={Brain} label="Workbench" />
          <NavItem href="/graph" icon={Sparkles} label="Graph" />
          <NavItem href="/ontology" icon={Shield} label="Ontology" />
          <NavItem href="/settings" icon={Settings2} label="Settings" />
        </div>
      </div>
    </div>
  );
}
