import { useBrand } from "@/lib/brand-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Bot, Clock } from "lucide-react";

const raciData = [
  {
    stage: "Product Definition",
    responsible: "Head of Product",
    accountable: "CEO",
    consulted: "Engineering, Sales",
    informed: "Marketing",
    aiRole: "Extracts features & benefits from product docs",
  },
  {
    stage: "Market Definition",
    responsible: "Marketing Manager",
    accountable: "CEO",
    consulted: "Sales, Head of Product",
    informed: "Corp Marketing",
    aiRole: "Analyzes market data & generates TAM/SAM/SOM",
  },
  {
    stage: "PMF Matrix",
    responsible: "Marketing Manager",
    accountable: "Head of Product",
    consulted: "Sales, CEO",
    informed: "Corp Marketing",
    aiRole: "Scores product-market fit across segments",
  },
  {
    stage: "Database Management",
    responsible: "Corp Marketing",
    accountable: "Marketing Manager",
    consulted: "Sales",
    informed: "CEO",
    aiRole: "Enriches contacts, deduplicates, scores leads",
  },
  {
    stage: "Segmentation",
    responsible: "Marketing Manager",
    accountable: "Corp Marketing",
    consulted: "Sales",
    informed: "Head of Product",
    aiRole: "Clusters accounts by firmographics & intent",
  },
  {
    stage: "Content & Messaging",
    responsible: "Corp Marketing",
    accountable: "Marketing Manager",
    consulted: "Head of Product, Sales",
    informed: "CEO",
    aiRole: "Generates copy variants, A/B test suggestions",
  },
  {
    stage: "Campaigns",
    responsible: "Corp Marketing",
    accountable: "Marketing Manager",
    consulted: "Sales",
    informed: "CEO",
    aiRole: "Builds sequences, schedules sends, optimizes timing",
  },
  {
    stage: "Analytics",
    responsible: "Marketing Manager",
    accountable: "CEO",
    consulted: "Corp Marketing, Sales",
    informed: "Head of Product",
    aiRole: "Dashboards, attribution, anomaly detection",
  },
  {
    stage: "Refinement",
    responsible: "Marketing Manager",
    accountable: "CEO",
    consulted: "Head of Product, Sales",
    informed: "Corp Marketing",
    aiRole: "Recommends optimizations from performance data",
  },
  {
    stage: "Ontology Development",
    responsible: "Head of Product",
    accountable: "CEO",
    consulted: "Marketing Manager",
    informed: "Engineering",
    aiRole: "Maintains knowledge graph, entity relationships",
  },
];

const timeInvestment = [
  { label: "Month 1", hours: 10, percent: 100 },
  { label: "Month 2", hours: 5, percent: 50 },
  { label: "Month 3", hours: 2, percent: 20 },
  { label: "BAU", hours: 1, percent: 10 },
];

export default function RaciPage() {
  const { activeBrand } = useBrand();

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <Card data-testid="raci-header">
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <Users className="text-muted-foreground" />
            <CardTitle className="text-xl" data-testid="text-raci-title">
              RACI Matrix & AI Workload
            </CardTitle>
            <Badge variant="outline" data-testid="badge-brand">{activeBrand.name}</Badge>
          </div>
          <CardDescription data-testid="text-raci-description">
            Human-vs-AI division of labor at every playbook stage
          </CardDescription>
        </CardHeader>
      </Card>

      <Card data-testid="raci-matrix">
        <CardHeader>
          <CardTitle className="text-lg">Responsibility Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-raci">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Stage</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Responsible</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Accountable</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Consulted</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Informed</th>
                  <th className="text-left py-2 font-medium text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Bot className="h-4 w-4" /> AI Agent Role
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {raciData.map((row, i) => (
                  <tr key={i} className="border-b last:border-0" data-testid={`row-raci-${i}`}>
                    <td className="py-2 pr-4 font-medium">{row.stage}</td>
                    <td className="py-2 pr-4">
                      <Badge variant="secondary" className="no-default-hover-elevate">{row.responsible}</Badge>
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant="outline" className="no-default-hover-elevate">{row.accountable}</Badge>
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">{row.consulted}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{row.informed}</td>
                    <td className="py-2 text-muted-foreground text-xs">{row.aiRole}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="raci-time-investment">
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Human Time Investment</CardTitle>
          </div>
          <CardDescription>Declining human effort as AI takes over</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {timeInvestment.map((item, i) => (
              <div key={i} className="flex items-center gap-4" data-testid={`bar-time-${i}`}>
                <span className="text-sm font-medium w-20 shrink-0">{item.label}</span>
                <div className="flex-1 h-8 rounded-md bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-md flex items-center justify-end px-2"
                    style={{ width: `${item.percent}%` }}
                  >
                    <span className="text-xs font-medium text-primary-foreground">{item.hours}hrs</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" data-testid="button-export-raci">
          Export RACI Matrix
        </Button>
      </div>
    </div>
  );
}
