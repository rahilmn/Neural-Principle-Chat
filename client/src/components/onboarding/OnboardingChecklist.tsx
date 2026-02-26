import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Crosshair,
  LayoutGrid,
  Building2,
  Filter,
  FileText,
  Megaphone,
  Palette,
  X,
} from "lucide-react";

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: typeof Lightbulb;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "brand",
    label: "Select your brand",
    description: "Choose Onesource, Snowkap, or Procure",
    href: "/",
    icon: Palette,
  },
  {
    id: "product",
    label: "Define your product",
    description: "Answer the 8 strategic questions",
    href: "/playbook/product",
    icon: Lightbulb,
  },
  {
    id: "market",
    label: "Define your market",
    description: "Set up ICP and persona definitions",
    href: "/playbook/market",
    icon: Crosshair,
  },
  {
    id: "pmf",
    label: "Build your PMF matrix",
    description: "Map product-market fit priorities",
    href: "/playbook/pmf",
    icon: LayoutGrid,
  },
  {
    id: "companies",
    label: "Import companies",
    description: "Add your first company records",
    href: "/crm/companies",
    icon: Building2,
  },
  {
    id: "segment",
    label: "Create a segment",
    description: "Group prospects by buying intent",
    href: "/crm/segments",
    icon: Filter,
  },
  {
    id: "content",
    label: "Create content",
    description: "Build email templates and sequences",
    href: "/crm/templates",
    icon: FileText,
  },
  {
    id: "campaign",
    label: "Launch a campaign",
    description: "Send your first targeted campaign",
    href: "/crm/campaigns",
    icon: Megaphone,
  },
];

const STORAGE_KEY = "pw_checklist_completed";
const DISMISSED_KEY = "pw_checklist_dismissed";

function getCompletedItems(): Set<string> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return new Set(JSON.parse(stored));
  } catch {}
  return new Set();
}

function saveCompletedItems(items: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...items]));
}

interface OnboardingChecklistProps {
  onUpdateProgress?: (progress: number) => void;
}

export default function OnboardingChecklist({ onUpdateProgress }: OnboardingChecklistProps) {
  const [, navigate] = useLocation();
  const [completed, setCompleted] = useState<Set<string>>(getCompletedItems);
  const [expanded, setExpanded] = useState(true);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_KEY) === "true";
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const completedCount = completed.size;
  const totalCount = CHECKLIST_ITEMS.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const toggleItem = (id: string) => {
    const next = new Set(completed);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setCompleted(next);
    saveCompletedItems(next);
    const newProgress = Math.round((next.size / totalCount) * 100);
    onUpdateProgress?.(newProgress);
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(DISMISSED_KEY, "true");
    onUpdateProgress?.(100);
  };

  const handleItemClick = (item: ChecklistItem) => {
    navigate(item.href);
  };

  if (!expanded) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          size="sm"
          className="gap-2"
          onClick={() => setExpanded(true)}
          data-testid="button-expand-checklist"
        >
          <Check className="h-3.5 w-3.5" />
          Initialization checklist ({completedCount}/{totalCount})
          <ChevronUp className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80" data-testid="onboarding-checklist">
      <Card className="border-border">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold" data-testid="text-checklist-title">Initialization checklist</h3>
            <span className="text-xs text-muted-foreground">
              {completedCount}/{totalCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setExpanded(false)}
              aria-label="Collapse checklist"
              data-testid="button-collapse-checklist"
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleDismiss}
              aria-label="Dismiss checklist"
              data-testid="button-dismiss-checklist"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div className="px-4 py-2">
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        <CardContent className="p-2 max-h-80 overflow-auto">
          <div className="space-y-0.5">
            {CHECKLIST_ITEMS.map((item) => {
              const isDone = completed.has(item.id);
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors group"
                  data-testid={`checklist-item-${item.id}`}
                >
                  <button
                    className={`mt-0.5 h-5 w-5 shrink-0 rounded border flex items-center justify-center transition-colors ${
                      isDone
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-muted-foreground/30 hover:border-primary"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleItem(item.id);
                    }}
                    data-testid={`checkbox-${item.id}`}
                  >
                    {isDone && <Check className="h-3 w-3" />}
                  </button>
                  <div
                    className="flex-1 min-w-0"
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="flex items-center gap-2">
                      <item.icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span
                        className={`text-sm font-medium ${isDone ? "line-through text-muted-foreground" : ""}`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 pl-5.5">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
