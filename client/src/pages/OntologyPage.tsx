import { useMemo, useRef, useState } from "react";
import {
  FileUp, ShieldCheck, TriangleAlert, Loader2, RefreshCw, FileText,
  ChevronDown, ChevronRight, ArrowRight, BarChart3, Network, Target,
  Users, Megaphone, FlaskConical, Globe, Building2, Phone, Leaf,
  GitBranch, Clock, Layers, Download, AlertTriangle, Database, Scale,
  Timer, Activity, Link2, Search, Rocket, ArrowRightLeft, Milestone,
  History, Server,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import { useOntology, useUpsertOntology } from "@/hooks/use-ontology";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { ONTOLOGY_PREDICATES, PHASE0_CONSTRAINTS, CASCADING_INVALIDATION_CHAINS, SOURCE_SYSTEM_PRIORITY } from "@shared/schema";
import { PHASE1_CONSTRAINTS, PHASE2_CONSTRAINTS, SERIALIZATION_STATISTICS, CROSS_LAYER_RELATIONSHIP_MATRIX, FUNCTIONAL_PROPERTIES_SUMMARY, EXACT_CARDINALITY_CONSTRAINTS, LAYER_STATISTICS, LAYER_STATISTICS_TOTALS, AGENT_TRAVERSAL_PATHS, PHASE2_CONSTRAINT_SUMMARY, PHASE3_CONSTRAINTS, PHASE3_CONSTRAINT_SUMMARY, PHASE3_ENUMERATION_COUNTS, PHASE3_FUNCTIONAL_PROPERTIES, PHASE3_SUBCLASS_HIERARCHIES, PHASE3_SERIALIZATION_STATISTICS, PHASE4_CLASS_HIERARCHY, PHASE4_DISJOINTNESS_GROUPS, PHASE4_COVERING_AXIOMS, PHASE4_RESTRICTION_AXIOMS, PHASE4_HASVALUE_RESTRICTIONS, PHASE4_DEFINED_CLASSES, PHASE4_AXIOM_STATISTICS, PHASE4_PHASE_SUMMARY, PHASE4_CONSTRAINTS, PHASE4_CONSTRAINT_SUMMARY, PHASE5_PROPERTY_CHARACTERISTICS, PHASE5_INVERSE_PROPERTIES, PHASE5_PROPERTY_CHAINS, PHASE5_TRANSITIVE_PROPERTIES, PHASE5_DOMAIN_RANGE_REFINEMENTS, PHASE5_AGENT_TRAVERSAL_EXAMPLES, PHASE5_AXIOM_STATISTICS, PHASE5_PHASE_SUMMARY, PHASE5_CONSTRAINTS, PHASE5_CONSTRAINT_SUMMARY, PHASE6_DATA_PROPERTIES, PHASE6_FACET_SUMMARY, PHASE6_AXIOM_STATISTICS, PHASE6_PHASE_SUMMARY, PHASE6_CONSTRAINTS, PHASE6_CONSTRAINT_SUMMARY, PHASE7_NAMED_INDIVIDUALS, PHASE7_LINK_ASSERTIONS, PHASE7_REASONER_INFERENCES, PHASE7_ABOX_STATISTICS, PHASE7_PHASE_SUMMARY, PHASE7_CONSTRAINTS, PHASE7_CONSTRAINT_SUMMARY, PHASE8_SWRL_RULES, PHASE8_RULE_PRIORITY_GROUPS, PHASE8_INFERRED_FLAGS, PHASE8_RULE_STATISTICS, PHASE8_PHASE_SUMMARY, PHASE8_CONSTRAINTS, PHASE8_CONSTRAINT_SUMMARY, PHASE9_COMPETENCY_QUESTIONS, PHASE9_CHAIN_TESTS, PHASE9_VALIDATION_SUMMARY, PHASE9_CONSTRAINTS, PHASE9_CONSTRAINT_SUMMARY, PHASE9_PHASE_SUMMARY, PHASE10_ARCHITECTURE_LAYERS, PHASE10_VERSIONING_ARCHITECTURE, PHASE10_VERSIONED_ASSERTION_FLOW, PHASE10_TEMPORAL_ARCHITECTURE, PHASE10_TEMPORAL_ASSERTION_FLOW, PHASE10_INFRA_STACK, PHASE10_FILE_ORGANIZATION, PHASE10_SHACL_SHAPES, PHASE10_SHAPE_PROPERTIES, PHASE10_SEMVER_RULES, PHASE10_VERSION_HISTORY, PHASE10_CHANGE_PROCESS, PHASE10_RACI, PHASE10_GOVERNANCE_PRINCIPLES, PHASE10_MONITORING_METRICS, PHASE10_HEALTH_DASHBOARD_ITEMS, PHASE10_MIGRATION_PHASES, PHASE10_ROADMAP_MILESTONES, PHASE10_FINAL_SUMMARY, PHASE10_AXIOM_CATEGORIES, PHASE10_CONSTRAINTS, PHASE10_CONSTRAINT_SUMMARY, PHASE10_CUMULATIVE_CONSTRAINT_GATE, PHASE10_PHASE_SUMMARY } from "@shared/ontology";

const LAYERS = [
  {
    name: "L1: Market Context",
    icon: Globe,
    description: "Macro-level market intelligence that contextualizes every company and person. Porter's Five Forces, PESTEL analysis, SWOT, industry x geography matrix, and news signals.",
    color: "#EF4444",
    types: [
      { name: "Industry", color: "#EF4444", desc: "A business sector or vertical market (e.g., Pharma, FinTech, Manufacturing)." },
      { name: "Geography", color: "#F97316", desc: "A geographic region or market area." },
      { name: "IndustryGeography", color: "#DC2626", desc: "Industry x Geography intersection — the primary market context unit." },
      { name: "PortersFiveForces", color: "#B91C1C", desc: "Porter's Five Forces analysis for an Industry x Geography." },
      { name: "PorterForce", color: "#DC2626", desc: "One of the 5 competitive forces (supplier power, buyer power, rivalry, substitutes, new entrants)." },
      { name: "PestelAnalysis", color: "#C2410C", desc: "PESTEL macro-environment analysis." },
      { name: "PestelFactor", color: "#EA580C", desc: "One of the 6 PESTEL dimensions (Political, Economic, Social, Technological, Environmental, Legal)." },
      { name: "SwotAnalysis", color: "#D97706", desc: "SWOT analysis for an industry/geography or company." },
      { name: "SwotElement", color: "#F59E0B", desc: "A single Strength, Weakness, Opportunity, or Threat." },
      { name: "NewsArticle", color: "#F87171", desc: "A news item tagged to industries, geographies, and companies." },
      { name: "MarketSignal", color: "#FBBF24", desc: "A market-level signal derived from news or macro analysis." },
      { name: "CompetitorClass", color: "#E11D48", desc: "A competitor category for competitive positioning." },
      { name: "MarketSizing", color: "#FBBF24", desc: "TAM/SAM/SOM market size estimates." },
    ],
  },
  {
    name: "L2A: Company Intelligence",
    icon: Building2,
    description: "Company firmographics, BMC analysis, SASB classification, three signal tranches (business, sustainability, supply chain), and composite readiness scoring.",
    color: "#F59E0B",
    types: [
      { name: "Company", color: "#F59E0B", desc: "A company entity with firmographics, contacts, and intelligence signals." },
      { name: "Contact", color: "#E879F9", desc: "A person associated with a company in the CRM." },
      { name: "BusinessModelCanvas", color: "#D97706", desc: "Business Model Canvas analysis for a company." },
      { name: "BmcBlock", color: "#78350F", desc: "One of the 9 BMC building blocks." },
      { name: "SasbClassification", color: "#A16207", desc: "SASB materiality classification for ESG reporting." },
      { name: "BusinessSignal", color: "#B45309", desc: "Tranche 1: Business signals from Porter's, BMC, news." },
      { name: "SustainabilitySignal", color: "#92400E", desc: "Tranche 2: Sustainability signals from SASB and ESG frameworks." },
      { name: "SupplyChainSignal", color: "#CA8A04", desc: "Tranche 3: Supply chain intelligence signals." },
      { name: "SignalTranche", color: "#854D0E", desc: "Signal grouping container (Tranche 1/2/3)." },
      { name: "CompanyReadinessScore", color: "#EAB308", desc: "Composite readiness score from all 3 signal tranches." },
      { name: "ContactScore", color: "#D97706", desc: "Engagement-weighted score for a contact." },
    ],
  },
  {
    name: "L2B: Product Intelligence",
    icon: FlaskConical,
    description: "Product hierarchy: Brand \u2192 Product \u2192 Module \u2192 Feature. Features solve PainPoints and enable ValueClaims. Full discovery-to-spec traceability chain.",
    color: "#3B82F6",
    types: [
      { name: "Brand", color: "#6366F1", desc: "A product brand (Onesource, Snowkap, Procure)." },
      { name: "Product", color: "#3B82F6", desc: "A product or service offering." },
      { name: "Module", color: "#818CF8", desc: "A functional module within a product." },
      { name: "Feature", color: "#60A5FA", desc: "A specific capability of a product module." },
      { name: "PainPoint", color: "#DC2626", desc: "A customer pain point that features solve." },
      { name: "ValueClaim", color: "#22C55E", desc: "A benefit statement that features enable." },
      { name: "ProofPoint", color: "#4338CA", desc: "Evidence backing a value claim." },
      { name: "UserJourney", color: "#2563EB", desc: "End-to-end user experience flow." },
      { name: "UserStory", color: "#1D4ED8", desc: "A requirement from the user's perspective." },
      { name: "Epic", color: "#1E40AF", desc: "A large user story or feature group." },
      { name: "FeatureDiscovery", color: "#93C5FD", desc: "Discovery phase artifact for a feature." },
      { name: "BusinessAnalysis", color: "#4F46E5", desc: "Business analysis document." },
      { name: "BRD", color: "#4338CA", desc: "Business Requirements Document." },
      { name: "FSD", color: "#3730A3", desc: "Functional Specification Document." },
      { name: "InformationArchitecture", color: "#312E81", desc: "Information architecture specification." },
      { name: "UIScreen", color: "#4338CA", desc: "A UI screen design or wireframe." },
      { name: "Deliverable", color: "#6366F1", desc: "A project deliverable artifact." },
      { name: "Issue", color: "#EF4444", desc: "A tracked issue or bug." },
      { name: "ProductNarrative", color: "#312E81", desc: "A narrative framing for product positioning." },
    ],
  },
  {
    name: "L2C: Sales Intelligence",
    icon: Phone,
    description: "Sales interactions, call transcripts, NLP-extracted objections, feature requests, and competitor mentions. Enriches Company and Person intelligence.",
    color: "#06B6D4",
    types: [
      { name: "Interaction", color: "#06B6D4", desc: "A recorded sales interaction (call, meeting, demo)." },
      { name: "DiscoveryCall", color: "#0891B2", desc: "An initial discovery call with a prospect." },
      { name: "DemoCall", color: "#0E7490", desc: "A product demonstration call." },
      { name: "Meeting", color: "#155E75", desc: "A scheduled meeting." },
      { name: "Transcript", color: "#22D3EE", desc: "Text transcript of an interaction." },
      { name: "Objection", color: "#F43F5E", desc: "A sales objection extracted from transcripts." },
      { name: "Rebuttal", color: "#0D9488", desc: "A counter-argument to an objection." },
      { name: "CompetitorMention", color: "#E11D48", desc: "A competitor reference extracted from transcripts." },
      { name: "FeatureRequest", color: "#67E8F9", desc: "A feature request from sales conversations." },
      { name: "DemoTrack", color: "#14B8A6", desc: "A demo flow track demonstrating specific product capabilities." },
      { name: "DemoCliffMoment", color: "#2DD4BF", desc: "A critical moment in a demo where interest drops or spikes." },
      { name: "SalesMotion", color: "#0F766E", desc: "A repeatable sales motion pattern (inbound, outbound, partner-led)." },
      { name: "DiscoveryQuestion", color: "#115E59", desc: "A structured discovery question for qualifying prospects." },
      { name: "CallLog", color: "#67E8F9", desc: "A log entry for a call interaction." },
    ],
  },
  {
    name: "L3: Person Intelligence",
    icon: Users,
    description: "Structured intelligence profiles: work history, Big Five personality traits, communication style, domain expertise, decision patterns. Enables true personalization.",
    color: "#84CC16",
    types: [
      { name: "PersonProfile", color: "#84CC16", desc: "Comprehensive intelligence profile for a person." },
      { name: "WorkHistory", color: "#65A30D", desc: "Career history container for a person." },
      { name: "WorkHistoryEntry", color: "#4D7C0F", desc: "A single career entry (company, role, tenure)." },
      { name: "PersonaMapping", color: "#A3E635", desc: "Mapping of a person to a buyer persona." },
      { name: "BigFiveProfile", color: "#BEF264", desc: "OCEAN personality assessment (inferred from interactions)." },
      { name: "BigFiveTrait", color: "#D9F99D", desc: "One of the 5 OCEAN traits with score." },
      { name: "CommunicationStyle", color: "#FACC15", desc: "Inferred communication preference (analytical, expressive, etc.)." },
      { name: "DomainExpertise", color: "#FDE047", desc: "Inferred areas of professional expertise." },
      { name: "DecisionPattern", color: "#FEF08A", desc: "Inferred decision-making style (consensus, authority, committee)." },
    ],
  },
  {
    name: "L4: Convergence & Targeting",
    icon: Target,
    description: "The PMF convergence layer. ICP segments, personas, PMF matrix cells, targeting rules, and messaging pillars. Where intelligence becomes actionable.",
    color: "#8B5CF6",
    types: [
      { name: "ICP", color: "#8B5CF6", desc: "Ideal Customer Profile definition." },
      { name: "ICPSegment", color: "#A78BFA", desc: "A specific segment within an ICP." },
      { name: "Persona", color: "#7C3AED", desc: "A buyer persona (Economic Buyer, Champion, Power User, etc.)." },
      { name: "BuyerRole", color: "#9333EA", desc: "Role a buyer plays in the purchasing decision (champion, blocker, etc.)." },
      { name: "PMFMatrixCell", color: "#6D28D9", desc: "A cell in the Product x Segment x Persona PMF matrix." },
      { name: "TargetingRule", color: "#5B21B6", desc: "A rule that triggers campaigns based on segment + signals." },
      { name: "SegmentationLogic", color: "#C4B5FD", desc: "Logic defining how companies are assigned to segments." },
      { name: "MessagingPillar", color: "#DDD6FE", desc: "A core messaging theme for a segment (segment-level personalization)." },
      { name: "AiAgentGuideline", color: "#7E22CE", desc: "AI agent behavioral guideline for persona-specific outreach." },
      { name: "IntentTrigger", color: "#6B21A8", desc: "An intent signal that triggers targeting actions." },
    ],
  },
  {
    name: "L5: Action & Feedback",
    icon: Megaphone,
    description: "CRM execution layer. Campaigns, sequences, personalized emails, deals, engagement events, funnel stages, and feedback loops back to PMF.",
    color: "#EC4899",
    types: [
      { name: "FunnelStage", color: "#EC4899", desc: "A stage in the sales funnel (MQL, SQL, SAL, etc.)." },
      { name: "Campaign", color: "#F472B6", desc: "A marketing or sales campaign." },
      { name: "CampaignSequence", color: "#A21CAF", desc: "An automated sequence of outreach steps within a campaign." },
      { name: "SequenceStep", color: "#D946EF", desc: "A single step in a campaign sequence." },
      { name: "PersonalizationContext", color: "#86198F", desc: "3-tier context assembly: segment messaging + company signals + person profile." },
      { name: "Email", color: "#BE185D", desc: "An outreach email targeting a contact." },
      { name: "ChannelExecution", color: "#9333EA", desc: "Execution of outreach on a specific channel." },
      { name: "Deal", color: "#FB7185", desc: "A sales deal with stage, value, and probability." },
      { name: "EngagementEvent", color: "#FDA4AF", desc: "A recorded engagement (open, click, reply, meeting)." },
      { name: "FollowUpRule", color: "#C026D3", desc: "An automated follow-up rule based on engagement." },
      { name: "SendingDomain", color: "#7E22CE", desc: "An email sending domain for deliverability management." },
      { name: "DealStage", color: "#F472B6", desc: "A stage in the deal pipeline." },
      { name: "Qualification", color: "#DB2777", desc: "A lead/deal qualification assessment." },
      { name: "DomainDeliverability", color: "#A855F7", desc: "Deliverability metrics for a sending domain." },
      { name: "Newsletter", color: "#E879F9", desc: "A newsletter publication sent to subscribers." },
      { name: "Collateral", color: "#F0ABFC", desc: "Sales/marketing collateral (case study, whitepaper, one-pager)." },
      { name: "Task", color: "#D946EF", desc: "A CRM task assigned to a user or agent." },
      { name: "Agent", color: "#C026D3", desc: "An AI or human agent executing CRM actions." },
    ],
  },
  {
    name: "L6: ESG & Sustainability",
    icon: Leaf,
    description: "Cross-cutting ESG intelligence. Taxonomy (E/S/G domains \u2192 category groups \u2192 categories), SDG targets, maturity assessment (Levels 0-4), and resource data.",
    color: "#10B981",
    types: [
      { name: "ESGDomain", color: "#10B981", desc: "Top-level ESG domain: Environmental, Social, or Governance." },
      { name: "EsgCategoryGroup", color: "#047857", desc: "A group of ESG categories within a domain." },
      { name: "ESGCategory", color: "#059669", desc: "A specific ESG assessment category." },
      { name: "SDGTarget", color: "#047857", desc: "A UN Sustainable Development Goal target." },
      { name: "AssessmentNode", color: "#065F46", desc: "An ESG assessment for an operational unit." },
      { name: "CategoryMaturity", color: "#10B981", desc: "Current vs. target maturity level for an ESG category." },
      { name: "MaturityLevel", color: "#34D399", desc: "A maturity level (0-4) in the ESG maturity model." },
      { name: "EsgReadinessScore", color: "#A7F3D0", desc: "Composite ESG readiness score for a company." },
      { name: "PerformanceIndicator", color: "#6EE7B7", desc: "A quantitative ESG performance indicator." },
      { name: "AssessmentScore", color: "#064E3B", desc: "A scored assessment within an ESG evaluation." },
      { name: "CalculatedValue", color: "#065F46", desc: "A derived/calculated ESG metric value." },
      { name: "ReportingValue", color: "#059669", desc: "A value reported for ESG disclosure." },
      { name: "EsgPerformanceIndicator", color: "#34D399", desc: "A specific ESG performance measurement indicator." },
      { name: "DisclosureStandard", color: "#6EE7B7", desc: "An ESG disclosure standard (GRI, SASB, TCFD)." },
      { name: "DomainMaturity", color: "#047857", desc: "Overall maturity level for an ESG domain." },
      { name: "MaturityScore", color: "#059669", desc: "A numerical maturity score." },
      { name: "MaturityIndicator", color: "#34D399", desc: "An indicator contributing to maturity assessment." },
      { name: "ResourceUnit", color: "#A7F3D0", desc: "A unit of resource consumption measurement." },
      { name: "WaterUsage", color: "#0EA5E9", desc: "Water consumption data for an operational unit." },
      { name: "WasteOutput", color: "#F97316", desc: "Waste generation data for an operational unit." },
      { name: "EsgOperationalUnit", color: "#065F46", desc: "An operational unit (facility, site) subject to ESG assessment." },
      { name: "EsgAction", color: "#10B981", desc: "A recommended action to improve ESG performance." },
      { name: "CausalRelationship", color: "#059669", desc: "A cause-effect relationship between ESG factors." },
      { name: "EsgWeight", color: "#34D399", desc: "A weighting factor for ESG scoring." },
    ],
  },
  {
    name: "Versioning (Cross-cutting)",
    icon: GitBranch,
    description: "Statement versioning with temporal bounds, confidence scoring, multi-source conflict resolution, and term lifecycle tracking.",
    color: "#6B7280",
    types: [
      { name: "Statement", color: "#6B7280", desc: "A versioned fact assertion with validFrom/validTo, confidence, and source system." },
      { name: "ContradictionLog", color: "#EF4444", desc: "Records conflicting assertions about the same entity+property across sources." },
      { name: "TermVersionLog", color: "#9CA3AF", desc: "Tracks term lifecycle (created, renamed, deprecated, removed)." },
      { name: "SynonymRedirect", color: "#D1D5DB", desc: "Maps synonym terms to canonical ontology terms." },
      { name: "StatementStatus", color: "#4B5563", desc: "Lifecycle status of a statement (active, superseded, retracted)." },
      { name: "ResolutionStrategy", color: "#374151", desc: "Strategy for resolving conflicting statements." },
      { name: "TermAction", color: "#1F2937", desc: "An action taken on a term (create, rename, deprecate, remove)." },
    ],
  },
  {
    name: "Temporal (Cross-cutting)",
    icon: Clock,
    description: "Time-aware intelligence: signal freshness via decay profiles, state transition validity, funnel stage velocity, and temporal interval reasoning.",
    color: "#6366F1",
    types: [
      { name: "DecayProfile", color: "#F59E0B", desc: "Configurable decay function (exponential/linear/step/sigmoid) with half-life for signal freshness." },
      { name: "StateTransitionRule", color: "#EAB308", desc: "Rules governing valid state transitions (e.g., funnel stage progression)." },
      { name: "StateLog", color: "#D97706", desc: "Event calculus fluent \u2014 records when states are initiated/terminated." },
      { name: "FunnelStageTenure", color: "#EC4899", desc: "Tracks time spent in each funnel stage for velocity analysis." },
      { name: "TemporalInstant", color: "#6366F1", desc: "A specific point in time." },
      { name: "TemporalInterval", color: "#818CF8", desc: "A time interval with start and end." },
      { name: "AllenRelation", color: "#A78BFA", desc: "An Allen temporal relation (before, during, overlaps, meets, etc.)." },
    ],
  },
];

const CROSS_LAYER_LINKS = [
  { from: "L1", to: "L2", predicates: ["contextualizesMarketFor", "operatesInIndustry", "locatedInGeography", "relatedToCompany"], desc: "Market context enriches company intelligence" },
  { from: "L2A", to: "L3", predicates: ["hasContact", "hasPersonProfile"], desc: "Company contacts feed person intelligence" },
  { from: "L2A", to: "L4", predicates: ["matchesSegment", "hasCompanyReadinessScore"], desc: "Company signals feed targeting" },
  { from: "L2B", to: "L4", predicates: ["resonatesWithPersona", "enablesValueClaim"], desc: "Product value claims feed PMF convergence" },
  { from: "L2C", to: "L2A/L3", predicates: ["aboutCompany", "extractsFeatureRequest", "extractsObjection"], desc: "Sales transcripts enrich company and person data" },
  { from: "L3", to: "L4", predicates: ["mapsToPersona", "hasContactScore"], desc: "Person intelligence feeds persona assignment" },
  { from: "L4", to: "L5", predicates: ["triggersCampaign", "hasMessagingPillar"], desc: "Targeting rules trigger CRM campaigns" },
  { from: "L5", to: "L4/L2", predicates: ["feedsBackToPmf", "updatesScore"], desc: "Engagement analytics feed back to PMF and company scores" },
  { from: "L2A", to: "L6", predicates: ["hasEsgAssessment", "hasCategoryMaturity", "hasOperationalUnit"], desc: "Companies have ESG assessments" },
  { from: "L6", to: "L2A/L4", predicates: ["esgMaturityFeedsSignal", "sdgAlignmentInforms", "esgCategoryAligns"], desc: "ESG maturity enriches company signals and targeting" },
];

const PREDICATE_GROUPS: { label: string; predicates: string[] }[] = (() => {
  const groups: { label: string; predicates: string[] }[] = [];
  let current: { label: string; predicates: string[] } = { label: "General", predicates: [] };

  const source = ONTOLOGY_PREDICATES as readonly string[];
  const commentMap: Record<number, string> = {};

  const rawLines = `contextualizesMarketFor
hasIndustry
hasGeography
hasPorterForce
hasPESTELFactor
hasSWOTItem
hasSignal
informsSignal
hasContact
hasPersonProfile
hasWorkHistory
hasBigFiveProfile
infersCommunicationStyle
infersDomainExpertise
infersDecisionPattern
mapsToPersona
hasProduct
hasModule
hasFeature
hasUserStory
hasEpic
solvesPainPoint
enablesValueClaim
resonatesWithPersona
hasTranscript
extractsObjection
extractsFeatureRequest
linksToFeature
aboutCompany
mapsToICPSegment
combinesProduct
combinesSegment
derivedFromPMF
triggersCampaign
sendsEmail
targetsContact
progressesThrough
convertsToDeal
feedsBackToPMF
hasCategoryGroup
contributesToSDG
hasAssessmentNode
meetsPerformanceIndicator
hasCategoryMaturity
enrichedByESG
contributesToPMF
hasEvidence
measuredBy
addresses
performedBy
belongsTo
relatedTo
hasPortersFiveForces
hasPestel
hasSwot
hasForce
hasFactor
hasElement
relatedToIndustry
relatedToGeography
operatesInIndustry
locatedInGeography
hasBmc
hasSasbClassification
hasBusinessSignal
hasSustainabilitySignal
hasSupplyChainSignal
derivedFromFramework
hasCompanyReadinessScore
hasProofPoint
discoveredVia
analyzedIn
specifiedIn
detailedIn
differentiatesFrom
extractsCompetitorMention
hasWorkHistoryEntry
hasBigFiveTrait
hasPersonaMapping
worksAtCompany
workedAtCompany
workedInIndustry
matchesSegment
derivedFromPmf
hasMessagingPillar
hasBuyerRole
belongsToIcp
hasSequenceStep
assemblesContext
usesMessagingPillar
usesCompanySignals
usesPersonProfile
usesValueClaim
executesOnChannel
usesSendingDomain
hasEngagementEvent
triggersFollowUp
nextStep
updatesScore
atDealStage
feedsBackToPmf
hasContactScore
hasDomain
impactsSdg
hasEsgCategory
hasAssessmentValue
isDerivedFromIndicator
guidesAction
hasRecommendedAction
hasCurrentCM
hasTargetCM
hasMaturityScore
meetsMI
consumesWater
generatesWaste
hasWeight
hasCause
hasEsgAssessment
hasOperationalUnit
esgMaturityFeedsSignal
sdgAlignmentInforms
esgCategoryAligns
contributesToDisclosure
hasStatement
supersededBy
contradictsStatement
resolvedWithWinner
deprecatedInFavorOf
hasDecayProfile
initiatesFluent
terminatesFluent
hasFunnelStageTenure
tenureInStage
hasStateLog
hasStateTransitionRule`;

  void rawLines;

  const layerBoundaries: [string, string][] = [
    ["L1: Market Context", "hasPortersFiveForces"],
    ["L2A: Company Intelligence", "hasBmc"],
    ["L2B: Product Intelligence", "hasProofPoint"],
    ["L2C: Sales Intelligence", "extractsCompetitorMention"],
    ["L3: Person Intelligence", "hasWorkHistoryEntry"],
    ["L4: Convergence & Targeting", "matchesSegment"],
    ["L5: Action & Feedback", "hasSequenceStep"],
    ["L6: ESG & Sustainability", "hasDomain"],
    ["Versioning", "hasStatement"],
    ["Temporal", "hasDecayProfile"],
  ];

  const boundaryMap = new Map<string, string>();
  for (const [label, pred] of layerBoundaries) {
    boundaryMap.set(pred, label);
  }

  for (const pred of source) {
    const newLabel = boundaryMap.get(pred);
    if (newLabel) {
      if (current.predicates.length > 0) {
        groups.push(current);
      }
      current = { label: newLabel, predicates: [] };
    }
    current.predicates.push(pred);
  }
  if (current.predicates.length > 0) {
    groups.push(current);
  }

  return groups;
})();

function TypePill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium"
      style={{ backgroundColor: color + "18", color, border: `1px solid ${color}30` }}
      data-testid={`pill-type-${name}`}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}

