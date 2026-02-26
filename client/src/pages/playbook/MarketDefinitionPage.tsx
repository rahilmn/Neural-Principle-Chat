import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useBrand } from "@/lib/brand-context";

function getStorageKey(brandId: string) {
  return `pw_market_${brandId}`;
}

const PERSONA_TYPES = [
  "Economic Buyer",
  "Champion",
  "End User",
  "Procurement/Risk/IT",
];

interface PersonaData {
  title: string;
  intentTriggers: string;
  objections: string;
}

interface MarketData {
  industry: string;
  companySize: string;
  geography: string;
  operationalSignals: string;
  valueProposition: string;
  personas: PersonaData[];
  competitorLandscape: string;
}

const emptyData = (): MarketData => ({
  industry: "",
  companySize: "",
  geography: "",
  operationalSignals: "",
  valueProposition: "",
  personas: PERSONA_TYPES.map((title) => ({
    title,
    intentTriggers: "",
    objections: "",
  })),
  competitorLandscape: "",
});

export default function MarketDefinitionPage() {
  const { activeBrand } = useBrand();
  const [data, setData] = useState<MarketData>(emptyData);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(activeBrand.id));
      if (stored) {
        setData(JSON.parse(stored));
      } else {
        setData(emptyData());
      }
    } catch {
      setData(emptyData());
    }
  }, [activeBrand.id]);

  const updatePersona = (index: number, field: keyof PersonaData, value: string) => {
    setData((prev) => {
      const updated = [...prev.personas];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, personas: updated };
    });
  };

  const handleSave = () => {
    localStorage.setItem(getStorageKey(activeBrand.id), JSON.stringify(data));
  };

  return (
    <div className="h-full overflow-auto p-4 space-y-4">
      <div data-testid="header-market-definition">
        <h1 className="text-2xl font-bold font-heading" data-testid="text-brand-name">
          {activeBrand.name} &mdash; Market Definition
        </h1>
        <p className="text-muted-foreground mt-1">
          Define the ideal customer profile, persona mapping, and competitor landscape
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Ideal Customer Profile (ICP)</CardTitle>
          <CardDescription>
            Specify the characteristics of your ideal customer for {activeBrand.name}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="icp-industry">Industry</Label>
            <Input
              id="icp-industry"
              data-testid="input-icp-industry"
              value={data.industry}
              onChange={(e) => setData((prev) => ({ ...prev, industry: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="icp-company-size">Company Size</Label>
            <Input
              id="icp-company-size"
              data-testid="input-icp-company-size"
              value={data.companySize}
              onChange={(e) => setData((prev) => ({ ...prev, companySize: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="icp-geography">Geography</Label>
            <Input
              id="icp-geography"
              data-testid="input-icp-geography"
              value={data.geography}
              onChange={(e) => setData((prev) => ({ ...prev, geography: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="icp-signals">Operational Signals</Label>
            <Textarea
              id="icp-signals"
              data-testid="textarea-icp-signals"
              value={data.operationalSignals}
              onChange={(e) => setData((prev) => ({ ...prev, operationalSignals: e.target.value }))}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Value Proposition</CardTitle>
          <CardDescription>
            Define the value proposition for each ICP segment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-value-proposition"
            value={data.valueProposition}
            onChange={(e) => setData((prev) => ({ ...prev, valueProposition: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Persona Definitions</CardTitle>
          <CardDescription>
            Define intent triggers and objections for each buyer persona
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {data.personas.map((persona, i) => (
            <Card key={i}>
              <CardHeader>
                <CardTitle className="text-lg" data-testid={`text-persona-title-${i}`}>
                  {persona.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`persona-triggers-${i}`}>Intent Triggers</Label>
                  <Textarea
                    id={`persona-triggers-${i}`}
                    data-testid={`textarea-persona-triggers-${i}`}
                    value={persona.intentTriggers}
                    onChange={(e) => updatePersona(i, "intentTriggers", e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`persona-objections-${i}`}>Objections</Label>
                  <Textarea
                    id={`persona-objections-${i}`}
                    data-testid={`textarea-persona-objections-${i}`}
                    value={persona.objections}
                    onChange={(e) => updatePersona(i, "objections", e.target.value)}
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Competitor Pricing Landscape</CardTitle>
          <CardDescription>
            Analyze competitor pricing, positioning, and differentiation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-competitor-landscape"
            value={data.competitorLandscape}
            onChange={(e) => setData((prev) => ({ ...prev, competitorLandscape: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button data-testid="button-save-market" onClick={handleSave}>
          Save Market Definition
        </Button>
      </div>
    </div>
  );
}
