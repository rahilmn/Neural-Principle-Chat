import { cn } from "@/lib/utils";
import type { OwlType } from "@shared/schema";

const typeToClass: Record<string, string> = {
  ProductMarketFit: "bg-violet-400/15 text-violet-200 ring-1 ring-violet-400/25",
  PMFEvidence: "bg-violet-400/10 text-violet-300 ring-1 ring-violet-400/20",
  PMFScore: "bg-purple-400/10 text-purple-200 ring-1 ring-purple-400/20",
  Product: "bg-indigo-400/10 text-indigo-200 ring-1 ring-indigo-400/20",
  ProductVersion: "bg-indigo-400/10 text-indigo-300 ring-1 ring-indigo-400/20",
  Feature: "bg-blue-400/10 text-blue-200 ring-1 ring-blue-400/20",
  UserStory: "bg-blue-400/10 text-blue-300 ring-1 ring-blue-400/20",
  PainPoint: "bg-red-400/10 text-red-200 ring-1 ring-red-400/20",
  Benefit: "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/20",
  Experiment: "bg-teal-400/10 text-teal-200 ring-1 ring-teal-400/20",
  UsabilityTest: "bg-teal-400/10 text-teal-300 ring-1 ring-teal-400/20",
  Prototype: "bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-400/20",
  Actor: "bg-orange-400/10 text-orange-200 ring-1 ring-orange-400/20",
  Person: "bg-orange-400/10 text-orange-300 ring-1 ring-orange-400/20",
  Organization: "bg-amber-400/10 text-amber-200 ring-1 ring-amber-400/20",
  Role: "bg-yellow-400/10 text-yellow-200 ring-1 ring-yellow-400/20",
  Process: "bg-yellow-400/10 text-yellow-300 ring-1 ring-yellow-400/20",
  Activity: "bg-amber-400/10 text-amber-300 ring-1 ring-amber-400/20",
  Artifact: "bg-indigo-400/10 text-indigo-200 ring-1 ring-indigo-500/20",
  Metric: "bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20",
  State: "bg-lime-400/10 text-lime-200 ring-1 ring-lime-400/20",
  Event: "bg-rose-400/10 text-rose-200 ring-1 ring-rose-400/20",
  Lead: "bg-sky-400/10 text-sky-200 ring-1 ring-sky-400/20",
  Contact: "bg-sky-400/10 text-sky-300 ring-1 ring-sky-400/20",
  Account: "bg-sky-400/10 text-sky-200 ring-1 ring-sky-500/20",
  Opportunity: "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-500/20",
  SalesRep: "bg-fuchsia-400/10 text-fuchsia-200 ring-1 ring-fuchsia-400/20",
  Interaction: "bg-purple-400/10 text-purple-300 ring-1 ring-purple-400/20",
  GTMStrategy: "bg-pink-400/10 text-pink-200 ring-1 ring-pink-400/20",
  SalesPlay: "bg-pink-400/10 text-pink-300 ring-1 ring-pink-400/20",
  ChannelPartner: "bg-rose-400/10 text-rose-300 ring-1 ring-rose-400/20",
  Budget: "bg-rose-400/10 text-rose-200 ring-1 ring-rose-400/20",
  Channel: "bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20",
  Campaign: "bg-green-400/10 text-green-200 ring-1 ring-green-400/20",
  Touchpoint: "bg-green-400/10 text-green-300 ring-1 ring-green-400/20",
  CreativeAsset: "bg-purple-400/10 text-purple-200 ring-1 ring-purple-400/20",
  AttributionModel: "bg-fuchsia-400/10 text-fuchsia-300 ring-1 ring-fuchsia-400/20",
  Geography: "bg-orange-400/10 text-orange-300 ring-1 ring-orange-400/20",
  Industry: "bg-orange-400/10 text-orange-200 ring-1 ring-orange-500/20",
  CompanyProfile: "bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-500/20",
  PersonProfile: "bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20",
  Survey: "bg-purple-400/10 text-purple-200 ring-1 ring-purple-500/20",
  Dataset: "bg-violet-400/10 text-violet-200 ring-1 ring-violet-500/20",
  DataSource: "bg-violet-400/10 text-violet-300 ring-1 ring-violet-400/20",
};

export function OwlTypePill({
  type,
  className,
  "data-testid": dataTestId,
}: {
  type: OwlType | string;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        typeToClass[type] ?? "bg-secondary text-muted-foreground ring-1 ring-border",
        className,
      )}
      data-testid={dataTestId}
    >
      {type}
    </span>
  );
}