function LayerSection({ layer, defaultOpen }: { layer: typeof LAYERS[number]; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const Icon = layer.icon;

  return (
    <div className="glass-panel-soft border-card-border/70 overflow-visible" data-testid={`layer-${layer.name.replace(/\s+/g, "-").toLowerCase()}`}>
      <button
        className="w-full flex items-center gap-3 p-4 text-left"
        onClick={() => setOpen(!open)}
        data-testid={`btn-toggle-layer-${layer.name.replace(/\s+/g, "-").toLowerCase()}`}
      >
        <div
          className="h-9 w-9 rounded-xl grid place-items-center shrink-0"
          style={{ backgroundColor: layer.color + "18", border: `1px solid ${layer.color}25` }}
        >
          <Icon className="h-4 w-4" style={{ color: layer.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold">{layer.name}</div>
          <div className="text-xs text-muted-foreground line-clamp-1">{layer.description}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-muted-foreground">{layer.types.length} types</span>
          <span className="text-muted-foreground">
            {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-2">
          <p className="text-xs text-muted-foreground leading-relaxed">{layer.description}</p>
          <div className="space-y-1.5">
            {layer.types.map((t) => (
              <div key={t.name} className="flex items-start gap-2 py-1.5 px-2 rounded-lg bg-background/30">
                <TypePill name={t.name} color={t.color} />
                <span className="text-xs text-muted-foreground leading-relaxed pt-0.5">{t.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OntologyPage() {
  const { toast } = useToast();
  const ontology = useOntology();
  const upsert = useUpsertOntology();
  const statsQuery = useQuery<{
    namespaces: number;
    classes: number;
    objectProperties: number;
    dataProperties: number;
    namedIndividuals: number;
    snowkapBridgeMappings: number;
    snowkapPredicateAlignments: number;
    version: string;
  }>({ queryKey: ["/api/ontology/stats"] });

  const [title, setTitle] = useState("PMF Ontology");
  const [sourceFilename, setSourceFilename] = useState<string>("PMF-Ontology.ttl");
  const [rawText, setRawText] = useState<string>("");
  const [showEditor, setShowEditor] = useState(false);
  const [showPredicates, setShowPredicates] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [phase0Open, setPhase0Open] = useState(false);
  const [phase1Open, setPhase1Open] = useState(false);
  const [phase2Open, setPhase2Open] = useState(false);
  const [phase3Open, setPhase3Open] = useState(false);
  const [phase4Open, setPhase4Open] = useState(false);
  const [phase5Open, setPhase5Open] = useState(false);
  const [phase6Open, setPhase6Open] = useState(false);
  const [phase7Open, setPhase7Open] = useState(false);
  const [phase8Open, setPhase8Open] = useState(false);
  const [phase9Open, setPhase9Open] = useState(false);
  const [phase10Open, setPhase10Open] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const existing = ontology.data;

  const canSave = useMemo(() => rawText.trim().length > 0 && title.trim().length > 0, [rawText, title]);

  const totalTypes = LAYERS.reduce((sum, l) => sum + l.types.length, 0);

  const handleTurtleExport = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/api/ontology/turtle");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "powerweave-ontology-v0.3.0.ttl";
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Exported", description: "OWL/RDF Turtle file downloaded." });
    } catch (e: any) {
      toast({ title: "Export failed", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {/* Section 1: Page Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-lg font-semibold" data-testid="text-page-title">Powerweave Ontology</h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
              Phase 3 OWL 2 QL ontology with {statsQuery.data?.classes ?? "118"} classes, {statsQuery.data?.objectProperties ?? "113"} object properties, {statsQuery.data?.dataProperties ?? "67"} data properties, and {statsQuery.data?.namedIndividuals ?? "105"} named individuals.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {existing && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-500" data-testid="status-ontology-loaded">Loaded</span>
              </div>
            )}
            <Button
              variant="secondary"
              onClick={handleTurtleExport}
              disabled={downloading}
              data-testid="btn-export-turtle"
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export Turtle
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowEditor(!showEditor)}
              data-testid="btn-toggle-editor"
            >
              <FileText className="h-4 w-4" />
              {showEditor ? "Hide Editor" : "Edit Document"}
            </Button>
          </div>
        </div>

        {/* Phase 3 Serialization Statistics */}
        {statsQuery.data && (
          <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-turtle-stats">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
                <BarChart3 className="h-4 w-4 text-primary" />
              </div>
              <h2 className="text-lg font-semibold">OWL/RDF Turtle Serialization</h2>
              <span className="ml-auto text-xs text-muted-foreground font-mono">v{statsQuery.data.version}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {[
                { label: "Namespaces", value: statsQuery.data.namespaces },
                { label: "Classes", value: statsQuery.data.classes },
                { label: "Object Props", value: statsQuery.data.objectProperties },
                { label: "Data Props", value: statsQuery.data.dataProperties },
                { label: "Individuals", value: statsQuery.data.namedIndividuals },
                { label: "Bridge Maps", value: statsQuery.data.snowkapBridgeMappings },
                { label: "Predicate Aligns", value: statsQuery.data.snowkapPredicateAlignments },
              ].map((stat) => (
                <div key={stat.label} className="p-3 rounded-xl bg-background/40 border border-border/50 text-center" data-testid={`stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                  <div className="text-xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Phase 0: SQL Constraints & Integrity Rules */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase0-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase0Open(!phase0Open)} data-testid="btn-toggle-phase0">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Database className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 0: Foundational Constraints</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {Object.values(PHASE0_CONSTRAINTS).flat().length} constraints across {Object.keys(PHASE0_CONSTRAINTS).length} perspectives
            </span>
            <span className="ml-auto">{phase0Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase0Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    5-Strategy Contradiction Resolution
                  </div>
                  <p className="leading-relaxed">
                    Manual Override &gt; Source Priority &gt; Confidence &gt; Recency &gt; Consensus. Automatic resolution on statement creation with full audit logging.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5" />
                    Temporal Reasoning
                  </div>
                  <p className="leading-relaxed">
                    Allen's 13 Interval Relations, Event Calculus fluents, 5 decay profiles (contact, market signal, financial, tech stack, regulatory), bi-temporal validity.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    Source System Priority
                  </div>
                  <div className="leading-relaxed">
                    {Object.entries(SOURCE_SYSTEM_PRIORITY).map(([sys, rank]) => (
                      <span key={sys} className="inline-flex items-center mr-1.5 mb-0.5">
                        <span className="font-mono text-foreground/70">{rank}.</span>
                        <span className="ml-0.5">{sys}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {Object.entries(PHASE0_CONSTRAINTS).map(([perspective, constraints]) => {
                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning & Contradiction": GitBranch,
                  "Temporal Reasoning": Clock,
                };
                const Icon = icons[perspective] ?? Database;
                return (
                  <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                    <div className="flex items-center gap-2 p-3 bg-background/40">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm">{perspective}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                    </div>
                    <div className="divide-y divide-border/30">
                      {constraints.map((c) => (
                        <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`constraint-${c.id}`}>
                          <span className="font-mono text-primary/80 whitespace-nowrap min-w-[100px]">{c.id}</span>
                          <span className="flex-1 text-muted-foreground">{c.description}</span>
                          <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              <div className="rounded-xl border border-border/50 overflow-hidden" data-testid="section-cascading-invalidation">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Cascading Invalidation Chains</span>
                  <span className="ml-auto text-xs text-muted-foreground">{CASCADING_INVALIDATION_CHAINS.length} chains</span>
                </div>
                <div className="divide-y divide-border/30">
                  {CASCADING_INVALIDATION_CHAINS.map((chain, i) => (
                    <div key={i} className="px-3 py-2 text-xs" data-testid={`cascade-chain-${i}`}>
                      <div className="font-medium text-foreground/90">{chain.superseded}</div>
                      <div className="text-muted-foreground mt-0.5">
                        <span className="font-mono text-primary/70">{chain.cascade}</span>
                        <span className="mx-1.5">&#8594;</span>
                        <span>{chain.impact}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Phase 1: Terminology Normalization Constraints */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase1-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase1Open(!phase1Open)} data-testid="btn-toggle-phase1">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 1: Terminology Normalization Constraints</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE1_CONSTRAINTS.length} constraints across 7 perspectives
            </span>
            <span className="ml-auto">{phase1Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase1Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5" />
                    429 Normalized Terms
                  </div>
                  <p className="leading-relaxed">
                    Phase 1 constraints enforce all 429 canonical terms from terminology extraction across 9 domain modules (pw-core, pw-market, pw-person, pw-product, pw-sales, pw-pmf, pw-crm, pw-esg).
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" />
                    4-State Term Lifecycle
                  </div>
                  <p className="leading-relaxed">
                    Proposed &#8594; Canonical &#8594; Deprecated &#8594; Removed. PascalCase classes, camelCase properties, URI-based enumerations, synonym redirect integrity.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Extends Phase 0
                  </div>
                  <p className="leading-relaxed">
                    Builds on Phase 0's 38 foundational guardrails. Upgrades free-text enums to canonical URI-based vocabularies and adds 4 new Phase 1 source systems.
                  </p>
                </div>
              </div>

              {(() => {
                const grouped = PHASE1_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE1_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Temporal Reasoning": Clock,
                  "Term Versioning": GitBranch,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase1-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase1-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[100px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                            {c.extendsPhase0 && (
                              <span className="font-mono text-[10px] text-primary/50 whitespace-nowrap">extends {c.extendsPhase0}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Phase 2: Information Layers & Property Axioms Constraints */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase2-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase2Open(!phase2Open)} data-testid="btn-toggle-phase2">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Layers className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 2: Information Layers & Property Axioms</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE2_CONSTRAINTS.length} constraints across 7 perspectives
            </span>
            <span className="ml-auto">{phase2Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase2Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    6-Layer Architecture
                  </div>
                  <p className="leading-relaxed">
                    L1 Market &#8594; L2A/B/C Company/Product/Sales &#8594; L3 Person &#8594; L4 PMF Convergence &#8594; L5 CRM Action. L6 ESG enriches L2 and L4. Plus Versioning and Temporal cross-cutting layers.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    {CROSS_LAYER_RELATIONSHIP_MATRIX.length} Cross-Layer Links
                  </div>
                  <p className="leading-relaxed">
                    {FUNCTIONAL_PROPERTIES_SUMMARY.length} functional properties (max cardinality = 1) and {EXACT_CARDINALITY_CONSTRAINTS.length} exact cardinality rules enforced via UNIQUE indexes and triggers.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    {AGENT_TRAVERSAL_PATHS.length} Agent Traversal Paths
                  </div>
                  <p className="leading-relaxed">
                    End-to-end graph traversal paths for key operations: company discovery, person profiling, email personalization, deal closure, contradiction resolution.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Builds on Phase 0 + 1
                  </div>
                  <p className="leading-relaxed">
                    Cumulative {SERIALIZATION_STATISTICS.cumulativeConstraints} constraints (Phase 0: {SERIALIZATION_STATISTICS.phase0Constraints} + Phase 1: {SERIALIZATION_STATISTICS.phase1Constraints} + Phase 2: {SERIALIZATION_STATISTICS.phase2Constraints} + Phase 3: {SERIALIZATION_STATISTICS.phase3Constraints}).
                  </p>
                </div>
              </div>

              {/* Layer Statistics Table */}
              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase2-layer-statistics">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Layer Statistics</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Layer</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Classes</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Intra-layer OPs</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Cross-layer OPs</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Data Props</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {LAYER_STATISTICS.map((ls) => (
                        <tr key={ls.layer} data-testid={`layer-stat-${ls.layer.replace(/[:\s]+/g, "-").toLowerCase()}`}>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{ls.layer}</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">{ls.classes}</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">{ls.intraObjectProperties}</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">{ls.crossLayerObjectProperties}</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">{ls.dataProperties}</td>
                        </tr>
                      ))}
                      <tr className="bg-background/40 font-semibold">
                        <td className="px-3 py-1.5 text-foreground">Total</td>
                        <td className="px-3 py-1.5 text-right text-foreground">{LAYER_STATISTICS_TOTALS.totalClasses}</td>
                        <td className="px-3 py-1.5 text-right text-foreground">{LAYER_STATISTICS_TOTALS.totalIntraObjectProperties}</td>
                        <td className="px-3 py-1.5 text-right text-foreground">{LAYER_STATISTICS_TOTALS.totalCrossLayerObjectProperties}</td>
                        <td className="px-3 py-1.5 text-right text-foreground">{LAYER_STATISTICS_TOTALS.totalDataProperties}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Phase 2 Constraints by Perspective */}
              {(() => {
                const grouped = PHASE2_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE2_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Temporal Reasoning": Clock,
                  "Statement Versioning": GitBranch,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE2_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase2-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase2-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                            {c.extendsPhase1 && (
                              <span className="font-mono text-[10px] text-primary/50 whitespace-nowrap">extends {c.extendsPhase1}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Phase 3: OWL 2 QL Turtle Serialization Constraints */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase3-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase3Open(!phase3Open)} data-testid="btn-toggle-phase3">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 3: OWL 2 QL Turtle Serialization</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE3_CONSTRAINTS.length} constraints across {PHASE3_SERIALIZATION_STATISTICS.phase3ConstraintPerspectives} perspectives
            </span>
            <span className="ml-auto">{phase3Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase3Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    Turtle Serialization
                  </div>
                  <p className="leading-relaxed">
                    {PHASE3_SERIALIZATION_STATISTICS.totalTurtleStatements} Turtle statements serializing {PHASE3_SERIALIZATION_STATISTICS.classDeclarations} classes, {PHASE3_SERIALIZATION_STATISTICS.objectPropertyDeclarations} object properties, {PHASE3_SERIALIZATION_STATISTICS.dataPropertyDeclarations} data properties, {PHASE3_SERIALIZATION_STATISTICS.namedIndividualDeclarations} named individuals.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Network className="h-3.5 w-3.5" />
                    {PHASE3_ENUMERATION_COUNTS.length} Enumerated Classes
                  </div>
                  <p className="leading-relaxed">
                    {PHASE3_ENUMERATION_COUNTS.reduce((s, e) => s + e.expectedCount, 0)} total enum members across {PHASE3_ENUMERATION_COUNTS.length} owl:equivalentClass enumerations with enforced member counts.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    {PHASE3_FUNCTIONAL_PROPERTIES.length} Functional Properties
                  </div>
                  <p className="leading-relaxed">
                    {PHASE3_FUNCTIONAL_PROPERTIES.filter(p => p.propertyType === "object").length} object + {PHASE3_FUNCTIONAL_PROPERTIES.filter(p => p.propertyType === "data").length} data properties marked owl:FunctionalProperty (max cardinality = 1).
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative: {PHASE3_SERIALIZATION_STATISTICS.cumulativeConstraints}
                  </div>
                  <p className="leading-relaxed">
                    Phase 0: {SERIALIZATION_STATISTICS.phase0Constraints} + Phase 1: {SERIALIZATION_STATISTICS.phase1Constraints} + Phase 2: {SERIALIZATION_STATISTICS.phase2Constraints} + Phase 3: {PHASE3_SERIALIZATION_STATISTICS.phase3Constraints} = {PHASE3_SERIALIZATION_STATISTICS.cumulativeConstraints} total.
                  </p>
                </div>
              </div>

              {/* Phase 3 Serialization Statistics Table */}
              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase3-serialization-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Serialization Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 p-3">
                  {[
                    { label: "Namespaces", value: PHASE3_SERIALIZATION_STATISTICS.namespaces },
                    { label: "Classes", value: PHASE3_SERIALIZATION_STATISTICS.classDeclarations },
                    { label: "Object Props", value: PHASE3_SERIALIZATION_STATISTICS.objectPropertyDeclarations },
                    { label: "Data Props", value: PHASE3_SERIALIZATION_STATISTICS.dataPropertyDeclarations },
                    { label: "Individuals", value: PHASE3_SERIALIZATION_STATISTICS.namedIndividualDeclarations },
                    { label: "Bridge Maps", value: PHASE3_SERIALIZATION_STATISTICS.snowkapBridgeMappings },
                    { label: "Functional Props", value: PHASE3_SERIALIZATION_STATISTICS.functionalPropertyMarkers },
                    { label: "Enum Classes", value: PHASE3_SERIALIZATION_STATISTICS.equivalentClassEnumerated },
                    { label: "ESG Classes", value: PHASE3_SERIALIZATION_STATISTICS.esgClassDeclarations },
                    { label: "ESG Obj Props", value: PHASE3_SERIALIZATION_STATISTICS.esgObjectProperties },
                    { label: "ESG Individuals", value: PHASE3_SERIALIZATION_STATISTICS.esgNamedIndividuals },
                    { label: "Turtle Stmts", value: PHASE3_SERIALIZATION_STATISTICS.totalTurtleStatements },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase3-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Enumeration Counts Table */}
              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase3-enumeration-counts">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Enumerated Classes ({PHASE3_ENUMERATION_COUNTS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Class</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Members</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE3_ENUMERATION_COUNTS.map((ec) => (
                        <tr key={ec.className} data-testid={`enum-class-${ec.className.replace("pw:", "")}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{ec.className}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{ec.expectedCount}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">
                            <div className="flex flex-wrap gap-1">
                              {ec.members.map((m) => (
                                <span key={m} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-background/50 border border-border/30">{m.replace("pw:", "")}</span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subclass Hierarchies */}
              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase3-subclass-hierarchies">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Enforced Subclass Hierarchies ({PHASE3_SUBCLASS_HIERARCHIES.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE3_SUBCLASS_HIERARCHIES.map((h) => (
                    <div key={h.parent} className="px-3 py-2 text-xs" data-testid={`subclass-${h.parent.replace("pw:", "")}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-semibold text-foreground/90">{h.parent}</span>
                        <span className="text-muted-foreground/60">must have exactly</span>
                        <span className="font-bold text-foreground">{h.expectedCount}</span>
                        <span className="text-muted-foreground/60">subclasses</span>
                        <span className="ml-auto font-mono text-[10px] text-primary/50">{h.constraintId}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {h.children.map((c) => (
                          <span key={c} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-background/50 border border-border/30">{c.replace("pw:", "")}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Functional Properties Table */}
              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase3-functional-properties">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Functional Properties ({PHASE3_FUNCTIONAL_PROPERTIES.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Property</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Type</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Domain</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Range</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Phase 2 Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE3_FUNCTIONAL_PROPERTIES.map((fp) => (
                        <tr key={fp.iri} data-testid={`func-prop-${fp.iri.replace("pw:", "")}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{fp.iri}</td>
                          <td className="px-3 py-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${fp.propertyType === "object" ? "bg-blue-500/10 text-blue-400" : "bg-amber-500/10 text-amber-400"}`}>
                              {fp.propertyType}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{fp.domain}</td>
                          <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{fp.range}</td>
                          <td className="px-3 py-1.5 text-muted-foreground/60 text-[10px]">{fp.phase2Source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Phase 3 Constraints by Perspective */}
              {(() => {
                const grouped = PHASE3_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE3_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE3_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase3-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase3-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase4-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase4Open(!phase4Open)} data-testid="btn-toggle-phase4">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Network className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 4: Class Hierarchy, Disjointness & Restrictions</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE4_CONSTRAINTS.length} constraints across {PHASE4_PHASE_SUMMARY.phase4ConstraintPerspectives} perspectives
            </span>
            <span className="ml-auto">{phase4Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase4Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" />
                    Class Hierarchy
                  </div>
                  <p className="leading-relaxed">
                    {PHASE4_PHASE_SUMMARY.subClassOfAxioms} subClassOf axioms (46 core + 23 ESG + 7 versioning + 7 temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Disjointness
                  </div>
                  <p className="leading-relaxed">
                    {PHASE4_DISJOINTNESS_GROUPS.length} groups, ~{PHASE4_PHASE_SUMMARY.disjointPairs} disjoint pairs
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    Restrictions
                  </div>
                  <p className="leading-relaxed">
                    {PHASE4_PHASE_SUMMARY.totalRestrictionAxioms} restriction axioms ({PHASE4_PHASE_SUMMARY.existentialRestrictions} existential + {PHASE4_PHASE_SUMMARY.universalRestrictions} universal + {PHASE4_PHASE_SUMMARY.exactCardinality + PHASE4_PHASE_SUMMARY.minMaxCardinality} cardinality + {PHASE4_PHASE_SUMMARY.hasValueRestrictions} hasValue)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative
                  </div>
                  <p className="leading-relaxed">
                    Phase 0: 38 + Phase 1: 47 + Phase 2: 50 + Phase 3: 43 + Phase 4: {PHASE4_PHASE_SUMMARY.phase4Constraints} = {PHASE4_PHASE_SUMMARY.cumulativeConstraints} total
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-axiom-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Axiom Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 p-3">
                  {[
                    { label: "SubClassOf", value: PHASE4_PHASE_SUMMARY.subClassOfAxioms },
                    { label: "Disjoint Groups", value: PHASE4_PHASE_SUMMARY.disjointnessGroups },
                    { label: "Disjoint Pairs", value: PHASE4_PHASE_SUMMARY.disjointPairs },
                    { label: "Covering Axioms", value: PHASE4_PHASE_SUMMARY.coveringAxioms },
                    { label: "Existential", value: PHASE4_PHASE_SUMMARY.existentialRestrictions },
                    { label: "Universal", value: PHASE4_PHASE_SUMMARY.universalRestrictions },
                    { label: "Exact Card.", value: PHASE4_PHASE_SUMMARY.exactCardinality },
                    { label: "Min/Max Card.", value: PHASE4_PHASE_SUMMARY.minMaxCardinality },
                    { label: "HasValue", value: PHASE4_PHASE_SUMMARY.hasValueRestrictions },
                    { label: "Defined Classes", value: PHASE4_PHASE_SUMMARY.definedClasses },
                    { label: "Total New Axioms", value: PHASE4_PHASE_SUMMARY.totalNewAxioms },
                    { label: "Phase 4 Constraints", value: PHASE4_PHASE_SUMMARY.phase4Constraints },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase4-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-hierarchy-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Class Hierarchy ({PHASE4_CLASS_HIERARCHY.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Child</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Parent</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Module</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE4_CLASS_HIERARCHY.map((h) => {
                        const moduleColors: Record<string, string> = {
                          core: "bg-blue-500/10 text-blue-400",
                          "pw-core": "bg-blue-500/10 text-blue-400",
                          "pw-market": "bg-red-500/10 text-red-400",
                          "pw-product": "bg-green-500/10 text-green-400",
                          "pw-sales": "bg-amber-500/10 text-amber-400",
                          "pw-pmf": "bg-purple-500/10 text-purple-400",
                          "pw-crm": "bg-emerald-500/10 text-emerald-400",
                          "pw-person": "bg-pink-500/10 text-pink-400",
                          "pw-esg": "bg-lime-500/10 text-lime-400",
                          versioning: "bg-cyan-500/10 text-cyan-400",
                          temporal: "bg-orange-500/10 text-orange-400",
                        };
                        return (
                          <tr key={`${h.child}-${h.parent}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{h.child}</td>
                            <td className="px-3 py-1.5 text-muted-foreground">{h.parent}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${moduleColors[h.module] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {h.module}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-disjointness-groups">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Disjointness Groups ({PHASE4_DISJOINTNESS_GROUPS.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE4_DISJOINTNESS_GROUPS.map((g) => (
                    <div key={g.name} className="px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-semibold text-foreground/90">{g.name}</span>
                        <span className="text-muted-foreground/60">superclass:</span>
                        <span className="font-mono text-primary/80">{g.superclass}</span>
                        <span className="ml-auto font-bold text-foreground">{g.memberCount} members</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {g.members.map((m) => (
                          <span key={m} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-background/50 border border-border/30">{m}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-covering-axioms">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Covering Axioms ({PHASE4_COVERING_AXIOMS.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE4_COVERING_AXIOMS.map((ca) => (
                    <div key={ca.superclass} className="px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-semibold text-foreground/90">{ca.superclass}</span>
                        <span className="text-muted-foreground/60">=</span>
                        {ca.members.map((m, i) => (
                          <span key={m} className="inline-flex items-center gap-1">
                            {i > 0 && <span className="text-muted-foreground/60">{"\u2294"}</span>}
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-background/50 border border-border/30">{m}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-restrictions-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">OWL Restriction Axioms ({PHASE4_RESTRICTION_AXIOMS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Class</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Property</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Type</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Value/Class</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE4_RESTRICTION_AXIOMS.map((r, i) => {
                        const typeColors: Record<string, string> = {
                          someValuesFrom: "bg-blue-500/10 text-blue-400",
                          allValuesFrom: "bg-amber-500/10 text-amber-400",
                          exactCardinality: "bg-red-500/10 text-red-400",
                          minCardinality: "bg-green-500/10 text-green-400",
                          maxCardinality: "bg-orange-500/10 text-orange-400",
                          hasValue: "bg-purple-500/10 text-purple-400",
                        };
                        return (
                          <tr key={`${r.classIri}-${r.onProperty}-${r.restrictionType}-${i}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{r.classIri}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{r.onProperty}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${typeColors[r.restrictionType] ?? ""}`}>
                                {r.restrictionType}{r.cardinality !== undefined ? ` (${r.cardinality})` : ""}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{r.valueOrClass}</td>
                            <td className="px-3 py-1.5 text-muted-foreground">{r.description}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-hasvalue">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">HasValue Defined Classes ({PHASE4_HASVALUE_RESTRICTIONS.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE4_HASVALUE_RESTRICTIONS.map((hv) => (
                    <div key={hv.classIri} className="px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="font-mono font-semibold text-foreground/90">{hv.classIri}</span>
                        <span className="text-muted-foreground/60">base:</span>
                        <span className="font-mono text-primary/80">{hv.baseClass}</span>
                        <span className="text-muted-foreground/60">on:</span>
                        <span className="font-mono text-muted-foreground">{hv.onProperty}</span>
                        <span className="text-muted-foreground/60">hasValue:</span>
                        <span className="font-mono text-primary/80">{hv.hasValue}</span>
                      </div>
                      <div className="text-muted-foreground">{hv.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase4-defined-classes">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Network className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Defined Classes ({PHASE4_DEFINED_CLASSES.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE4_DEFINED_CLASSES.map((dc) => {
                    const moduleColors: Record<string, string> = {
                      core: "bg-blue-500/10 text-blue-400",
                      "pw-esg": "bg-lime-500/10 text-lime-400",
                      versioning: "bg-cyan-500/10 text-cyan-400",
                      temporal: "bg-orange-500/10 text-orange-400",
                    };
                    return (
                      <div key={dc.classIri} className="px-3 py-2 text-xs">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="font-mono text-primary/80">{dc.classIri}</span>
                          <span className="font-semibold text-foreground/90">{dc.label}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${moduleColors[dc.module] ?? "bg-gray-500/10 text-gray-400"}`}>
                            {dc.module}
                          </span>
                        </div>
                        <div className="text-muted-foreground mb-0.5">{dc.description}</div>
                        <div className="font-mono text-[10px] text-muted-foreground/70">{dc.conditions}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {(() => {
                const grouped = PHASE4_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE4_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE4_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase4-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase4-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Phase 5: Property Chains, Characteristics & Advanced Axioms */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase5-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase5Open(!phase5Open)} data-testid="btn-toggle-phase5">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Link2 className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 5: Property Chains, Characteristics & Advanced Axioms</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE5_CONSTRAINTS.length} constraints across 7 perspectives
            </span>
            <span className="ml-auto">{phase5Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase5Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    Property Characteristics
                  </div>
                  <p className="leading-relaxed">
                    {PHASE5_PHASE_SUMMARY.totalPropertyCharacteristics} property characteristics ({PHASE5_PHASE_SUMMARY.corePropertyCharacteristics} core + {PHASE5_PHASE_SUMMARY.versioningPropertyCharacteristics} versioning + {PHASE5_PHASE_SUMMARY.temporalPropertyCharacteristics} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" />
                    Inverse Properties
                  </div>
                  <p className="leading-relaxed">
                    {PHASE5_PHASE_SUMMARY.inversePropertyPairs} inverse property pairs
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Network className="h-3.5 w-3.5" />
                    Property Chains
                  </div>
                  <p className="leading-relaxed">
                    {PHASE5_PHASE_SUMMARY.totalPropertyChains} chains ({PHASE5_PHASE_SUMMARY.corePropertyChains} core + {PHASE5_PHASE_SUMMARY.esgPropertyChains} ESG + {PHASE5_PHASE_SUMMARY.versioningPropertyChains} versioning + {PHASE5_PHASE_SUMMARY.temporalPropertyChains} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative
                  </div>
                  <p className="leading-relaxed">
                    Phase 0-4: 223 + Phase 5: {PHASE5_PHASE_SUMMARY.phase5Constraints} = {PHASE5_PHASE_SUMMARY.cumulativeConstraints} total
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase5-axiom-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Axiom Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 p-3">
                  {[
                    { label: "Characteristics", value: PHASE5_PHASE_SUMMARY.totalPropertyCharacteristics },
                    { label: "Inverse Pairs", value: PHASE5_PHASE_SUMMARY.inversePropertyPairs },
                    { label: "Property Chains", value: PHASE5_PHASE_SUMMARY.totalPropertyChains },
                    { label: "Transitive", value: PHASE5_PHASE_SUMMARY.transitiveProperties },
                    { label: "D/R Refinements", value: PHASE5_PHASE_SUMMARY.domainRangeRefinements },
                    { label: "Traversal Examples", value: PHASE5_PHASE_SUMMARY.agentTraversalExamples },
                    { label: "Phase 5 Constraints", value: PHASE5_PHASE_SUMMARY.phase5Constraints },
                    { label: "Cumulative", value: PHASE5_PHASE_SUMMARY.cumulativeConstraints },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase5-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase5-characteristics-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Property Characteristics ({PHASE5_PROPERTY_CHARACTERISTICS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Property</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">F</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">IF</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">T</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Sym</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Asym</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Irr</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Module</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE5_PROPERTY_CHARACTERISTICS.map((pc) => {
                        const moduleColors: Record<string, string> = {
                          core: "bg-blue-500/10 text-blue-400",
                          "pw-esg": "bg-green-500/10 text-green-400",
                          versioning: "bg-purple-500/10 text-purple-400",
                          temporal: "bg-amber-500/10 text-amber-400",
                        };
                        return (
                          <tr key={pc.property} data-testid={`phase5-char-${pc.property.replace("pw:", "")}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{pc.property}</td>
                            <td className="px-2 py-1.5 text-center">{pc.functional ? "\u2713" : ""}</td>
                            <td className="px-2 py-1.5 text-center">{pc.inverseFunctional ? "\u2713" : ""}</td>
                            <td className="px-2 py-1.5 text-center">{pc.transitive ? "\u2713" : ""}</td>
                            <td className="px-2 py-1.5 text-center">{pc.symmetric ? "\u2713" : ""}</td>
                            <td className="px-2 py-1.5 text-center">{pc.asymmetric ? "\u2713" : ""}</td>
                            <td className="px-2 py-1.5 text-center">{pc.irreflexive ? "\u2713" : ""}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${moduleColors[pc.module] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {pc.module}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase5-inverse-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Inverse Properties ({PHASE5_INVERSE_PROPERTIES.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">PropertyA</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">PropertyB</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">NewProperty</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Domain</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Range</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Module</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE5_INVERSE_PROPERTIES.map((ip) => {
                        const moduleColors: Record<string, string> = {
                          core: "bg-blue-500/10 text-blue-400",
                          "pw-esg": "bg-green-500/10 text-green-400",
                          versioning: "bg-purple-500/10 text-purple-400",
                          temporal: "bg-amber-500/10 text-amber-400",
                        };
                        return (
                          <tr key={`${ip.propertyA}-${ip.propertyB}`} data-testid={`phase5-inverse-${ip.propertyA.replace("pw:", "")}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{ip.propertyA}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{ip.propertyB}</td>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{ip.newProperty || "-"}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{ip.domain || "-"}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{ip.range || "-"}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${moduleColors[ip.module] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {ip.module}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase5-chains-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Network className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Property Chains ({PHASE5_PROPERTY_CHAINS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">#</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Inferred</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Links</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Domain</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Range</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Module</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE5_PROPERTY_CHAINS.map((chain) => {
                        const moduleColors: Record<string, string> = {
                          core: "bg-blue-500/10 text-blue-400",
                          "pw-esg": "bg-green-500/10 text-green-400",
                          versioning: "bg-purple-500/10 text-purple-400",
                          temporal: "bg-amber-500/10 text-amber-400",
                        };
                        return (
                          <tr key={chain.chainNumber} data-testid={`phase5-chain-${chain.chainNumber}`}>
                            <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">{chain.chainNumber}</td>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{chain.inferredProperty}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{chain.chainLinks.join(" \u2192 ")}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{chain.domain}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{chain.range}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${moduleColors[chain.module] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {chain.module}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase5-traversal-examples">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Agent Traversal Examples ({PHASE5_AGENT_TRAVERSAL_EXAMPLES.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE5_AGENT_TRAVERSAL_EXAMPLES.map((ex) => (
                    <div key={ex.exampleNumber} className="px-3 py-2" data-testid={`phase5-traversal-${ex.exampleNumber}`}>
                      <div className="text-xs font-semibold text-foreground/90 mb-1">
                        {ex.exampleNumber}. {ex.title}
                      </div>
                      <pre className="text-[11px] font-mono bg-background/50 border border-border/30 rounded-lg p-2 overflow-x-auto text-muted-foreground whitespace-pre-wrap">{ex.sparql}</pre>
                      <div className="text-[10px] text-muted-foreground/70 mt-1">{ex.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                const grouped = PHASE5_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE5_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE5_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase5-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase5-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Phase 6: Data Property Definitions, Facets & Validation */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase6-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase6Open(!phase6Open)} data-testid="btn-toggle-phase6">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Database className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 6: Data Property Definitions, Facets & Validation</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE6_CONSTRAINTS.length} constraints, {PHASE6_PHASE_SUMMARY.totalDataProperties} data properties
            </span>
            <span className="ml-auto">{phase6Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase6Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5" />
                    Data Properties
                  </div>
                  <p className="leading-relaxed">
                    {PHASE6_PHASE_SUMMARY.totalDataProperties} properties ({PHASE6_PHASE_SUMMARY.coreDataProperties} core + {PHASE6_PHASE_SUMMARY.versioningDataProperties} versioning + {PHASE6_PHASE_SUMMARY.temporalDataProperties} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Facet Restrictions
                  </div>
                  <p className="leading-relaxed">
                    {PHASE6_PHASE_SUMMARY.regexPatterns} regex + {PHASE6_PHASE_SUMMARY.numericRanges} numeric + {PHASE6_PHASE_SUMMARY.stringLengths} string length
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    Functional
                  </div>
                  <p className="leading-relaxed">
                    {PHASE6_PHASE_SUMMARY.functionalProperties} functional, {PHASE6_PHASE_SUMMARY.multiValuedProperties} multi-valued
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative
                  </div>
                  <p className="leading-relaxed">
                    Phase 0-5: 268 + Phase 6: {PHASE6_PHASE_SUMMARY.phase6Constraints} = {PHASE6_PHASE_SUMMARY.cumulativeConstraints} total
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase6-axiom-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Axiom Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-2 p-3">
                  {[
                    { label: "Data Properties", value: PHASE6_PHASE_SUMMARY.totalDataProperties },
                    { label: "Functional", value: PHASE6_PHASE_SUMMARY.functionalProperties },
                    { label: "Multi-Valued", value: PHASE6_PHASE_SUMMARY.multiValuedProperties },
                    { label: "Regex Patterns", value: PHASE6_PHASE_SUMMARY.regexPatterns },
                    { label: "Numeric Ranges", value: PHASE6_PHASE_SUMMARY.numericRanges },
                    { label: "String Lengths", value: PHASE6_PHASE_SUMMARY.stringLengths },
                    { label: "Intel. Layers", value: PHASE6_PHASE_SUMMARY.intelligenceLayers },
                    { label: "Phase 6 Constraints", value: PHASE6_PHASE_SUMMARY.phase6Constraints },
                    { label: "Cumulative", value: PHASE6_PHASE_SUMMARY.cumulativeConstraints },
                    { label: "Axiom Total", value: PHASE6_PHASE_SUMMARY.runningAxiomTotal },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase6-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase6-data-properties-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Data Properties ({PHASE6_DATA_PROPERTIES.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Property</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Domain</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Range</th>
                        <th className="text-center px-3 py-2 font-semibold text-muted-foreground">Functional</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Facets</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Layer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE6_DATA_PROPERTIES.map((dp) => {
                        const layerColors: Record<string, string> = {
                          core: "bg-blue-500/10 text-blue-400",
                          L1: "bg-red-500/10 text-red-400",
                          L2A: "bg-amber-500/10 text-amber-400",
                          L2B: "bg-blue-500/10 text-blue-400",
                          L2C: "bg-cyan-500/10 text-cyan-400",
                          L3: "bg-pink-500/10 text-pink-400",
                          L5: "bg-pink-500/10 text-pink-400",
                          L6: "bg-emerald-500/10 text-emerald-400",
                          versioning: "bg-purple-500/10 text-purple-400",
                          temporal: "bg-amber-500/10 text-amber-400",
                        };
                        return (
                          <tr key={dp.property} data-testid={`phase6-dp-${dp.property.replace("pw:", "")}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80">{dp.property}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{dp.domain}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{dp.range}</td>
                            <td className="px-3 py-1.5 text-center">{dp.functional ? "\u2713" : ""}</td>
                            <td className="px-3 py-1.5 text-muted-foreground text-[10px]">{dp.facets || "-"}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${layerColors[dp.layer] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {dp.layer}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {PHASE6_FACET_SUMMARY && PHASE6_FACET_SUMMARY.length > 0 && (
                <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase6-facet-summary">
                  <div className="flex items-center gap-2 p-3 bg-background/40">
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold text-sm">Facet Summary</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border/30 bg-background/30">
                          <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Facet Type</th>
                          <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                          <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Examples</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/20">
                        {PHASE6_FACET_SUMMARY.map((fs) => (
                          <tr key={fs.facetType} data-testid={`phase6-facet-${fs.facetType.replace(/\s+/g, "-").toLowerCase()}`}>
                            <td className="px-3 py-1.5 font-semibold text-foreground/90">{fs.facetType}</td>
                            <td className="px-3 py-1.5 text-right font-bold text-foreground">{fs.count}</td>
                            <td className="px-3 py-1.5 text-muted-foreground">{fs.examples}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(() => {
                const grouped = PHASE6_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE6_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE6_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase6-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase6-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase7-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase7Open(!phase7Open)} data-testid="btn-toggle-phase7">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 7: Named Individuals & ABox Assertions</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE7_CONSTRAINTS.length} constraints, {PHASE7_PHASE_SUMMARY.totalNamedIndividuals} individuals
            </span>
            <span className="ml-auto">{phase7Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase7Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    Named Individuals
                  </div>
                  <p className="leading-relaxed">
                    {PHASE7_PHASE_SUMMARY.totalNamedIndividuals} individuals ({PHASE7_PHASE_SUMMARY.coreNamedIndividuals} core + {PHASE7_PHASE_SUMMARY.versioningNamedIndividuals} versioning + {PHASE7_PHASE_SUMMARY.temporalNamedIndividuals} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    ABox Assertions
                  </div>
                  <p className="leading-relaxed">
                    ~{PHASE7_PHASE_SUMMARY.totalABoxAssertions} assertions ({PHASE7_PHASE_SUMMARY.coreABoxAssertions} core + {PHASE7_PHASE_SUMMARY.versioningABoxAssertions} versioning + {PHASE7_PHASE_SUMMARY.temporalABoxAssertions} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" />
                    Reasoner Inferred
                  </div>
                  <p className="leading-relaxed">
                    ~{PHASE7_PHASE_SUMMARY.reasonerInferredTriples} inferred triples ({PHASE7_PHASE_SUMMARY.coreReasonerInferred} core + {PHASE7_PHASE_SUMMARY.versioningReasonerInferred} ver + {PHASE7_PHASE_SUMMARY.temporalReasonerInferred} tmp)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative
                  </div>
                  <p className="leading-relaxed">
                    Phase 0-6: 313 + Phase 7: {PHASE7_PHASE_SUMMARY.phase7Constraints} = {PHASE7_PHASE_SUMMARY.cumulativeConstraints} total
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase7-axiom-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Phase Summary Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-2 p-3">
                  {[
                    { label: "Individuals", value: PHASE7_PHASE_SUMMARY.totalNamedIndividuals },
                    { label: "Core", value: PHASE7_PHASE_SUMMARY.coreNamedIndividuals },
                    { label: "Versioning", value: PHASE7_PHASE_SUMMARY.versioningNamedIndividuals },
                    { label: "Temporal", value: PHASE7_PHASE_SUMMARY.temporalNamedIndividuals },
                    { label: "ABox Total", value: PHASE7_PHASE_SUMMARY.totalABoxAssertions },
                    { label: "Inferred", value: PHASE7_PHASE_SUMMARY.reasonerInferredTriples },
                    { label: "ESG", value: PHASE7_PHASE_SUMMARY.esgIndividuals },
                    { label: "Phase 7 Cnstr", value: PHASE7_PHASE_SUMMARY.phase7Constraints },
                    { label: "Cumulative", value: PHASE7_PHASE_SUMMARY.cumulativeConstraints },
                    { label: "Axiom Total", value: PHASE7_PHASE_SUMMARY.runningAxiomTotal },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase7-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase7-individuals-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Named Individuals ({PHASE7_NAMED_INDIVIDUALS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">IRI</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Class</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Label</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Section</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Data Properties</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Object Links</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE7_NAMED_INDIVIDUALS.map((ind) => {
                        const sectionColors: Record<string, string> = {
                          "Brands": "bg-amber-500/10 text-amber-400",
                          "Products & Modules": "bg-blue-500/10 text-blue-400",
                          "Industries": "bg-cyan-500/10 text-cyan-400",
                          "Companies": "bg-emerald-500/10 text-emerald-400",
                          "Contacts & Profiles": "bg-pink-500/10 text-pink-400",
                          "ICP, Segments & Personas": "bg-violet-500/10 text-violet-400",
                          "Demo Tracks": "bg-orange-500/10 text-orange-400",
                          "Deals & Interactions": "bg-red-500/10 text-red-400",
                          "Campaigns & Sequences": "bg-indigo-500/10 text-indigo-400",
                          "Engagement & Scores": "bg-teal-500/10 text-teal-400",
                          "ESG": "bg-emerald-500/10 text-emerald-400",
                          "Versioning": "bg-purple-500/10 text-purple-400",
                          "Temporal": "bg-amber-500/10 text-amber-400",
                        };
                        return (
                          <tr key={ind.iri} data-testid={`phase7-ind-${ind.iri.replace(/[:.]/g, "-")}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80 text-[11px]">{ind.iri}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{ind.classType}</td>
                            <td className="px-3 py-1.5 text-foreground/90">{ind.label}</td>
                            <td className="px-3 py-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${sectionColors[ind.section] ?? "bg-gray-500/10 text-gray-400"}`}>
                                {ind.section}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-muted-foreground text-[10px] max-w-[200px] truncate">{ind.properties || "-"}</td>
                            <td className="px-3 py-1.5 text-muted-foreground text-[10px] max-w-[180px] truncate">{ind.links || "-"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase7-link-assertions-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Link Assertions ({PHASE7_LINK_ASSERTIONS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Subject</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Predicate</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Object</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Section</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE7_LINK_ASSERTIONS.map((la, i) => (
                        <tr key={`${la.subject}-${la.predicate}-${i}`} data-testid={`phase7-link-${i}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80 text-[11px]">{la.subject}</td>
                          <td className="px-3 py-1.5 font-mono text-foreground/80 text-[11px]">{la.predicate}</td>
                          <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{la.object}</td>
                          <td className="px-3 py-1.5 text-muted-foreground text-[10px]">{la.section}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase7-reasoner-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Reasoner Inference Verification ({PHASE7_REASONER_INFERENCES.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Inferred Triple</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Via Chain / Axiom</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Phase</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE7_REASONER_INFERENCES.map((ri, i) => (
                        <tr key={i} data-testid={`phase7-inference-${i}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80 text-[11px]">{ri.inferredTriple}</td>
                          <td className="px-3 py-1.5 text-muted-foreground text-[11px]">{ri.viaChainAxiom}</td>
                          <td className="px-3 py-1.5 text-muted-foreground text-[10px]">{ri.phase}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase7-abox-stats-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">ABox Statistics ({PHASE7_ABOX_STATISTICS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Category</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Section</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE7_ABOX_STATISTICS.map((stat) => (
                        <tr key={stat.category} data-testid={`phase7-abox-${stat.category.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                          <td className="px-3 py-1.5 text-foreground/90">{stat.category}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{stat.count}</td>
                          <td className="px-3 py-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                              stat.section === "Core" ? "bg-blue-500/10 text-blue-400" :
                              stat.section === "ESG" ? "bg-emerald-500/10 text-emerald-400" :
                              stat.section === "Versioning" ? "bg-purple-500/10 text-purple-400" :
                              stat.section === "Temporal" ? "bg-amber-500/10 text-amber-400" :
                              "bg-primary/10 text-primary"
                            }`}>
                              {stat.section}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {(() => {
                const grouped = PHASE7_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE7_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE7_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase7-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase7-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase8-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase8Open(!phase8Open)} data-testid="btn-toggle-phase8">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 8: SWRL Rules & Inference Patterns</h2>
            <span className="ml-1 text-xs text-muted-foreground">
              {PHASE8_CONSTRAINTS.length} constraints, {PHASE8_PHASE_SUMMARY.totalSwrlRules} SWRL rules
            </span>
            <span className="ml-auto">{phase8Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase8Open && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    SWRL Rules
                  </div>
                  <p className="leading-relaxed">
                    {PHASE8_PHASE_SUMMARY.totalSwrlRules} rules ({PHASE8_PHASE_SUMMARY.coreRules} core + {PHASE8_PHASE_SUMMARY.esgRules} ESG + {PHASE8_PHASE_SUMMARY.versioningRules} versioning + {PHASE8_PHASE_SUMMARY.temporalRules} temporal)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Inferred Flags
                  </div>
                  <p className="leading-relaxed">
                    {PHASE8_PHASE_SUMMARY.inferredFlagProperties} inferred-flag data properties across {PHASE8_PHASE_SUMMARY.ruleCategories} categories
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Priority Groups
                  </div>
                  <p className="leading-relaxed">
                    {PHASE8_PHASE_SUMMARY.priorityGroups} groups (P0-P4), {PHASE8_PHASE_SUMMARY.newAxioms} new axioms
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/40 border border-border/50">
                  <div className="font-semibold text-foreground/90 mb-1 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    Cumulative
                  </div>
                  <p className="leading-relaxed">
                    Phase 0-7: 358 + Phase 8: {PHASE8_PHASE_SUMMARY.phase8Constraints} = {PHASE8_PHASE_SUMMARY.cumulativeConstraints} total
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase8-axiom-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Phase Summary Statistics</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 p-3">
                  {[
                    { label: "SWRL Rules", value: PHASE8_PHASE_SUMMARY.totalSwrlRules },
                    { label: "Categories", value: PHASE8_PHASE_SUMMARY.ruleCategories },
                    { label: "Inferred Flags", value: PHASE8_PHASE_SUMMARY.inferredFlagProperties },
                    { label: "Priority Groups", value: PHASE8_PHASE_SUMMARY.priorityGroups },
                    { label: "New Axioms", value: PHASE8_PHASE_SUMMARY.newAxioms },
                    { label: "Phase 8 Cnstr", value: PHASE8_PHASE_SUMMARY.phase8Constraints },
                    { label: "Cumulative", value: PHASE8_PHASE_SUMMARY.cumulativeConstraints },
                    { label: "Axiom Total", value: PHASE8_PHASE_SUMMARY.runningAxiomTotal },
                  ].map((stat) => (
                    <div key={stat.label} className="p-2 rounded-lg bg-background/30 border border-border/30 text-center" data-testid={`phase8-stat-${stat.label.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="text-lg font-bold text-foreground">{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase8-swrl-rules-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">SWRL Rules (47 rules, 60 with variants)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">ID</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Name</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Step</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Category</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Priority</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Logic</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE8_SWRL_RULES.map((rule) => (
                        <>
                          <tr key={rule.id} data-testid={`phase8-rule-${rule.id}`}>
                            <td className="px-3 py-1.5 font-mono text-primary/80 whitespace-nowrap">{rule.id}</td>
                            <td className="px-3 py-1.5 text-foreground/90">{rule.name}</td>
                            <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{rule.step}</td>
                            <td className="px-3 py-1.5 text-muted-foreground">{rule.category}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground whitespace-nowrap">{rule.priority}</td>
                            <td className="px-3 py-1.5 font-mono text-muted-foreground text-[10px] max-w-[300px]">
                              {rule.logic.length > 80 ? rule.logic.slice(0, 80) + "..." : rule.logic}
                            </td>
                          </tr>
                          {rule.variants && rule.variants.map((v) => (
                            <tr key={v.id} className="bg-background/20" data-testid={`phase8-rule-variant-${v.id}`}>
                              <td className="px-3 py-1 pl-6 font-mono text-primary/60 whitespace-nowrap text-[10px]">{v.id}</td>
                              <td className="px-3 py-1 text-muted-foreground text-[10px]" colSpan={2}>{v.label}</td>
                              <td className="px-3 py-1" colSpan={3}>
                                <span className="font-mono text-muted-foreground/70 text-[10px]">
                                  {v.logic.length > 80 ? v.logic.slice(0, 80) + "..." : v.logic}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase8-priority-groups-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Rule Execution Priority Groups</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Priority</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Label</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Trigger</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Rule Group</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Rule IDs</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Agent Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE8_RULE_PRIORITY_GROUPS.map((pg) => (
                        <tr key={pg.priority} data-testid={`phase8-priority-${pg.priority}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80 whitespace-nowrap">{pg.priority}</td>
                          <td className="px-3 py-1.5 text-foreground/90">{pg.label}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{pg.trigger}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{pg.ruleGroup}</td>
                          <td className="px-3 py-1.5 font-mono text-muted-foreground text-[10px]">{pg.ruleIds}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{pg.agentAction}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase8-inferred-flags-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Inferred-Flag Data Properties ({PHASE8_INFERRED_FLAGS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Property</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Layer</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Produced By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE8_INFERRED_FLAGS.map((flag) => (
                        <tr key={flag.property} data-testid={`phase8-flag-${flag.property.replace("pw:", "")}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{flag.property}</td>
                          <td className="px-3 py-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                              flag.layer === "Core" ? "bg-blue-500/10 text-blue-400" :
                              flag.layer === "ESG" ? "bg-emerald-500/10 text-emerald-400" :
                              flag.layer === "Versioning" ? "bg-purple-500/10 text-purple-400" :
                              flag.layer === "Temporal" ? "bg-amber-500/10 text-amber-400" :
                              "bg-primary/10 text-primary"
                            }`}>
                              {flag.layer}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 text-muted-foreground">{flag.producedByRule}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase8-rule-stats-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Rule Statistics (v1.3)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Category</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE8_RULE_STATISTICS.map((stat) => (
                        <tr key={stat.category} data-testid={`phase8-rulestat-${stat.category.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                          <td className="px-3 py-1.5 text-foreground/90">{stat.category}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{stat.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {(() => {
                const grouped = PHASE8_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE8_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE8_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase8-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase8-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase9-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase9Open(!phase9Open)} data-testid="btn-toggle-phase9">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 9: Competency Questions & SPARQL Validation</h2>
            <span className="ml-2 text-xs text-muted-foreground">
              {PHASE9_CONSTRAINTS.length} constraints, {PHASE9_PHASE_SUMMARY.totalCompetencyQuestions} CQs
            </span>
            <span className="ml-auto">{phase9Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase9Open && (
            <div className="space-y-3 mt-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Competency Questions</div>
                  <div className="font-bold text-foreground mt-0.5">
                    {PHASE9_PHASE_SUMMARY.totalCompetencyQuestions} ({PHASE9_PHASE_SUMMARY.originalCqs} original + {PHASE9_PHASE_SUMMARY.versioningCqs} versioning + {PHASE9_PHASE_SUMMARY.temporalCqs} temporal)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">CQ Categories</div>
                  <div className="font-bold text-foreground mt-0.5">{PHASE9_PHASE_SUMMARY.cqCategories} intelligence categories</div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Property Chains Tested</div>
                  <div className="font-bold text-foreground mt-0.5">
                    {PHASE9_PHASE_SUMMARY.propertyChainsTested} ({PHASE9_PHASE_SUMMARY.originalChains} original + {PHASE9_PHASE_SUMMARY.versioningChains} versioning + {PHASE9_PHASE_SUMMARY.temporalChains} temporal)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Cumulative Constraints</div>
                  <div className="font-bold text-foreground mt-0.5">
                    Phase 0-8: 403 + Phase 9: {PHASE9_PHASE_SUMMARY.phase9Constraints} = {PHASE9_PHASE_SUMMARY.cumulativeConstraints} total
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase9-summary-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Phase Summary</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-2 text-xs">
                  {[
                    { label: "Total CQs", value: PHASE9_PHASE_SUMMARY.totalCompetencyQuestions },
                    { label: "Categories", value: PHASE9_PHASE_SUMMARY.cqCategories },
                    { label: "Chains Tested", value: PHASE9_PHASE_SUMMARY.propertyChainsTested },
                    { label: "New Axioms", value: PHASE9_PHASE_SUMMARY.newAxioms },
                    { label: "Phase 9 Cnstr", value: PHASE9_PHASE_SUMMARY.phase9Constraints },
                    { label: "Cumulative", value: PHASE9_PHASE_SUMMARY.cumulativeConstraints },
                    { label: "Axiom Total", value: PHASE9_PHASE_SUMMARY.runningAxiomTotal },
                  ].map((s) => (
                    <div key={s.label} className="p-1.5 rounded bg-background/30 text-center">
                      <div className="text-muted-foreground text-[10px]">{s.label}</div>
                      <div className="font-bold text-foreground">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase9-validation-summary-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Validation Summary ({PHASE9_VALIDATION_SUMMARY.length} categories)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Category</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">CQ Range</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Phases Validated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE9_VALIDATION_SUMMARY.map((vs) => (
                        <tr key={vs.category} className={vs.category.startsWith("Total") ? "bg-primary/5 font-semibold" : ""} data-testid={`phase9-val-${vs.category.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                          <td className="px-3 py-1.5 text-foreground/90">{vs.category}</td>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{vs.cqRange}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{vs.count}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{vs.phasesValidated}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase9-chain-tests-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Property Chain Coverage ({PHASE9_CHAIN_TESTS.length} chains)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Chain ID</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Chain Name</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Tested By CQ</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE9_CHAIN_TESTS.map((ct) => (
                        <tr key={ct.chainId} data-testid={`phase9-chain-${ct.chainId.replace(/\s+/g, "-").toLowerCase()}`}>
                          <td className="px-3 py-1.5 font-mono text-primary/80 whitespace-nowrap">{ct.chainId}</td>
                          <td className="px-3 py-1.5 font-mono text-foreground/90">{ct.chainName}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{ct.testedByCq}</td>
                          <td className="px-3 py-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                              ct.status === "pass" ? "bg-emerald-500/10 text-emerald-400" :
                              ct.status === "structure_only" ? "bg-amber-500/10 text-amber-400" :
                              "bg-red-500/10 text-red-400"
                            }`}>
                              {ct.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {(() => {
                const categories = Array.from(new Set(PHASE9_COMPETENCY_QUESTIONS.map(q => q.category)));
                return categories.map((cat) => {
                  const cqs = PHASE9_COMPETENCY_QUESTIONS.filter(q => q.category === cat);
                  return (
                    <div key={cat} className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid={`phase9-cq-group-${cat.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Search className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{cat} ({cqs.length} CQs)</span>
                      </div>
                      <div className="divide-y divide-border/20">
                        {cqs.map((cq) => (
                          <div key={cq.cqId} className="px-3 py-2" data-testid={`phase9-cq-${cq.cqId}`}>
                            <div className="flex items-start gap-2">
                              <span className="font-mono text-primary/80 whitespace-nowrap text-xs min-w-[50px]">{cq.cqId}</span>
                              <div className="flex-1">
                                <div className="text-xs text-foreground/90 font-medium">{cq.question}</div>
                                <div className="mt-1 p-2 rounded bg-background/30 font-mono text-[10px] text-muted-foreground/80 whitespace-pre-wrap max-h-24 overflow-y-auto">{cq.sparql}</div>
                                <div className="mt-1 text-[10px] text-muted-foreground">
                                  <span className="text-emerald-400/80">Expected:</span> {cq.expectedResult}
                                </div>
                                <div className="text-[10px] text-muted-foreground/60">Phases: {cq.phasesExercised}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}

              {(() => {
                const grouped = PHASE9_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE9_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE9_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase9-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase9-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-phase10-constraints">
          <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setPhase10Open(!phase10Open)} data-testid="btn-toggle-phase10">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Rocket className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Phase 10: Deployment, Governance & Evolution Plan</h2>
            <span className="ml-2 text-xs text-muted-foreground">
              {PHASE10_CONSTRAINTS.length} constraints, {PHASE10_PHASE_SUMMARY.shaclShapes} SHACL shapes
            </span>
            <span className="ml-auto">{phase10Open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
          </div>

          {phase10Open && (
            <div className="space-y-3 mt-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Architecture Layers</div>
                  <div className="font-bold text-foreground mt-0.5">{PHASE10_PHASE_SUMMARY.architectureLayers} layers</div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">SHACL Shapes</div>
                  <div className="font-bold text-foreground mt-0.5">{PHASE10_PHASE_SUMMARY.shaclShapes} ({PHASE10_PHASE_SUMMARY.shaclShapeBreakdown})</div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Monitoring Metrics</div>
                  <div className="font-bold text-foreground mt-0.5">{PHASE10_PHASE_SUMMARY.monitoringMetrics} metrics</div>
                </div>
                <div className="p-2 rounded-lg bg-background/40 border border-border/30">
                  <div className="text-muted-foreground">Cumulative Constraints</div>
                  <div className="font-bold text-foreground mt-0.5">{PHASE10_PHASE_SUMMARY.cumulativeConstraints} (v1.3)</div>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-summary-stats">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Phase Summary</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-2 text-xs">
                  {[
                    { label: "Arch Layers", value: PHASE10_PHASE_SUMMARY.architectureLayers },
                    { label: "Infra Components", value: PHASE10_PHASE_SUMMARY.infraComponents },
                    { label: "SHACL Shapes", value: PHASE10_PHASE_SUMMARY.shaclShapes },
                    { label: "Version History", value: PHASE10_PHASE_SUMMARY.versionHistoryEntries },
                    { label: "RACI Activities", value: PHASE10_PHASE_SUMMARY.raciActivities },
                    { label: "Gov Principles", value: PHASE10_PHASE_SUMMARY.governancePrinciples },
                    { label: "Metrics", value: PHASE10_PHASE_SUMMARY.monitoringMetrics },
                    { label: "Migration Phases", value: PHASE10_PHASE_SUMMARY.migrationPhases },
                    { label: "Roadmap", value: PHASE10_PHASE_SUMMARY.roadmapMilestones },
                    { label: "Phase 10 Cnstr", value: PHASE10_PHASE_SUMMARY.phase10Constraints },
                    { label: "Cumulative", value: PHASE10_PHASE_SUMMARY.cumulativeConstraints },
                    { label: "Axiom Total", value: PHASE10_PHASE_SUMMARY.grandTotalAxioms },
                  ].map((s) => (
                    <div key={s.label} className="p-1.5 rounded bg-background/30 text-center">
                      <div className="text-muted-foreground text-[10px]">{s.label}</div>
                      <div className="font-bold text-foreground">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-architecture-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Deployment Architecture ({PHASE10_ARCHITECTURE_LAYERS.length} layers)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Layer</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Components</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_ARCHITECTURE_LAYERS.map((l) => (
                        <tr key={l.layerName} data-testid={`phase10-arch-${l.layerName.replace(/\s+/g, "-").toLowerCase()}`}>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{l.layerName}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{l.components.join(", ")}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{l.componentCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-versioning-arch-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Versioning Architecture Extension ({PHASE10_VERSIONING_ARCHITECTURE.length} components)</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE10_VERSIONING_ARCHITECTURE.map((c) => (
                    <div key={c.component} className="px-3 py-2 text-xs" data-testid={`phase10-ver-arch-${c.component.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                      <div className="font-medium text-foreground/90">{c.component}</div>
                      <div className="text-muted-foreground/70 text-[10px] mt-0.5">{c.architectureLayer}</div>
                      <div className="text-muted-foreground mt-1">{c.purpose}</div>
                      <div className="text-primary/60 text-[10px] mt-0.5 font-mono">{c.keyClassesRules}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-temporal-arch-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Temporal Architecture Extension ({PHASE10_TEMPORAL_ARCHITECTURE.length} components)</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE10_TEMPORAL_ARCHITECTURE.map((c) => (
                    <div key={c.component} className="px-3 py-2 text-xs" data-testid={`phase10-tmp-arch-${c.component.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                      <div className="font-medium text-foreground/90">{c.component}</div>
                      <div className="text-muted-foreground/70 text-[10px] mt-0.5">{c.architectureLayer}</div>
                      <div className="text-muted-foreground mt-1">{c.purpose}</div>
                      <div className="text-primary/60 text-[10px] mt-0.5 font-mono">{c.keyClassesRules}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-infra-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Server className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Infrastructure Stack ({PHASE10_INFRA_STACK.length} components)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Component</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Technology</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Purpose</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Hosting</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_INFRA_STACK.map((i) => (
                        <tr key={i.component} data-testid={`phase10-infra-${i.component.replace(/\s+/g, "-").toLowerCase().slice(0, 25)}`}>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{i.component}</td>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{i.technology}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{i.purpose}</td>
                          <td className="px-3 py-1.5 text-muted-foreground/70">{i.hosting}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-shacl-shapes-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">SHACL Validation Shapes ({PHASE10_SHACL_SHAPES.length} shapes)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Shape</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Target Class</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Properties</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_SHACL_SHAPES.map((s) => (
                        <tr key={s.shapeName} data-testid={`phase10-shacl-${s.shapeName.toLowerCase()}`}>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{s.shapeName}</td>
                          <td className="px-3 py-1.5 font-mono text-primary/80">{s.targetClass}</td>
                          <td className="px-3 py-1.5 text-right font-bold text-foreground">{s.propertyCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-raci-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">RACI Governance Matrix ({PHASE10_RACI.length} activities)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Activity</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Steward</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Dev</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">POD</th>
                        <th className="text-center px-2 py-2 font-semibold text-muted-foreground">Central</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_RACI.map((r) => (
                        <tr key={r.activity} data-testid={`phase10-raci-${r.activity.replace(/\s+/g, "-").toLowerCase().slice(0, 30)}`}>
                          <td className="px-3 py-1.5 text-foreground/90">{r.activity}</td>
                          <td className={`px-2 py-1.5 text-center font-bold ${r.ontologySteward === "A" ? "text-primary" : r.ontologySteward === "R" ? "text-foreground" : "text-muted-foreground/50"}`}>{r.ontologySteward}</td>
                          <td className={`px-2 py-1.5 text-center font-bold ${r.skunkworksDev === "A" ? "text-primary" : r.skunkworksDev === "R" ? "text-foreground" : "text-muted-foreground/50"}`}>{r.skunkworksDev}</td>
                          <td className={`px-2 py-1.5 text-center font-bold ${r.podLeader === "A" ? "text-primary" : r.podLeader === "R" ? "text-foreground" : "text-muted-foreground/50"}`}>{r.podLeader}</td>
                          <td className={`px-2 py-1.5 text-center font-bold ${r.centralIntelligence === "A" ? "text-primary" : r.centralIntelligence === "R" ? "text-foreground" : "text-muted-foreground/50"}`}>{r.centralIntelligence}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-governance-principles">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Scale className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Governance Principles ({PHASE10_GOVERNANCE_PRINCIPLES.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE10_GOVERNANCE_PRINCIPLES.map((p) => (
                    <div key={p.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase10-gov-${p.id}`}>
                      <span className="font-mono text-primary/80 whitespace-nowrap">#{p.id}</span>
                      <span className="text-muted-foreground">{p.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-monitoring-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Monitoring Metrics ({PHASE10_MONITORING_METRICS.length})</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Metric</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Target</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Alert</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_MONITORING_METRICS.map((m) => (
                        <tr key={m.metricName} data-testid={`phase10-metric-${m.metricName.replace(/\s+/g, "-").toLowerCase().slice(0, 25)}`}>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{m.metricName}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{m.target}</td>
                          <td className="px-3 py-1.5 text-destructive/80">{m.alertThreshold}</td>
                          <td className="px-3 py-1.5 font-mono text-primary/60 text-[10px]">{m.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-migration-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Migration Plan ({PHASE10_MIGRATION_PHASES.length} phases)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Phase</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Name</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Timeline</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Activities</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Success Criteria</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_MIGRATION_PHASES.map((p) => (
                        <tr key={p.phaseId} data-testid={`phase10-migration-${p.phaseId.toLowerCase()}`}>
                          <td className="px-3 py-1.5 font-mono font-bold text-primary/80">{p.phaseId}</td>
                          <td className="px-3 py-1.5 font-medium text-foreground/90">{p.phaseName}</td>
                          <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{p.timeline}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{p.activities}</td>
                          <td className="px-3 py-1.5 text-muted-foreground/70">{p.successCriteria}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-roadmap-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Milestone className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Evolution Roadmap ({PHASE10_ROADMAP_MILESTONES.length} milestones)</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE10_ROADMAP_MILESTONES.map((m) => (
                    <div key={m.version} className="px-3 py-2 text-xs" data-testid={`phase10-roadmap-${m.version.replace(/\./g, "-")}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-primary/80">{m.version}</span>
                        <span className="text-muted-foreground/60">{m.targetDate}</span>
                      </div>
                      <div className="text-muted-foreground mt-1">{m.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-version-history-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <History className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Version History ({PHASE10_VERSION_HISTORY.length} releases)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Version</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Date</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_VERSION_HISTORY.map((v) => (
                        <tr key={v.version} data-testid={`phase10-version-${v.version.replace(/\./g, "-")}`}>
                          <td className="px-3 py-1.5 font-mono font-bold text-primary/80">{v.version}</td>
                          <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{v.releaseDate}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{v.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-final-summary-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Final Ontology Summary ({PHASE10_FINAL_SUMMARY.length} phases)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30 bg-background/30">
                        <th className="text-center px-3 py-2 font-semibold text-muted-foreground">Phase</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Deliverable</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Key Counts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {PHASE10_FINAL_SUMMARY.map((s) => (
                        <tr key={s.phaseNumber} className={s.phaseNumber === 10 ? "bg-primary/5 font-semibold" : ""} data-testid={`phase10-summary-phase-${s.phaseNumber}`}>
                          <td className="px-3 py-1.5 text-center font-mono font-bold text-primary/80">{s.phaseNumber}</td>
                          <td className="px-3 py-1.5 text-foreground/90">{s.deliverable}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{s.keyCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden mb-3" data-testid="phase10-axiom-categories-table">
                <div className="flex items-center gap-2 p-3 bg-background/40">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Cumulative Axiom Categories ({PHASE10_AXIOM_CATEGORIES.length})</span>
                </div>
                <div className="divide-y divide-border/30">
                  {PHASE10_AXIOM_CATEGORIES.map((a) => (
                    <div key={a.categoryName} className={`flex items-center justify-between px-3 py-1.5 text-xs ${a.categoryName === "Grand total axioms/assertions" ? "bg-primary/5 font-semibold" : ""}`} data-testid={`phase10-axiom-${a.categoryName.replace(/\s+/g, "-").toLowerCase().slice(0, 25)}`}>
                      <span className="text-foreground/90">{a.categoryName}</span>
                      <span className="font-mono text-primary/80">{a.countValue}</span>
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                const grouped = PHASE10_CONSTRAINTS.reduce((acc, c) => {
                  if (!acc[c.perspective]) acc[c.perspective] = [];
                  acc[c.perspective].push(c);
                  return acc;
                }, {} as Record<string, typeof PHASE10_CONSTRAINTS>);

                const icons: Record<string, typeof Database> = {
                  "Internet Research": Globe,
                  "PMF Qualification": Target,
                  "Segmentation": Users,
                  "Campaigns": Megaphone,
                  "CRM Activity": Building2,
                  "Statement Versioning": GitBranch,
                  "Temporal Reasoning": Clock,
                };

                return Object.entries(grouped).map(([perspective, constraints]) => {
                  const Icon = icons[perspective] ?? Database;
                  const summary = PHASE10_CONSTRAINT_SUMMARY[perspective];
                  return (
                    <div key={perspective} className="rounded-xl border border-border/50 overflow-hidden" data-testid={`phase10-constraint-group-${perspective.replace(/\s+/g, "-").toLowerCase()}`}>
                      <div className="flex items-center gap-2 p-3 bg-background/40">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold text-sm">{perspective}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{constraints.length} constraints</span>
                      </div>
                      {summary && (
                        <div className="px-3 py-1.5 text-[10px] text-muted-foreground/70 bg-background/20 border-b border-border/20">
                          {summary.enforcement}
                        </div>
                      )}
                      <div className="divide-y divide-border/30">
                        {constraints.map((c) => (
                          <div key={c.id} className="flex items-start gap-3 px-3 py-2 text-xs" data-testid={`phase10-constraint-${c.id}`}>
                            <span className="font-mono text-primary/80 whitespace-nowrap min-w-[110px]">{c.id}</span>
                            <span className="flex-1 text-muted-foreground">{c.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground/60 whitespace-nowrap">{c.constraintType}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Section 2: How the Ontology Works */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-how-it-works">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Layers className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">How the Ontology Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">6 Information Layers</div>
              <p className="leading-relaxed">
                Intelligence flows upward: Market Context (L1) &rarr; Company/Product/Sales Intelligence (L2) &rarr; Person Intelligence (L3) &rarr; Convergence & Targeting (L4) &rarr; CRM Action (L5). ESG (L6) enriches L2 and L4.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">118 OWL Classes</div>
              <p className="leading-relaxed">
                Classes span market analysis, company firmographics, person profiling, product hierarchy, sales interactions, PMF targeting, CRM execution, and ESG sustainability.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">180 Property Axioms</div>
              <p className="leading-relaxed">
                113 object properties and 67 data properties with formal domain, range, and XSD type constraints define how nodes connect within and across layers.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Layer Architecture */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-layers">
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <Network className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Layer Architecture</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            {LAYERS.length} layers with {totalTypes} node types. Click any layer to explore its classes. Colors match the graph visualization.
          </p>
          <div className="space-y-2">
            {LAYERS.map((l, i) => (
              <LayerSection key={l.name} layer={l} defaultOpen={i === 0} />
            ))}
          </div>
        </div>

        {/* Section 4: Cross-Layer Links */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-cross-layer-links">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <ArrowRight className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Cross-Layer Links</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            {CROSS_LAYER_LINKS.length} inter-layer connections define how intelligence flows between layers.
          </p>
          <div className="space-y-2">
            {CROSS_LAYER_LINKS.map((link, i) => (
              <div
                key={i}
                className="flex items-start gap-3 py-2.5 px-3 rounded-lg bg-background/30"
                data-testid={`link-${link.from}-${link.to}`}
              >
                <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                  <span className="text-xs font-semibold text-foreground/80">{link.from}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-semibold text-foreground/80">{link.to}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground leading-relaxed">{link.desc}</p>
                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {link.predicates.map((p) => (
                      <code
                        key={p}
                        className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-medium"
                      >
                        {p}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Relationship Predicates */}
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-predicates">
          <button
            className="w-full flex items-center justify-between gap-2 text-left"
            onClick={() => setShowPredicates(!showPredicates)}
            data-testid="btn-toggle-predicates"
          >
            <div>
              <h2 className="text-lg font-semibold">Relationship Predicates</h2>
              <p className="text-xs text-muted-foreground">
                {ONTOLOGY_PREDICATES.length} named predicates define how nodes connect in the knowledge graph.
              </p>
            </div>
            <div className="shrink-0 text-muted-foreground">
              {showPredicates ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </div>
          </button>

          {showPredicates && (
            <div className="mt-4 space-y-4">
              {PREDICATE_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="text-xs font-semibold text-foreground/70 mb-2">{group.label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.predicates.map((p) => (
                      <code
                        key={p}
                        className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[11px] font-medium"
                        data-testid={`predicate-${p}`}
                      >
                        {p}
                      </code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Document Editor (kept as-is) */}
        {showEditor && (
          <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-editor">
            <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
              <div>
                <h2 className="text-lg font-semibold">Ontology Document Editor</h2>
                <p className="text-xs text-muted-foreground">
                  {existing
                    ? `Currently loaded: "${existing.title}". Upload or paste a new version to replace it.`
                    : "No ontology document loaded yet. Upload or paste your OWL/TTL text."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  className="rounded-xl"
                  onClick={() => ontology.refetch()}
                  data-testid="btn-ontology-refresh"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,.md,.ttl,.owl,.rdf,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    setRawText(text);
                    setSourceFilename(file.name);
                    toast({ title: "Loaded", description: `Imported ${file.name} into editor.` });
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  data-testid="input-ontology-file"
                />
                <Button
                  className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20"
                  onClick={() => fileRef.current?.click()}
                  data-testid="btn-ontology-upload"
                >
                  <FileUp className="h-4 w-4" />
                  Upload
                </Button>
              </div>
            </div>

            {ontology.isLoading ? (
              <LoadingScreen label="Checking ontology status..." data-testid="loading-ontology" />
            ) : ontology.error ? (
              <EmptyState
                icon={TriangleAlert}
                title="Failed to load ontology"
                description={(ontology.error as Error).message}
                actions={
                  <Button className="rounded-xl" onClick={() => ontology.refetch()} data-testid="btn-ontology-retry">
                    Retry
                  </Button>
                }
                data-testid="err-ontology"
              />
            ) : (
              <div className="grid grid-cols-1 gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ontology title"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                    data-testid="input-ontology-title"
                  />
                  <Input
                    value={sourceFilename}
                    onChange={(e) => setSourceFilename(e.target.value)}
                    placeholder="Source filename (optional)"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
                    data-testid="input-ontology-filename"
                  />
                </div>
                <Textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste OWL/TTL ontology raw text here..."
                  className="min-h-[280px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60 font-mono text-xs"
                  data-testid="input-ontology-raw"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-[11px] text-muted-foreground">
                    Accepts .ttl, .owl, .rdf, or plain text. The backend stores the raw content.
                  </div>
                  <Button
                    onClick={async () => {
                      try {
                        await upsert.mutateAsync({
                          title: title.trim(),
                          sourceFilename: sourceFilename.trim() || null,
                          rawText,
                        } as any);
                        toast({ title: "Saved", description: "Ontology document updated." });
                        setRawText("");
                      } catch (e: any) {
                        toast({
                          title: "Save failed",
                          description: e?.message ?? "Unknown error",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={!canSave || upsert.isPending}
                    className="rounded-xl bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20"
                    data-testid="btn-ontology-save"
                  >
                    {upsert.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    {upsert.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}