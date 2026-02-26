import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTour } from "./TourProvider";
import {
  Lightbulb,
  Crosshair,
  LayoutGrid,
  Database,
  Filter,
  Pencil,
  Rocket,
  BarChart3,
  RefreshCw,
  ArrowRight,
} from "lucide-react";

const FLOW_STEPS = [
  { icon: Lightbulb, label: "Product", color: "#3b82f6" },
  { icon: Crosshair, label: "Market", color: "#8b5cf6" },
  { icon: LayoutGrid, label: "PMF", color: "#ec4899" },
  { icon: Database, label: "Database", color: "#f59e0b" },
  { icon: Filter, label: "Segment", color: "#10b981" },
  { icon: Pencil, label: "Content", color: "#06b6d4" },
  { icon: Rocket, label: "Campaign", color: "#f97316" },
  { icon: BarChart3, label: "Analytics", color: "#6366f1" },
  { icon: RefreshCw, label: "Refine", color: "#ef4444" },
];

interface WelcomeDialogProps {
  open: boolean;
  onClose: (startTour: boolean) => void;
}

export default function WelcomeDialog({ open, onClose }: WelcomeDialogProps) {
  const { startTour } = useTour();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => setVisible(true), 100);
      return () => clearTimeout(t);
    }
    setVisible(false);
  }, [open]);

  if (!open) return null;

  const handleStartTour = () => {
    onClose(true);
    setTimeout(() => startTour(), 300);
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
      data-testid="welcome-dialog"
    >
      <Card className="w-full max-w-lg mx-4 shadow-2xl border-border">
        <CardContent className="p-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold" data-testid="text-welcome-title">
              Welcome to Powerweave
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your AI-powered marketing execution platform. Follow the playbook approach
              to go from product definition through market analysis, execution, and
              continuous refinement.
            </p>
          </div>

          <div className="flex items-center justify-center gap-1 flex-wrap py-4">
            {FLOW_STEPS.map((step, i) => (
              <div key={step.label} className="flex items-center gap-1">
                <div
                  className="flex flex-col items-center gap-1"
                  title={step.label}
                >
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: step.color + "20", color: step.color }}
                  >
                    <step.icon className="h-4 w-4" />
                  </div>
                  <span className="text-[9px] text-muted-foreground font-medium">
                    {step.label}
                  </span>
                </div>
                {i < FLOW_STEPS.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-muted-foreground/40 mb-4" />
                )}
              </div>
            ))}
          </div>

          <div className="bg-muted/50 rounded-lg p-4 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">How it works:</p>
            <p>1. Define your product and market for each brand</p>
            <p>2. Build your PMF matrix to identify the best opportunities</p>
            <p>3. Execute campaigns using segmented databases and targeted content</p>
            <p>4. Analyze results and refine continuously</p>
          </div>

          <div className="flex gap-3 justify-center pt-2">
            <Button
              variant="outline"
              onClick={() => onClose(false)}
              data-testid="button-skip-tour"
            >
              I'll explore on my own
            </Button>
            <Button
              onClick={handleStartTour}
              data-testid="button-start-tour"
            >
              Take the Tour
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>,
    document.body
  );
}
