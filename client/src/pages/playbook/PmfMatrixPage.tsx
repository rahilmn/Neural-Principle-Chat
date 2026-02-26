import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useBrand } from "@/lib/brand-context";

function getStorageKey(brandId: string) {
  return `pw_pmf_${brandId}`;
}

const ROW_LABELS = [
  "Core Platform",
  "Analytics Module",
  "Integration Layer",
  "Automation Engine",
];

const VALUE_CLAIMS = [
  "Reduces cost",
  "Saves time",
  "Improves accuracy",
  "Scales operations",
];

const COLUMN_SEGMENTS = [
  "Enterprise ICP",
  "Mid-Market ICP",
  "SMB ICP",
];

const PERSONAS = [
  "Economic Buyer",
  "Champion",
  "End User",
];

type Priority = "High" | "Medium" | "Low" | "";

interface PmfData {
  matrix: Record<string, Priority>;
  variantNotes: string;
}

const emptyData = (): PmfData => ({
  matrix: {},
  variantNotes: "",
});

function cellKey(row: number, col: number) {
  return `${row}-${col}`;
}

const PRIORITY_OPTIONS: Priority[] = ["", "High", "Medium", "Low"];

export default function PmfMatrixPage() {
  const { activeBrand } = useBrand();
  const [data, setData] = useState<PmfData>(emptyData);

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

  const setCellPriority = (row: number, col: number, value: Priority) => {
    setData((prev) => ({
      ...prev,
      matrix: { ...prev.matrix, [cellKey(row, col)]: value },
    }));
  };

  const handleSave = () => {
    localStorage.setItem(getStorageKey(activeBrand.id), JSON.stringify(data));
  };

  const columns = COLUMN_SEGMENTS.flatMap((seg) =>
    PERSONAS.map((p) => `${seg} / ${p}`)
  );

  const rows = ROW_LABELS.flatMap((mod) =>
    VALUE_CLAIMS.map((vc) => `${mod} / ${vc}`)
  );

  return (
    <div className="h-full overflow-auto p-4 space-y-4">
      <div data-testid="header-pmf-matrix">
        <h1 className="text-2xl font-bold font-heading" data-testid="text-brand-name">
          {activeBrand.name} &mdash; PMF Matrix
        </h1>
        <p className="text-muted-foreground mt-1">
          Map product modules and value claims against ICP segments and personas to identify product-market fit priorities
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">PMF Master Matrix</CardTitle>
          <CardDescription>
            Brand &rarr; Product &rarr; Module &rarr; Value Claim (rows) mapped to ICP Segment &rarr; Persona (columns). Set priority for each intersection.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-pmf-matrix">
            <thead>
              <tr>
                <th className="border border-border p-2 text-left bg-muted text-muted-foreground sticky left-0 z-10 min-w-[200px]">
                  Module / Value Claim
                </th>
                {columns.map((col, ci) => (
                  <th key={ci} className="border border-border p-2 text-center bg-muted text-muted-foreground min-w-[130px]">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((rowLabel, ri) => (
                <tr key={ri}>
                  <td className="border border-border p-2 font-medium sticky left-0 bg-background z-10">
                    {rowLabel}
                  </td>
                  {columns.map((_, ci) => (
                    <td key={ci} className="border border-border p-1 text-center">
                      <select
                        data-testid={`select-priority-${ri}-${ci}`}
                        className="w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
                        value={data.matrix[cellKey(ri, ci)] ?? ""}
                        onChange={(e) => setCellPriority(ri, ci, e.target.value as Priority)}
                      >
                        {PRIORITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt || "—"}
                          </option>
                        ))}
                      </select>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Variant Generation</CardTitle>
          <CardDescription>
            AI generates industry-specific variants of your value claims, messaging, and content tailored to each ICP segment and persona combination identified in the matrix above.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="variant-notes">Notes & Configuration</Label>
          <textarea
            id="variant-notes"
            data-testid="textarea-variant-notes"
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
            value={data.variantNotes}
            onChange={(e) => setData((prev) => ({ ...prev, variantNotes: e.target.value }))}
            rows={4}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button data-testid="button-save-pmf" onClick={handleSave}>
          Save PMF Matrix
        </Button>
      </div>
    </div>
  );
}
