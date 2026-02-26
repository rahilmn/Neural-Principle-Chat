import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useBrand } from "@/lib/brand-context";

const STRATEGIC_QUESTIONS = [
  "What core problem are we solving?",
  "Who precisely are we solving it for?",
  "Why must this problem be solved now?",
  "What is the product in one clear definition?",
  "How does it solve the problem end to end?",
  "Why are we uniquely positioned to win?",
  "Why can competitors not solve this better?",
  "What outcomes does this create for the customer?",
];

function getStorageKey(brandId: string) {
  return `pw_product_${brandId}`;
}

interface ProductData {
  strategicQuestions: string[];
  narrative: string;
  featureValue: string;
  pricing: string;
}

const emptyData = (): ProductData => ({
  strategicQuestions: STRATEGIC_QUESTIONS.map(() => ""),
  narrative: "",
  featureValue: "",
  pricing: "",
});

export default function ProductDefinitionPage() {
  const { activeBrand } = useBrand();
  const [data, setData] = useState<ProductData>(emptyData);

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

  const updateQuestion = (index: number, value: string) => {
    setData((prev) => {
      const updated = [...prev.strategicQuestions];
      updated[index] = value;
      return { ...prev, strategicQuestions: updated };
    });
  };

  const handleSave = () => {
    localStorage.setItem(getStorageKey(activeBrand.id), JSON.stringify(data));
  };

  return (
    <div className="h-full overflow-auto p-4 space-y-4">
      <div data-testid="header-product-definition">
        <h1 className="text-2xl font-bold font-heading" data-testid="text-brand-name">
          {activeBrand.name} &mdash; Product Definition
        </h1>
        <p className="text-muted-foreground mt-1">
          Define a clear, shared product offering that both humans and AI agents can use
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">8 Strategic Questions</CardTitle>
          <CardDescription>
            Answer each question to articulate the product scope for {activeBrand.name}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {STRATEGIC_QUESTIONS.map((question, i) => (
            <div key={i} className="space-y-1.5">
              <Label htmlFor={`sq-${i}`}>{i + 1}. {question}</Label>
              <Textarea
                id={`sq-${i}`}
                data-testid={`textarea-strategic-question-${i}`}
                value={data.strategicQuestions[i] ?? ""}
                onChange={(e) => updateQuestion(i, e.target.value)}
                rows={3}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Product Narrative & Module Map</CardTitle>
          <CardDescription>
            Describe the overall product narrative and map out the key modules
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-narrative"
            value={data.narrative}
            onChange={(e) => setData((prev) => ({ ...prev, narrative: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Feature-to-Value Inventory</CardTitle>
          <CardDescription>
            Map features to the value they deliver to each customer segment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-feature-value"
            value={data.featureValue}
            onChange={(e) => setData((prev) => ({ ...prev, featureValue: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Pricing Models</CardTitle>
          <CardDescription>
            Define pricing tiers, packaging, and monetization strategies
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            data-testid="textarea-pricing"
            value={data.pricing}
            onChange={(e) => setData((prev) => ({ ...prev, pricing: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button data-testid="button-save-product" onClick={handleSave}>
          Save Product Definition
        </Button>
      </div>
    </div>
  );
}
