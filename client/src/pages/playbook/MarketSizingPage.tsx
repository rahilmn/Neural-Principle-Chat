import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useBrand } from "@/lib/brand-context";

function getStorageKey(brandId: string) {
  return `pw_sizing_${brandId}`;
}

interface SizingTier {
  companyCount: string;
  revenueEstimate: string;
}

interface SizingData {
  tam: SizingTier;
  sam: SizingTier;
  osam: SizingTier;
  assumptions: string;
}

const emptyTier = (): SizingTier => ({ companyCount: "", revenueEstimate: "" });

const emptyData = (): SizingData => ({
  tam: emptyTier(),
  sam: emptyTier(),
  osam: emptyTier(),
  assumptions: "",
});

function parseNum(val: string): number {
  const n = parseFloat(val);
  return isNaN(n) ? 0 : n;
}

export default function MarketSizingPage() {
  const { activeBrand } = useBrand();
  const [data, setData] = useState<SizingData>(emptyData);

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

  const updateTier = (tier: "tam" | "sam" | "osam", field: keyof SizingTier, value: string) => {
    setData((prev) => ({
      ...prev,
      [tier]: { ...prev[tier], [field]: value },
    }));
  };

  const handleSave = () => {
    localStorage.setItem(getStorageKey(activeBrand.id), JSON.stringify(data));
  };

  const tamRev = parseNum(data.tam.revenueEstimate);
  const samRev = parseNum(data.sam.revenueEstimate);
  const osamRev = parseNum(data.osam.revenueEstimate);
  const maxRev = Math.max(tamRev, samRev, osamRev, 1);

  const tiers: { key: "tam" | "sam" | "osam"; label: string; fullLabel: string; color: string }[] = [
    { key: "tam", label: "TAM", fullLabel: "Total Addressable Market", color: "bg-blue-500" },
    { key: "sam", label: "SAM", fullLabel: "Serviceable Available Market", color: "bg-violet-500" },
    { key: "osam", label: "OSAM", fullLabel: "Operationally Serviceable Addressable Market", color: "bg-emerald-500" },
  ];

  return (
    <div className="h-full overflow-auto p-4 space-y-4">
      <div data-testid="header-market-sizing">
        <h1 className="text-2xl font-bold font-heading" data-testid="text-brand-name">
          {activeBrand.name} &mdash; Market Sizing
        </h1>
        <p className="text-muted-foreground mt-1">
          Calculate TAM, SAM, and OSAM to quantify the market opportunity and guide resource allocation
        </p>
      </div>

      {tiers.map(({ key, label, fullLabel, color }) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle className="text-xl">{label}</CardTitle>
            <CardDescription>{fullLabel}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${key}-company-count`}>Company Count</Label>
              <Input
                id={`${key}-company-count`}
                data-testid={`input-${key}-company-count`}
                type="number"
                value={data[key].companyCount}
                onChange={(e) => updateTier(key, "companyCount", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${key}-revenue`}>Revenue Estimate ($)</Label>
              <Input
                id={`${key}-revenue`}
                data-testid={`input-${key}-revenue`}
                type="number"
                value={data[key].revenueEstimate}
                onChange={(e) => updateTier(key, "revenueEstimate", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Assumptions</CardTitle>
          <CardDescription>
            Document the assumptions underlying your market sizing estimates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-assumptions"
            value={data.assumptions}
            onChange={(e) => setData((prev) => ({ ...prev, assumptions: e.target.value }))}
            rows={5}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Market Funnel</CardTitle>
          <CardDescription>
            Visual representation of TAM &gt; SAM &gt; OSAM
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "TAM", value: tamRev, color: "bg-blue-500" },
            { label: "SAM", value: samRev, color: "bg-violet-500" },
            { label: "OSAM", value: osamRev, color: "bg-emerald-500" },
          ].map(({ label, value, color }) => (
            <div key={label} className="space-y-1" data-testid={`funnel-bar-${label.toLowerCase()}`}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-medium">{label}</span>
                <span className="text-muted-foreground">
                  ${value.toLocaleString()}
                </span>
              </div>
              <div className="h-6 w-full rounded-md bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-md ${color} transition-all`}
                  style={{ width: `${Math.max((value / maxRev) * 100, 0)}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button data-testid="button-save-sizing" onClick={handleSave}>
          Save Market Sizing
        </Button>
      </div>
    </div>
  );
}
