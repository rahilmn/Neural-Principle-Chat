import { useBrand } from "@/lib/brand-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, ArrowRight, Activity, Target, MessageSquare, Users, BookOpen, DollarSign, BarChart3, Radio, Send } from "lucide-react";

const flowSteps = [
  { label: "Analytics", icon: BarChart3 },
  { label: "Targeting Rules", icon: Target },
  { label: "Messaging", icon: MessageSquare },
  { label: "Persona Definitions", icon: Users },
  { label: "Product Narratives", icon: BookOpen },
  { label: "Pricing Models", icon: DollarSign },
];

const iterations = [
  { date: "2025-01-15", changed: "Email subject lines", signal: "Open rate dropped 12%", impact: "+8% open rate recovery" },
  { date: "2025-01-10", changed: "ICP targeting criteria", signal: "Low conversion in SMB segment", impact: "+15% qualified leads" },
  { date: "2025-01-05", changed: "Landing page messaging", signal: "High bounce rate (72%)", impact: "-18% bounce rate" },
  { date: "2024-12-28", changed: "Persona pain points", signal: "Customer interview feedback", impact: "Better content alignment" },
  { date: "2024-12-20", changed: "Pricing tier structure", signal: "Enterprise deal velocity slow", impact: "+22% deal close rate" },
];

const signalSources = [
  "Engagement metrics",
  "Conversion rates",
  "Bounce rates",
  "Open rates",
  "Reply rates",
];

const feedbackDestinations = [
  { label: "Product", description: "Feature priorities & roadmap" },
  { label: "Market", description: "Segment & ICP adjustments" },
  { label: "PMF", description: "Fit scoring refinements" },
  { label: "Content", description: "Messaging & narrative updates" },
  { label: "Campaigns", description: "Channel & tactic optimization" },
];

export default function RefinementPage() {
  const { activeBrand } = useBrand();

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <Card data-testid="refinement-header">
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <RefreshCw className="text-muted-foreground" />
            <CardTitle className="text-xl" data-testid="text-refinement-title">
              Refinement Loop — Continuous Improvement
            </CardTitle>
            <Badge variant="outline" data-testid="badge-brand">{activeBrand.name}</Badge>
          </div>
          <CardDescription data-testid="text-refinement-description">
            Use performance signals to continuously improve GTM precision
          </CardDescription>
        </CardHeader>
      </Card>

      <Card data-testid="refinement-flow-diagram">
        <CardHeader>
          <CardTitle className="text-lg">Feedback Loop</CardTitle>
          <CardDescription>Continuous cycle of measurement and optimization</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {flowSteps.map((step, i) => (
              <div key={step.label} className="flex items-center gap-2">
                <Card className="p-3 flex flex-col items-center gap-1 min-w-[120px]" data-testid={`card-flow-step-${i}`}>
                  <step.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs font-medium text-center">{step.label}</span>
                </Card>
                {i < flowSteps.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
              </div>
            ))}
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
            <Badge variant="secondary" className="no-default-hover-elevate">
              <RefreshCw className="h-3 w-3 mr-1" /> Loop
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="refinement-recent-iterations">
        <CardHeader>
          <CardTitle className="text-lg">Recent Iterations</CardTitle>
          <CardDescription>History of refinements driven by signal data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">What Changed</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Why (Signal)</th>
                  <th className="text-left py-2 font-medium text-muted-foreground">Impact</th>
                </tr>
              </thead>
              <tbody>
                {iterations.map((row, i) => (
                  <tr key={i} className="border-b last:border-0" data-testid={`row-iteration-${i}`}>
                    <td className="py-2 pr-4 text-muted-foreground">{row.date}</td>
                    <td className="py-2 pr-4 font-medium">{row.changed}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{row.signal}</td>
                    <td className="py-2">
                      <Badge variant="outline">{row.impact}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card data-testid="refinement-signal-sources">
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <Radio className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg">Signal Sources</CardTitle>
            </div>
            <CardDescription>Performance data that triggers refinements</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {signalSources.map((source, i) => (
                <li key={i} className="flex items-center gap-2" data-testid={`item-signal-${i}`}>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{source}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card data-testid="refinement-feedback-destinations">
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <Send className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg">Feedback Destinations</CardTitle>
            </div>
            <CardDescription>Where signals feed back into the playbook</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {feedbackDestinations.map((dest, i) => (
                <li key={i} className="flex items-center gap-3" data-testid={`item-destination-${i}`}>
                  <Badge variant="secondary" className="no-default-hover-elevate">{dest.label}</Badge>
                  <span className="text-sm text-muted-foreground">{dest.description}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" data-testid="button-run-refinement">
          <RefreshCw className="mr-2 h-4 w-4" />
          Run Refinement Cycle
        </Button>
      </div>
    </div>
  );
}
