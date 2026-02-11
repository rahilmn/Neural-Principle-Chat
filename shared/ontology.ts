export const ONTOLOGY_VERSION = "0.3.0";
export const ONTOLOGY_IRI = "http://powerweave.com/ontology/unified";
export const ONTOLOGY_VERSION_IRI = "http://powerweave.com/ontology/unified/0.3.0";

export const NAMESPACES: Record<string, string> = {
  "pw": "http://powerweave.com/ontology/unified#",
  "pw-core": "http://powerweave.com/ontology/core#",
  "pw-mkt": "http://powerweave.com/ontology/market#",
  "pw-co": "http://powerweave.com/ontology/company#",
  "pw-prod": "http://powerweave.com/ontology/product#",
  "pw-per": "http://powerweave.com/ontology/person#",
  "pw-sale": "http://powerweave.com/ontology/sales#",
  "pw-pmf": "http://powerweave.com/ontology/pmf#",
  "pw-crm": "http://powerweave.com/ontology/crm#",
  "pw-esg": "http://powerweave.com/ontology/esg#",
  "snowkap": "http://powerweave.com/ontology/snowkap#",
  "owl": "http://www.w3.org/2002/07/owl#",
  "rdf": "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  "rdfs": "http://www.w3.org/2000/01/rdf-schema#",
  "xsd": "http://www.w3.org/2001/XMLSchema#",
  "skos": "http://www.w3.org/2004/02/skos/core#",
  "dcterms": "http://purl.org/dc/terms/",
  "schema": "http://schema.org/",
  "swrl": "http://www.w3.org/2003/11/swrl#",
  "sdgo": "http://metadata.un.org/sdg/ontology#",
};

export interface OwlClassDeclaration {
  iri: string;
  label: string;
  comment?: string;
  layer: string;
  subClassOf?: string;
  equivalentClassOneOf?: string[];
}

export const OWL_CLASS_DECLARATIONS: OwlClassDeclaration[] = [
  // Step 3.2 — Core / Shared Classes (Phase 1 hierarchy superclasses added)
  { iri: "pw:Organization", label: "Organization", comment: "Any legal entity: company, supplier, partner, competitor.", layer: "Core" },
  { iri: "pw:Company", label: "Company", comment: "A target or prospect organization in the company database.", layer: "Core", subClassOf: "pw:Organization" },
  { iri: "pw:Contact", label: "Contact", comment: "An individual person linked to a Company, with email, designation, and persona mapping.", layer: "Core" },
  { iri: "pw:Brand", label: "Brand", comment: "A Powerweave business unit: Onesource, Snowkap, or Procure.", layer: "Core", equivalentClassOneOf: ["pw:BrandOnesource", "pw:BrandSnowkap", "pw:BrandProcure"] },
  { iri: "pw:Industry", label: "Industry", comment: "A vertical market sector (e.g. Pharma, Chemicals, Automotive).", layer: "Core" },
  { iri: "pw:Geography", label: "Geography", comment: "A country, region, or regulatory zone.", layer: "Core" },
  { iri: "pw:IndustryGeography", label: "Industry × Geography", comment: "The intersection of an industry and a geography; the unit at which macro analysis is performed.", layer: "Core" },
  { iri: "pw:NewsArticle", label: "News Article", comment: "A parsed news item linked to industry, geography, company, or signal tranche.", layer: "Core", subClassOf: "pw:Signal" },
  { iri: "pw:Interaction", label: "Interaction", comment: "Any touchpoint between Powerweave and a contact.", layer: "Core" },
  { iri: "pw:Transcript", label: "Transcript", comment: "Raw text transcript of an interaction; source for signal extraction.", layer: "Core" },
  { iri: "pw:Analysis", label: "Analysis", comment: "Abstract parent for all market/company analysis frameworks (Phase 1 §5 class hierarchy).", layer: "Core" },
  { iri: "pw:PmfConstruct", label: "PMF Construct", comment: "Abstract parent for all Product-Market Fit convergence classes (Phase 1 §5 class hierarchy).", layer: "Core" },
  { iri: "pw:CrmEntity", label: "CRM Entity", comment: "Abstract parent for all CRM execution classes (Phase 1 §5 class hierarchy).", layer: "Core" },
  { iri: "pw:EsgTaxonomy", label: "ESG Taxonomy", comment: "Abstract parent for ESG classification taxonomy classes: domains, category groups, categories, SDG targets (Phase 1 §5).", layer: "Core" },
  { iri: "pw:EsgAssessment", label: "ESG Assessment", comment: "Abstract parent for ESG assessment classes: nodes, scores, calculated values, reporting values, indicators, standards (Phase 1 §5).", layer: "Core" },
  { iri: "pw:EsgMaturity", label: "ESG Maturity", comment: "Abstract parent for ESG maturity tracking classes: category maturity, domain maturity, levels, scores, indicators (Phase 1 §5).", layer: "Core" },
  { iri: "pw:EsgResource", label: "ESG Resource Tracking", comment: "Abstract parent for ESG resource tracking classes: resource units, water usage, waste output (Phase 1 §5).", layer: "Core" },
  { iri: "pw:TemporalConstruct", label: "Temporal Construct", comment: "Abstract parent for all temporal reasoning classes: instants, intervals, Allen relations, decay profiles, state rules, state logs, funnel tenure (Phase 1 §5).", layer: "Core" },
  { iri: "pw:DecayFunctionType", label: "Decay Function Type", comment: "Mathematical form of a decay function: exponential, linear, logarithmic, or step (Phase 1 §1.10).", layer: "Temporal", equivalentClassOneOf: ["pw:DecayExponential", "pw:DecayLinear", "pw:DecayLogarithmic", "pw:DecayStep"] },

  // Step 3.3 — Market Intelligence Classes (L1)
  { iri: "pw:PortersFiveForces", label: "Porter's Five Forces", comment: "Analysis framework with 5 components; applied at IndustryGeography or Company level.", layer: "L1", subClassOf: "pw:Analysis" },
  { iri: "pw:PortersForce", label: "Porter's Force", comment: "One of 5 competitive forces.", layer: "L1", equivalentClassOneOf: ["pw:ForceThreatOfNewEntrants", "pw:ForceBargainingPowerOfSuppliers", "pw:ForceBargainingPowerOfBuyers", "pw:ForceThreatOfSubstitutes", "pw:ForceCompetitiveRivalry"] },
  { iri: "pw:PestelAnalysis", label: "PESTEL Analysis", comment: "Six-factor macro analysis at IndustryGeography level.", layer: "L1", subClassOf: "pw:Analysis" },
  { iri: "pw:PestelFactor", label: "PESTEL Factor", comment: "One of 6 PESTEL dimensions.", layer: "L1", equivalentClassOneOf: ["pw:FactorPolitical", "pw:FactorEconomic", "pw:FactorSocial", "pw:FactorTechnological", "pw:FactorEnvironmental", "pw:FactorLegal"] },
  { iri: "pw:SwotAnalysis", label: "SWOT Analysis", comment: "Strengths, Weaknesses, Opportunities, Threats at IndustryGeography level.", layer: "L1", subClassOf: "pw:Analysis" },
  { iri: "pw:SwotElement", label: "SWOT Element", layer: "L1" },
  { iri: "pw:BusinessModelCanvas", label: "Business Model Canvas", comment: "9-block BMC applied at Company level.", layer: "L1", subClassOf: "pw:Analysis" },
  { iri: "pw:BmcBlock", label: "BMC Block", comment: "One of 9 BMC building blocks.", layer: "L1", equivalentClassOneOf: ["pw:BmcKeyPartners", "pw:BmcKeyActivities", "pw:BmcKeyResources", "pw:BmcValuePropositions", "pw:BmcCustomerSegments", "pw:BmcChannels", "pw:BmcCustomerRelationships", "pw:BmcRevenueStreams", "pw:BmcCostStructure"] },
  { iri: "pw:SasbClassification", label: "SASB Classification", comment: "SASB industry materiality classification applied at Company level.", layer: "L1", subClassOf: "pw:Analysis" },
  { iri: "pw:SignalTranche", label: "Signal Tranche", layer: "L1" },
  { iri: "pw:Signal", label: "Signal", comment: "Abstract parent for all signal types.", layer: "L2A" },
  { iri: "pw:BusinessSignal", label: "Business Signal", comment: "Tranche 1: business components understanding from BMC/Porter's/SASB/news.", layer: "L2A", subClassOf: "pw:Signal" },
  { iri: "pw:SustainabilitySignal", label: "Sustainability Signal", comment: "Tranche 2: ESG activity, needs, and maturity level.", layer: "L2A", subClassOf: "pw:Signal" },
  { iri: "pw:SupplyChainSignal", label: "Supply Chain Signal", comment: "Tranche 3: supply chain/procurement complexity and maturity.", layer: "L2A", subClassOf: "pw:Signal" },
  { iri: "pw:CompetitorClass", label: "Competitor Class", comment: "A category of competitor.", layer: "L1", subClassOf: "pw:Organization" },
  { iri: "pw:MarketSizing", label: "Market Sizing", comment: "TAM/SAM/OSAM estimation for a Brand × ICP combination.", layer: "L1" },

  // Step 3.4 — Product Intelligence Classes (L2B)
  { iri: "pw:Product", label: "Product", comment: "A product line owned by a Brand.", layer: "L2B" },
  { iri: "pw:Module", label: "Module", comment: "A functional module within a Product.", layer: "L2B" },
  { iri: "pw:Feature", label: "Feature", comment: "A specific capability within a Module.", layer: "L2B" },
  { iri: "pw:PainPoint", label: "Pain Point", comment: "A customer problem that a Feature solves.", layer: "L2B" },
  { iri: "pw:ValueClaim", label: "Value Claim", comment: "A benefit statement linking a Feature to a business outcome.", layer: "L2B" },
  { iri: "pw:ProofPoint", label: "Proof Point", comment: "Benchmark, insight, or advisory angle that makes outreach credible.", layer: "L2B" },
  { iri: "pw:ProductNarrative", label: "Product Narrative", comment: "The overarching story for a Brand's product offering.", layer: "L2B" },
  { iri: "pw:UserJourney", label: "User Journey", layer: "L2B" },
  { iri: "pw:BacklogItem", label: "Backlog Item", comment: "Abstract parent for all product backlog constructs.", layer: "L2B" },
  { iri: "pw:UserStory", label: "User Story", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:Epic", label: "Epic", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:Deliverable", label: "Deliverable", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:Issue", label: "Issue", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:FeatureDiscovery", label: "Feature Discovery", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:BusinessAnalysis", label: "Business Analysis", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:BusinessRequirementsDocument", label: "BRD", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:FunctionalSpecDocument", label: "FSD", layer: "L2B", subClassOf: "pw:BacklogItem" },
  { iri: "pw:InformationArchitecture", label: "Information Architecture", layer: "L2B" },
  { iri: "pw:UiScreen", label: "UI Screen", layer: "L2B" },

  // Step 3.5 — Person Intelligence Classes (L3)
  { iri: "pw:PersonProfile", label: "Person Profile", comment: "An individual at a target company with structured intelligence attributes.", layer: "L3" },
  { iri: "pw:WorkHistory", label: "Work History", comment: "Complete chronological career record of a person.", layer: "L3" },
  { iri: "pw:WorkHistoryEntry", label: "Work History Entry", comment: "A single role in a person's career timeline.", layer: "L3" },
  { iri: "pw:PersonaMapping", label: "Persona Mapping", comment: "Inferred mapping from profile + work history + designation to a buyer Persona with confidence.", layer: "L3" },
  { iri: "pw:BigFiveProfile", label: "Big Five Personality Profile", comment: "OCEAN model assessment for a person.", layer: "L3" },
  { iri: "pw:BigFiveTrait", label: "Big Five Trait", layer: "L3", equivalentClassOneOf: ["pw:TraitOpenness", "pw:TraitConscientiousness", "pw:TraitExtraversion", "pw:TraitAgreeableness", "pw:TraitNeuroticism"] },
  { iri: "pw:PersonalityConstruct", label: "Personality Construct", comment: "Abstract parent for inferred personality-derived classes.", layer: "L3" },
  { iri: "pw:CommunicationStyle", label: "Communication Style", layer: "L3", subClassOf: "pw:PersonalityConstruct", equivalentClassOneOf: ["pw:StyleDataDriven", "pw:StyleRelationshipDriven", "pw:StyleVisionDriven", "pw:StyleProcessDriven"] },
  { iri: "pw:DomainExpertise", label: "Domain Expertise", layer: "L3", subClassOf: "pw:PersonalityConstruct" },
  { iri: "pw:DecisionPattern", label: "Decision Pattern", layer: "L3", subClassOf: "pw:PersonalityConstruct", equivalentClassOneOf: ["pw:PatternAnalytical", "pw:PatternIntuitive", "pw:PatternConsensusSeeking", "pw:PatternDirective"] },

  // Step 3.6 — Sales Intelligence Classes (L2C)
  { iri: "pw:DiscoveryCall", label: "Discovery Call", layer: "L2C", subClassOf: "pw:Interaction" },
  { iri: "pw:DemoCall", label: "Demo Call", layer: "L2C", subClassOf: "pw:Interaction" },
  { iri: "pw:Meeting", label: "Meeting", layer: "L2C", subClassOf: "pw:Interaction" },
  { iri: "pw:Objection", label: "Objection", layer: "L2C" },
  { iri: "pw:Rebuttal", label: "Rebuttal", layer: "L2C" },
  { iri: "pw:CompetitorMention", label: "Competitor Mention", layer: "L2C" },
  { iri: "pw:DemoTrack", label: "Demo Track", comment: "Persona-specific demo path with focus areas, avoidances, duration.", layer: "L2C" },
  { iri: "pw:DemoCliffMoment", label: "Demo Cliff Moment", comment: "A demo screen or moment that closes deals.", layer: "L2C" },
  { iri: "pw:SalesMotion", label: "Sales Motion", layer: "L2C" },
  { iri: "pw:DiscoveryQuestion", label: "Discovery Question", layer: "L2C" },
  { iri: "pw:FeatureRequest", label: "Feature Request", layer: "L2C" },

  // Step 3.7 — PMF Layer Classes (L4)
  { iri: "pw:IdealCustomerProfile", label: "ICP", comment: "Per-brand ICP definition with firmographic + signal-based criteria.", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:IcpSegment", label: "ICP Segment", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:Persona", label: "Persona", comment: "A buyer persona type within an ICP company.", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:BuyerRole", label: "Buyer Role", layer: "L4", equivalentClassOneOf: ["pw:RoleEconomicBuyer", "pw:RoleChampion", "pw:RolePowerUser", "pw:RoleBlocker", "pw:RoleEndUser"] },
  { iri: "pw:PmfMatrixCell", label: "PMF Matrix Cell", comment: "The intersection: Brand × Product × Module × ValueClaim ↔ IcpSegment × Persona.", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:TargetingRule", label: "Targeting Rule", comment: "Explainable rule: if signals X+Y+Z then target with message M via channel C.", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:MessagingPillar", label: "Messaging Pillar", layer: "L4", subClassOf: "pw:PmfConstruct" },
  { iri: "pw:AiAgentGuideline", label: "AI Agent Guideline", layer: "L4" },
  { iri: "pw:IntentTrigger", label: "Intent Trigger", layer: "L4" },
  { iri: "pw:SegmentationLogic", label: "Segmentation Logic", layer: "L4" },

  // Step 3.8 — CRM Execution Classes (L5) — Phase 1 subClassOf pw:CrmEntity
  { iri: "pw:FunnelStage", label: "Funnel Stage", layer: "L5", equivalentClassOneOf: ["pw:StageAwareness", "pw:StageConsideration", "pw:StageConversion"] },
  { iri: "pw:Campaign", label: "Campaign", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:Newsletter", label: "Newsletter", layer: "L5", subClassOf: "pw:Campaign" },
  { iri: "pw:Email", label: "Email", layer: "L5", subClassOf: "pw:Interaction" },
  { iri: "pw:CallLog", label: "Call Log", layer: "L5", subClassOf: "pw:Interaction" },
  { iri: "pw:Deal", label: "Deal", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:DealStage", label: "Deal Stage", layer: "L5", equivalentClassOneOf: ["pw:DealStageProposalRequested", "pw:DealStageProposalShared", "pw:DealStageProposalRevision", "pw:DealStageItDueDiligence", "pw:DealStageNegotiation", "pw:DealStageWon", "pw:DealStageLost", "pw:DealStageWentCold"] },
  { iri: "pw:EngagementEvent", label: "Engagement Event", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:Qualification", label: "Qualification", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:SendingDomain", label: "Sending Domain", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:Collateral", label: "Collateral", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:Task", label: "Task", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:Agent", label: "Agent", layer: "L5" },
  { iri: "pw:CompanyReadinessScore", label: "Company Readiness Score", comment: "Composite score from 3 signal tranches.", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:ContactScore", label: "Contact Score", comment: "Composite engagement + trait score per contact.", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:CampaignSequence", label: "Campaign Sequence", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:SequenceStep", label: "Sequence Step", layer: "L5", subClassOf: "pw:CampaignSequence" },
  { iri: "pw:FollowUpRule", label: "Follow-Up Rule", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:PersonalizationContext", label: "Personalization Context", comment: "Assembled context bundle: segment messaging + company signals + person profile + value claims.", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:ChannelExecution", label: "Channel Execution", layer: "L5", subClassOf: "pw:CrmEntity" },
  { iri: "pw:DomainDeliverability", label: "Domain Deliverability", layer: "L5" },
  { iri: "pw:MarketSignal", label: "Market Signal", layer: "L1" },

  // Step 3.8b — ESG & Sustainability Classes (L6) — Phase 1 subClassOf EsgTaxonomy/EsgAssessment/EsgMaturity/EsgResource
  { iri: "pw:EsgDomain", label: "ESG Domain", comment: "Top-level ESG domain: Environmental, Social, or Governance.", layer: "L6", subClassOf: "pw:EsgTaxonomy", equivalentClassOneOf: ["pw:DomainEnvironmental", "pw:DomainSocial", "pw:DomainGovernance"] },
  { iri: "pw:EsgCategoryGroup", label: "ESG Category Group", comment: "Second-order grouping of ESG categories (e.g. Air Emissions, Human Rights).", layer: "L6", subClassOf: "pw:EsgTaxonomy" },
  { iri: "pw:EsgCategory", label: "ESG Category", comment: "Specific ESG assessment category from the common taxonomy (64 categories).", layer: "L6", subClassOf: "pw:EsgTaxonomy" },
  { iri: "pw:SdgTarget", label: "SDG Target", comment: "A UN Sustainable Development Goal (SDG 1–17).", layer: "L6", subClassOf: "pw:EsgTaxonomy" },
  { iri: "pw:AssessmentNode", label: "Assessment Node", comment: "An ESG assessment instance linked to an organization and ESG categories.", layer: "L6", subClassOf: "pw:EsgAssessment" },
  { iri: "pw:AssessmentScore", label: "Assessment Score", layer: "L6", subClassOf: "pw:EsgAssessment" },
  { iri: "pw:CalculatedValue", label: "Calculated Value", comment: "A computed ESG metric value derived from a performance indicator.", layer: "L6", subClassOf: "pw:EsgAssessment" },
  { iri: "pw:ReportingValue", label: "Reporting Value", comment: "A value formatted for disclosure under GRI/ESRS/BRSR standards.", layer: "L6", subClassOf: "pw:EsgAssessment" },
  { iri: "pw:EsgPerformanceIndicator", label: "ESG Performance Indicator", comment: "A KPI from GRI, ESRS, or SASB used to evaluate ESG performance.", layer: "L6", subClassOf: "pw:EsgAssessment" },
  { iri: "pw:DisclosureStandard", label: "Disclosure Standard", comment: "An ESG reporting standard (e.g. GRI, ESRS, SASB, BRSR, IFRS).", layer: "L6", subClassOf: "pw:EsgAssessment", equivalentClassOneOf: ["pw:StandardGRI", "pw:StandardESRS", "pw:StandardSASB", "pw:StandardBRSR", "pw:StandardIFRS"] },
  { iri: "pw:CategoryMaturity", label: "Category Maturity", comment: "Maturity assessment for a specific ESG category within an organization.", layer: "L6", subClassOf: "pw:EsgMaturity" },
  { iri: "pw:DomainMaturity", label: "Domain Maturity", comment: "Aggregate maturity for an ESG domain (E, S, or G).", layer: "L6", subClassOf: "pw:EsgMaturity" },
  { iri: "pw:MaturityLevel", label: "Maturity Level", comment: "ESG maturity level (0=Nonexistent, 1=Reactive, 2=Structured, 3=Integrated, 4=Optimized).", layer: "L6", subClassOf: "pw:EsgMaturity", equivalentClassOneOf: ["pw:MaturityLevel0", "pw:MaturityLevel1", "pw:MaturityLevel2", "pw:MaturityLevel3", "pw:MaturityLevel4"] },
  { iri: "pw:MaturityScore", label: "Maturity Score", layer: "L6", subClassOf: "pw:EsgMaturity" },
  { iri: "pw:MaturityIndicator", label: "Maturity Indicator", layer: "L6", subClassOf: "pw:EsgMaturity" },
  { iri: "pw:ResourceUnit", label: "Resource Unit", comment: "An operational resource tracking unit for water, waste, energy.", layer: "L6", subClassOf: "pw:EsgResource" },
  { iri: "pw:WaterUsage", label: "Water Usage", layer: "L6", subClassOf: "pw:EsgResource" },
  { iri: "pw:WasteOutput", label: "Waste Output", layer: "L6", subClassOf: "pw:EsgResource" },
  { iri: "pw:EsgOperationalUnit", label: "ESG Operational Unit", comment: "A business unit or facility with ESG data collection capabilities.", layer: "L6" },
  { iri: "pw:EsgAction", label: "ESG Action", comment: "A recommended or implemented action to improve ESG performance.", layer: "L6" },
  { iri: "pw:CausalRelationship", label: "Causal Relationship", comment: "A cause-effect relationship between ESG activities and outcomes.", layer: "L6" },
  { iri: "pw:EsgWeight", label: "ESG Weight", comment: "Category weighting for ESG assessment scoring.", layer: "L6" },
  { iri: "pw:EsgReadinessScore", label: "ESG Readiness Score", layer: "L6" },
  { iri: "pw:PerformanceIndicator", label: "Performance Indicator", layer: "L6" },

  // Step 3.8c — Statement Versioning & Contradiction Classes
  { iri: "pw:Statement", label: "Statement", comment: "A versioned assertion wrapping any fact in L1–L6 with temporal bounds, provenance, confidence, and lifecycle status. See Phase 0 Step 0.4 and Phase 2 Cross-Cutting Versioning.", layer: "Versioning" },
  { iri: "pw:ContradictionLog", label: "Contradiction Log", comment: "A record of two conflicting statements about the same entity+property, with resolution tracking via the 5-strategy hierarchy (Phase 0 §0.4.3).", layer: "Versioning" },
  { iri: "pw:TermVersionLog", label: "Term Version Log", comment: "A lifecycle event for a terminology change: creation, rename, deprecation, or removal. See Phase 1 §1.4 and §1.9.", layer: "Versioning" },
  { iri: "pw:SynonymRedirect", label: "Synonym Redirect", comment: "A pointer from a deprecated term to its canonical replacement, enabling transparent query rewriting (Phase 1 §1.4.1).", layer: "Versioning" },
  { iri: "pw:StatementStatus", label: "Statement Status", comment: "Lifecycle status of a versioned statement.", layer: "Versioning", equivalentClassOneOf: ["pw:StatusActive", "pw:StatusSuperseded", "pw:StatusContested", "pw:StatusRetracted"] },
  { iri: "pw:ResolutionStrategy", label: "Resolution Strategy", comment: "5-strategy hierarchy for contradiction resolution: manual_override > source_priority > confidence > recency > consensus.", layer: "Versioning", equivalentClassOneOf: ["pw:StrategyManualOverride", "pw:StrategySourcePriority", "pw:StrategyConfidence", "pw:StrategyRecency", "pw:StrategyConsensus"] },
  { iri: "pw:TermAction", label: "Term Action", comment: "Lifecycle action for a terminology change event.", layer: "Versioning", equivalentClassOneOf: ["pw:ActionTermCreated", "pw:ActionTermRenamed", "pw:ActionTermDeprecated", "pw:ActionTermRemoved"] },

  // Step 3.8d — Temporal Reasoning Classes — Phase 1 subClassOf pw:TemporalConstruct
  { iri: "pw:TemporalInstant", label: "Temporal Instant", comment: "A point in time; used for timestamps on signals, interactions, and state changes. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
  { iri: "pw:TemporalInterval", label: "Temporal Interval", comment: "A bounded time span with start and end; used for funnel stage tenure, interaction duration, and statement validity windows. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
  { iri: "pw:AllenRelation", label: "Allen Relation", comment: "One of 13 qualitative temporal relations between intervals (7 base + 6 inverses per Phase 0 §0.5.2).", layer: "Temporal", subClassOf: "pw:TemporalConstruct", equivalentClassOneOf: ["pw:AllenBefore", "pw:AllenAfter", "pw:AllenMeets", "pw:AllenMetBy", "pw:AllenOverlaps", "pw:AllenOverlappedBy", "pw:AllenStarts", "pw:AllenStartedBy", "pw:AllenDuring", "pw:AllenContains", "pw:AllenFinishes", "pw:AllenFinishedBy", "pw:AllenEquals"] },
  { iri: "pw:DecayProfile", label: "Decay Profile", comment: "Configurable signal freshness decay function with half-life and function type. Governs how signal weights diminish over time for scoring. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
  { iri: "pw:StateTransitionRule", label: "State Transition Rule", comment: "An event calculus rule governing valid state transitions for funnel stages and deal stages. Initiates or terminates fluents. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
  { iri: "pw:StateLog", label: "State Log", comment: "An audit trail entry recording a fluent state change (initiated/terminated) with timestamps. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
  { iri: "pw:FunnelStageTenure", label: "Funnel Stage Tenure", comment: "Tracks time a contact spends in each funnel stage (enteredAt/exitedAt). Enables velocity analysis and stuck-contact detection. See Phase 0 Step 0.5.", layer: "Temporal", subClassOf: "pw:TemporalConstruct" },
];

export interface ObjectPropertyDeclaration {
  iri: string;
  label: string;
  comment?: string;
  domain: string;
  range: string;
  functional?: boolean;
  inverseOf?: string;
}

export const OBJECT_PROPERTY_DECLARATIONS: ObjectPropertyDeclaration[] = [
  // Product chain
  { iri: "pw:belongsToBrand", label: "belongsToBrand", domain: "pw:Product", range: "pw:Brand", functional: true },
  { iri: "pw:hasProduct", label: "hasProduct", domain: "pw:Brand", range: "pw:Product", inverseOf: "pw:belongsToBrand" },
  { iri: "pw:hasModule", label: "hasModule", domain: "pw:Product", range: "pw:Module" },
  { iri: "pw:hasFeature", label: "hasFeature", domain: "pw:Module", range: "pw:Feature" },
  { iri: "pw:solvesPainPoint", label: "solvesPainPoint", domain: "pw:Feature", range: "pw:PainPoint" },
  { iri: "pw:enablesValueClaim", label: "enablesValueClaim", domain: "pw:Feature", range: "pw:ValueClaim" },
  { iri: "pw:hasProofPoint", label: "hasProofPoint", domain: "pw:ValueClaim", range: "pw:ProofPoint" },
  { iri: "pw:hasUserJourney", label: "hasUserJourney", domain: "pw:Module", range: "pw:UserJourney" },
  { iri: "pw:hasUserStory", label: "hasUserStory", domain: "pw:Feature", range: "pw:UserStory" },
  { iri: "pw:belongsToEpic", label: "belongsToEpic", domain: "pw:UserStory", range: "pw:Epic" },
  { iri: "pw:hasDeliverable", label: "hasDeliverable", domain: "pw:UserStory", range: "pw:Deliverable" },
  { iri: "pw:hasIssue", label: "hasIssue", domain: "pw:Feature", range: "pw:Issue" },
  { iri: "pw:hasUiScreen", label: "hasUiScreen", domain: "pw:Feature", range: "pw:UiScreen" },
  { iri: "pw:discoveredVia", label: "discoveredVia", domain: "pw:Feature", range: "pw:FeatureDiscovery" },
  { iri: "pw:analyzedIn", label: "analyzedIn", domain: "pw:FeatureDiscovery", range: "pw:BusinessAnalysis" },
  { iri: "pw:specifiedIn", label: "specifiedIn", domain: "pw:BusinessAnalysis", range: "pw:BusinessRequirementsDocument" },
  { iri: "pw:detailedIn", label: "detailedIn", domain: "pw:BusinessRequirementsDocument", range: "pw:FunctionalSpecDocument" },

  // Company & Market
  { iri: "pw:operatesInIndustry", label: "operatesInIndustry", domain: "pw:Company", range: "pw:Industry" },
  { iri: "pw:locatedInGeography", label: "locatedInGeography", domain: "pw:Company", range: "pw:Geography" },
  { iri: "pw:contextualizesMarketFor", label: "contextualizesMarketFor", domain: "pw:IndustryGeography", range: "pw:Company" },
  { iri: "pw:relatedToCompany", label: "relatedToCompany", domain: "pw:NewsArticle", range: "pw:Company" },
  { iri: "pw:relatedToIndustry", label: "relatedToIndustry", domain: "pw:NewsArticle", range: "pw:Industry" },
  { iri: "pw:relatedToGeography", label: "relatedToGeography", domain: "pw:NewsArticle", range: "pw:Geography" },
  { iri: "pw:hasContact", label: "hasContact", domain: "pw:Company", range: "pw:Contact" },
  { iri: "pw:hasPortersFiveForces", label: "hasPortersFiveForces", domain: "owl:unionOf(pw:IndustryGeography,pw:Company)", range: "pw:PortersFiveForces", functional: true },
  { iri: "pw:hasForce", label: "hasForce", domain: "pw:PortersFiveForces", range: "pw:PortersForce" },
  { iri: "pw:hasPestel", label: "hasPestel", domain: "pw:IndustryGeography", range: "pw:PestelAnalysis", functional: true },
  { iri: "pw:hasFactor", label: "hasFactor", domain: "pw:PestelAnalysis", range: "pw:PestelFactor" },
  { iri: "pw:hasSwot", label: "hasSwot", domain: "pw:IndustryGeography", range: "pw:SwotAnalysis", functional: true },
  { iri: "pw:hasElement", label: "hasElement", domain: "pw:SwotAnalysis", range: "pw:SwotElement" },
  { iri: "pw:hasBmc", label: "hasBmc", domain: "pw:Company", range: "pw:BusinessModelCanvas", functional: true },
  { iri: "pw:hasSasbClassification", label: "hasSasbClassification", domain: "pw:Company", range: "pw:SasbClassification", functional: true },
  { iri: "pw:hasBusinessSignal", label: "hasBusinessSignal", domain: "pw:Company", range: "pw:BusinessSignal" },
  { iri: "pw:hasSustainabilitySignal", label: "hasSustainabilitySignal", domain: "pw:Company", range: "pw:SustainabilitySignal" },
  { iri: "pw:hasSupplyChainSignal", label: "hasSupplyChainSignal", domain: "pw:Company", range: "pw:SupplyChainSignal" },
  { iri: "pw:derivedFromFramework", label: "derivedFromFramework", domain: "pw:Signal", range: "owl:unionOf(pw:PortersFiveForces,pw:BusinessModelCanvas,pw:SasbClassification,pw:NewsArticle)" },

  // Person Intelligence
  { iri: "pw:hasPersonProfile", label: "hasPersonProfile", domain: "pw:Contact", range: "pw:PersonProfile", functional: true },
  { iri: "pw:worksAtCompany", label: "worksAtCompany", domain: "pw:PersonProfile", range: "pw:Company", functional: true },
  { iri: "pw:hasWorkHistory", label: "hasWorkHistory", domain: "pw:PersonProfile", range: "pw:WorkHistory", functional: true },
  { iri: "pw:hasWorkHistoryEntry", label: "hasWorkHistoryEntry", domain: "pw:WorkHistory", range: "pw:WorkHistoryEntry" },
  { iri: "pw:workedAtCompany", label: "workedAtCompany", domain: "pw:WorkHistoryEntry", range: "pw:Organization" },
  { iri: "pw:workedInIndustry", label: "workedInIndustry", domain: "pw:WorkHistoryEntry", range: "pw:Industry" },
  { iri: "pw:hasBigFiveProfile", label: "hasBigFiveProfile", domain: "pw:PersonProfile", range: "pw:BigFiveProfile", functional: true },
  { iri: "pw:hasBigFiveTrait", label: "hasBigFiveTrait", domain: "pw:BigFiveProfile", range: "pw:BigFiveTrait" },
  { iri: "pw:hasPersonaMapping", label: "hasPersonaMapping", domain: "pw:PersonProfile", range: "pw:PersonaMapping", functional: true },
  { iri: "pw:infersCommunicationStyle", label: "infersCommunicationStyle", domain: "pw:BigFiveProfile", range: "pw:CommunicationStyle", functional: true },
  { iri: "pw:infersDomainExpertise", label: "infersDomainExpertise", domain: "pw:WorkHistory", range: "pw:DomainExpertise" },
  { iri: "pw:infersDecisionPattern", label: "infersDecisionPattern", domain: "pw:BigFiveProfile", range: "pw:DecisionPattern", functional: true },
  { iri: "pw:mapsToPersona", label: "mapsToPersona", domain: "owl:unionOf(pw:Contact,pw:PersonaMapping)", range: "pw:Persona" },

  // Sales
  { iri: "pw:hasTranscript", label: "hasTranscript", domain: "pw:Interaction", range: "pw:Transcript", functional: true },
  { iri: "pw:aboutCompany", label: "aboutCompany", domain: "pw:Interaction", range: "pw:Company", functional: true },
  { iri: "pw:extractsObjection", label: "extractsObjection", domain: "pw:Transcript", range: "pw:Objection" },
  { iri: "pw:extractsFeatureRequest", label: "extractsFeatureRequest", domain: "pw:Transcript", range: "pw:FeatureDiscovery" },
  { iri: "pw:extractsCompetitorMention", label: "extractsCompetitorMention", domain: "pw:Transcript", range: "pw:CompetitorMention" },
  { iri: "pw:hasDemoTrack", label: "hasDemoTrack", domain: "pw:Persona", range: "pw:DemoTrack" },
  { iri: "pw:differentiatesFrom", label: "differentiatesFrom", domain: "pw:Product", range: "pw:CompetitorClass" },

  // PMF / Convergence
  { iri: "pw:belongsToIcp", label: "belongsToIcp", domain: "pw:IcpSegment", range: "pw:IdealCustomerProfile", functional: true },
  { iri: "pw:hasBuyerRole", label: "hasBuyerRole", domain: "pw:Persona", range: "pw:BuyerRole" },
  { iri: "pw:matchesSegment", label: "matchesSegment", domain: "pw:Company", range: "pw:IcpSegment" },
  { iri: "pw:resonatesWithPersona", label: "resonatesWithPersona", domain: "pw:ValueClaim", range: "pw:Persona" },
  { iri: "pw:combinesProduct", label: "combinesProduct", domain: "pw:PmfMatrixCell", range: "pw:Module" },
  { iri: "pw:combinesSegment", label: "combinesSegment", domain: "pw:PmfMatrixCell", range: "pw:IcpSegment", functional: true },
  { iri: "pw:derivedFromPmf", label: "derivedFromPmf", domain: "pw:TargetingRule", range: "pw:PmfMatrixCell", functional: true },
  { iri: "pw:hasMessagingPillar", label: "hasMessagingPillar", domain: "pw:IcpSegment", range: "pw:MessagingPillar" },

  // ESG & Sustainability (L6)
  { iri: "pw:hasDomainEsg", label: "hasDomain", domain: "pw:EsgCategory", range: "pw:EsgDomain", functional: true },
  { iri: "pw:impactsSdg", label: "impactsSdg", domain: "pw:EsgCategory", range: "pw:SdgTarget" },
  { iri: "pw:hasCategoryGroup", label: "hasCategoryGroup", domain: "pw:EsgDomain", range: "pw:EsgCategoryGroup" },
  { iri: "pw:hasEsgCategory", label: "hasEsgCategory", domain: "pw:EsgCategoryGroup", range: "pw:EsgCategory" },
  { iri: "pw:hasAssessmentNode", label: "hasAssessmentNode", domain: "pw:EsgOperationalUnit", range: "pw:AssessmentNode" },
  { iri: "pw:hasAssessmentValue", label: "hasAssessmentValue", domain: "pw:AssessmentNode", range: "pw:CalculatedValue" },
  { iri: "pw:isDerivedFromIndicator", label: "isDerivedFromIndicator", domain: "pw:CalculatedValue", range: "pw:EsgPerformanceIndicator", functional: true },
  { iri: "pw:guidesAction", label: "guidesAction", domain: "pw:DisclosureStandard", range: "pw:EsgAction" },
  { iri: "pw:hasRecommendedAction", label: "hasRecommendedAction", domain: "pw:CategoryMaturity", range: "pw:EsgAction" },
  { iri: "pw:hasCurrentCM", label: "hasCurrentCM", domain: "pw:CategoryMaturity", range: "pw:MaturityLevel", functional: true },
  { iri: "pw:hasTargetCM", label: "hasTargetCM", domain: "pw:CategoryMaturity", range: "pw:MaturityLevel", functional: true },
  { iri: "pw:hasMaturityScore", label: "hasMaturityScore", domain: "pw:CategoryMaturity", range: "pw:MaturityScore", functional: true },
  { iri: "pw:meetsMI", label: "meetsMI", domain: "pw:MaturityScore", range: "pw:MaturityIndicator" },
  { iri: "pw:consumesWater", label: "consumesWater", domain: "pw:ResourceUnit", range: "pw:WaterUsage" },
  { iri: "pw:generatesWaste", label: "generatesWaste", domain: "pw:ResourceUnit", range: "pw:WasteOutput" },
  { iri: "pw:hasWeightEsg", label: "hasWeight", domain: "pw:EsgCategory", range: "pw:EsgWeight", functional: true },
  { iri: "pw:hasCause", label: "hasCause", domain: "pw:EsgCategory", range: "pw:CausalRelationship" },
  { iri: "pw:hasEsgAssessment", label: "hasEsgAssessment", domain: "pw:Company", range: "pw:AssessmentNode" },
  { iri: "pw:hasCategoryMaturity", label: "hasCategoryMaturity", domain: "pw:Company", range: "pw:CategoryMaturity" },
  { iri: "pw:hasOperationalUnit", label: "hasOperationalUnit", domain: "pw:Company", range: "pw:EsgOperationalUnit" },
  { iri: "pw:esgMaturityFeedsSignal", label: "esgMaturityFeedsSignal", domain: "pw:CategoryMaturity", range: "pw:SustainabilitySignal" },
  { iri: "pw:sdgAlignmentInforms", label: "sdgAlignmentInforms", domain: "pw:SdgTarget", range: "pw:MessagingPillar" },
  { iri: "pw:esgCategoryAligns", label: "esgCategoryAligns", domain: "pw:EsgCategory", range: "pw:Feature" },
  { iri: "pw:contributesToDisclosure", label: "contributesToDisclosure", domain: "pw:ReportingValue", range: "pw:DisclosureStandard" },
  { iri: "pw:hasAssessmentScore", label: "hasAssessmentScore", comment: "Links assessment node to its computed score (Phase 1 ESG assessment hierarchy).", domain: "pw:AssessmentNode", range: "pw:AssessmentScore" },
  { iri: "pw:meetsPerformanceIndicator", label: "meetsPerformanceIndicator", comment: "Assessment score satisfies a specific ESG performance indicator (Phase 1).", domain: "pw:AssessmentScore", range: "pw:EsgPerformanceIndicator" },
  { iri: "pw:hasDomainMaturity", label: "hasDomainMaturity", comment: "Links company to aggregate ESG domain maturity (Phase 1 §5 class hierarchy).", domain: "pw:Company", range: "pw:DomainMaturity" },
  { iri: "pw:enrichesSustainabilitySignal", label: "enrichesSustainabilitySignal", comment: "ESG assessment data enriches L2A sustainability signals (Phase 1 cross-layer bridge).", domain: "pw:AssessmentNode", range: "pw:SustainabilitySignal" },
  { iri: "pw:hasDecayFunctionType", label: "hasDecayFunctionType", comment: "Links decay profile to its mathematical function type (Phase 1 §1.10).", domain: "pw:DecayProfile", range: "pw:DecayFunctionType", functional: true },

  // Statement Versioning & Contradiction (Cross-cutting)
  { iri: "pw:hasStatement", label: "hasStatement", comment: "Wraps any entity (L1–L6) with a versioned statement. Cross-cutting across all layers.", domain: "owl:Thing", range: "pw:Statement" },
  { iri: "pw:supersededBy", label: "supersededBy", comment: "One replacement per superseded statement (Phase 2 cardinality 0..1). Required when status = StatusSuperseded.", domain: "pw:Statement", range: "pw:Statement", functional: true },
  { iri: "pw:contradictsStatement", label: "contradictsStatement", comment: "Exactly 2 conflicting statements per contradiction (Phase 2 exact cardinality = 2). NOT functional.", domain: "pw:ContradictionLog", range: "pw:Statement" },
  { iri: "pw:resolvedWithWinner", label: "resolvedWithWinner", comment: "One winner per resolved contradiction (Phase 2 cardinality 0..1). Null while unresolved.", domain: "pw:ContradictionLog", range: "pw:Statement", functional: true },
  { iri: "pw:deprecatedInFavorOf", label: "deprecatedInFavorOf", comment: "One replacement per deprecated term (Phase 1 CR-1-VER-04, Phase 2 cardinality 0..1).", domain: "pw:TermVersionLog", range: "owl:Thing", functional: true },

  // Temporal Reasoning (Cross-cutting)
  { iri: "pw:hasDecayProfile", label: "hasDecayProfile", comment: "One decay profile per signal; governs freshness weighting (Phase 0 §0.5, Phase 2 cardinality 0..1).", domain: "pw:Signal", range: "pw:DecayProfile", functional: true },
  { iri: "pw:initiatesFluent", label: "initiatesFluent", comment: "Rule fires → fluent becomes true (Phase 0 §0.5 event calculus).", domain: "pw:StateTransitionRule", range: "pw:StateLog" },
  { iri: "pw:terminatesFluent", label: "terminatesFluent", comment: "Rule fires → fluent becomes false (Phase 0 §0.5 event calculus).", domain: "pw:StateTransitionRule", range: "pw:StateLog" },
  { iri: "pw:hasFunnelStageTenure", label: "hasFunnelStageTenure", comment: "Tracks time spent in each funnel stage (Phase 0 §0.5, Phase 2 cardinality 0..*).", domain: "pw:Contact", range: "pw:FunnelStageTenure" },
  { iri: "pw:tenureInStage", label: "tenureInStage", comment: "Which funnel stage this tenure record is for (Phase 2 cardinality = 1).", domain: "pw:FunnelStageTenure", range: "pw:FunnelStage", functional: true },
  { iri: "pw:hasStateLog", label: "hasStateLog", comment: "Full state-change audit trail for funnel/deal progression (Phase 2 cardinality 0..*).", domain: "owl:unionOf(pw:Contact,pw:Deal)", range: "pw:StateLog" },
  { iri: "pw:hasStateTransitionRule", label: "hasStateTransitionRule", comment: "Rules governing valid transitions from this stage (Phase 2 cardinality 0..*).", domain: "owl:unionOf(pw:FunnelStage,pw:DealStage)", range: "pw:StateTransitionRule" },

  // CRM Execution
  { iri: "pw:triggersCampaign", label: "triggersCampaign", domain: "pw:TargetingRule", range: "pw:Campaign" },
  { iri: "pw:hasCampaignSequence", label: "hasCampaignSequence", domain: "pw:Campaign", range: "pw:CampaignSequence" },
  { iri: "pw:hasSequenceStep", label: "hasSequenceStep", domain: "pw:CampaignSequence", range: "pw:SequenceStep" },
  { iri: "pw:nextStepOnCondition", label: "nextStepOnCondition", domain: "pw:SequenceStep", range: "pw:SequenceStep" },
  { iri: "pw:executesOnChannel", label: "executesOnChannel", domain: "pw:SequenceStep", range: "pw:ChannelExecution" },
  { iri: "pw:assemblesContext", label: "assemblesContext", domain: "owl:unionOf(pw:Email,pw:ChannelExecution)", range: "pw:PersonalizationContext", functional: true },
  { iri: "pw:usesMessagingPillar", label: "usesMessagingPillar", domain: "pw:PersonalizationContext", range: "pw:MessagingPillar" },
  { iri: "pw:usesCompanySignals", label: "usesCompanySignals", domain: "pw:PersonalizationContext", range: "pw:CompanyReadinessScore" },
  { iri: "pw:usesPersonProfile", label: "usesPersonProfile", domain: "pw:PersonalizationContext", range: "pw:PersonProfile" },
  { iri: "pw:usesValueClaim", label: "usesValueClaim", domain: "pw:PersonalizationContext", range: "pw:ValueClaim" },
  { iri: "pw:targetsContact", label: "targetsContact", domain: "pw:Email", range: "pw:Contact", functional: true },
  { iri: "pw:belongsToCampaign", label: "belongsToCampaign", domain: "pw:Email", range: "pw:Campaign", functional: true },
  { iri: "pw:usesSendingDomain", label: "usesSendingDomain", domain: "pw:Email", range: "pw:SendingDomain", functional: true },
  { iri: "pw:allocatedToFunnelStage", label: "allocatedToFunnelStage", domain: "pw:SendingDomain", range: "pw:FunnelStage" },
  { iri: "pw:progressesThrough", label: "progressesThrough", domain: "pw:Contact", range: "pw:FunnelStage", functional: true },
  { iri: "pw:hasEngagementEvent", label: "hasEngagementEvent", domain: "pw:Contact", range: "pw:EngagementEvent" },
  { iri: "pw:triggersFollowUp", label: "triggersFollowUp", domain: "pw:EngagementEvent", range: "pw:FollowUpRule" },
  { iri: "pw:hasDeal", label: "hasDeal", domain: "pw:Company", range: "pw:Deal" },
  { iri: "pw:atDealStage", label: "atDealStage", domain: "pw:Deal", range: "pw:DealStage", functional: true },
  { iri: "pw:hasCollateral", label: "hasCollateral", domain: "pw:Deal", range: "pw:Collateral" },
  { iri: "pw:hasCompanyReadinessScore", label: "hasCompanyReadinessScore", domain: "pw:Company", range: "pw:CompanyReadinessScore", functional: true },
  { iri: "pw:hasContactScore", label: "hasContactScore", domain: "pw:Contact", range: "pw:ContactScore", functional: true },
  { iri: "pw:feedsBackToPmf", label: "feedsBackToPmf", domain: "owl:unionOf(pw:Deal,pw:EngagementEvent)", range: "pw:PmfMatrixCell" },
];

export interface DataPropertyDeclaration {
  iri: string;
  label: string;
  comment?: string;
  domain?: string;
  range: string;
  functional?: boolean;
}

export const DATA_PROPERTY_DECLARATIONS: DataPropertyDeclaration[] = [
  // Core data properties
  { iri: "pw:name", label: "name", range: "xsd:string" },
  { iri: "pw:description", label: "description", range: "xsd:string" },
  { iri: "pw:domain", label: "domain", domain: "pw:Company", range: "xsd:string" },
  { iri: "pw:revenue", label: "revenue", domain: "pw:Company", range: "xsd:decimal" },
  { iri: "pw:employeeCount", label: "employeeCount", domain: "pw:Company", range: "xsd:integer" },
  { iri: "pw:emailAddress", label: "emailAddress", domain: "pw:Contact", range: "xsd:string" },
  { iri: "pw:designation", label: "designation", domain: "pw:Contact", range: "xsd:string" },
  { iri: "pw:signalScore", label: "signalScore", domain: "pw:Signal", range: "xsd:float" },
  { iri: "pw:maturityLevel", label: "maturityLevel", domain: "owl:unionOf(pw:SustainabilitySignal,pw:SupplyChainSignal)", range: "xsd:string" },
  { iri: "pw:signalSource", label: "signalSource", domain: "pw:Signal", range: "xsd:string" },
  { iri: "pw:timestamp", label: "timestamp", range: "xsd:dateTime" },
  { iri: "pw:narrative", label: "narrative", range: "xsd:string" },
  { iri: "pw:demoFocus", label: "demoFocus", domain: "pw:DemoTrack", range: "xsd:string" },
  { iri: "pw:demoAvoid", label: "demoAvoid", domain: "pw:DemoTrack", range: "xsd:string" },
  { iri: "pw:demoDuration", label: "demoDuration", domain: "pw:DemoTrack", range: "xsd:string" },
  { iri: "pw:warmupStatus", label: "warmupStatus", domain: "pw:SendingDomain", range: "xsd:string" },
  { iri: "pw:reputationScore", label: "reputationScore", domain: "pw:SendingDomain", range: "xsd:float" },
  { iri: "pw:dealValue", label: "dealValue", domain: "pw:Deal", range: "xsd:decimal" },
  { iri: "pw:eventType", label: "eventType", domain: "pw:EngagementEvent", range: "xsd:string" },
  { iri: "pw:linkedInUrl", label: "linkedInUrl", domain: "pw:PersonProfile", range: "xsd:anyURI" },
  { iri: "pw:seniorityLevel", label: "seniorityLevel", domain: "pw:PersonProfile", range: "xsd:string" },
  { iri: "pw:department", label: "department", domain: "pw:PersonProfile", range: "xsd:string" },
  { iri: "pw:roleTitle", label: "roleTitle", domain: "pw:WorkHistoryEntry", range: "xsd:string" },
  { iri: "pw:roleStartDate", label: "roleStartDate", domain: "pw:WorkHistoryEntry", range: "xsd:date" },
  { iri: "pw:roleEndDate", label: "roleEndDate", domain: "pw:WorkHistoryEntry", range: "xsd:date" },
  { iri: "pw:roleResponsibilities", label: "roleResponsibilities", domain: "pw:WorkHistoryEntry", range: "xsd:string" },
  { iri: "pw:traitScore", label: "traitScore", domain: "pw:BigFiveTrait", range: "xsd:string" },
  { iri: "pw:traitEvidence", label: "traitEvidence", domain: "pw:BigFiveTrait", range: "xsd:string" },
  { iri: "pw:personaMappingConfidence", label: "personaMappingConfidence", domain: "pw:PersonaMapping", range: "xsd:float" },
  { iri: "pw:tamCount", label: "tamCount", domain: "pw:MarketSizing", range: "xsd:integer" },
  { iri: "pw:samCount", label: "samCount", domain: "pw:MarketSizing", range: "xsd:integer" },
  { iri: "pw:osamCount", label: "osamCount", domain: "pw:MarketSizing", range: "xsd:integer" },
  { iri: "pw:readinessScore", label: "readinessScore", domain: "pw:CompanyReadinessScore", range: "xsd:float" },
  { iri: "pw:readinessComponents", label: "readinessComponents", domain: "pw:CompanyReadinessScore", range: "xsd:string" },
  { iri: "pw:contactScoreValue", label: "contactScoreValue", domain: "pw:ContactScore", range: "xsd:float" },
  { iri: "pw:stepOrder", label: "stepOrder", domain: "pw:SequenceStep", range: "xsd:integer" },
  { iri: "pw:stepCondition", label: "stepCondition", domain: "pw:SequenceStep", range: "xsd:string" },
  { iri: "pw:stepDelay", label: "stepDelay", domain: "pw:SequenceStep", range: "xsd:string" },
  { iri: "pw:channelType", label: "channelType", domain: "pw:ChannelExecution", range: "xsd:string" },
  { iri: "pw:executionStatus", label: "executionStatus", domain: "pw:ChannelExecution", range: "xsd:string" },
  { iri: "pw:followUpCondition", label: "followUpCondition", domain: "pw:FollowUpRule", range: "xsd:string" },
  { iri: "pw:followUpAction", label: "followUpAction", domain: "pw:FollowUpRule", range: "xsd:string" },

  // Statement Versioning Data Properties (8)
  { iri: "pw:validFrom", label: "validFrom", comment: "Required: when this assertion became true (Phase 2 cardinality = 1).", domain: "pw:Statement", range: "xsd:dateTime", functional: true },
  { iri: "pw:validTo", label: "validTo", comment: "Null = currently valid; set when superseded (Phase 2 cardinality 0..1).", domain: "pw:Statement", range: "xsd:dateTime", functional: true },
  { iri: "pw:confidenceScore", label: "confidenceScore", comment: "Required: 0.0–1.0 confidence of this assertion (Phase 2 cardinality = 1).", domain: "pw:Statement", range: "xsd:float", functional: true },
  { iri: "pw:statementStatus", label: "statementStatus", comment: "Required: StatusActive / StatusSuperseded / StatusContested / StatusRetracted.", domain: "pw:Statement", range: "xsd:string", functional: true },
  { iri: "pw:sourceSystem", label: "sourceSystem", comment: "Required: provenance system identifier (Phase 1 CR-1-VER-06 vocabulary).", domain: "pw:Statement", range: "xsd:string", functional: true },
  { iri: "pw:resolutionStrategy", label: "resolutionStrategy", comment: "Required when resolved; uses Phase 0 §0.4.3 5-strategy hierarchy enum.", domain: "pw:ContradictionLog", range: "xsd:string", functional: true },
  { iri: "pw:termAction", label: "termAction", comment: "Required: TermCreated / TermRenamed / TermDeprecated / TermRemoved (Phase 1 §1.4).", domain: "pw:TermVersionLog", range: "xsd:string", functional: true },
  { iri: "pw:termActionDate", label: "termActionDate", comment: "Required: when the term action occurred.", domain: "pw:TermVersionLog", range: "xsd:date", functional: true },

  // Temporal Reasoning Data Properties (15)
  { iri: "pw:startedAt", label: "startedAt", comment: "When the interaction began (Phase 2 cardinality 0..1).", domain: "pw:Interaction", range: "xsd:dateTime", functional: true },
  { iri: "pw:endedAt", label: "endedAt", comment: "When the interaction ended; must be >= startedAt (Phase 1 CR-1-TMP-06).", domain: "pw:Interaction", range: "xsd:dateTime", functional: true },
  { iri: "pw:enteredAt", label: "enteredAt", comment: "Required: when contact entered this funnel stage (Phase 2 cardinality = 1).", domain: "pw:FunnelStageTenure", range: "xsd:dateTime", functional: true },
  { iri: "pw:exitedAt", label: "exitedAt", comment: "Null = currently in stage; must be >= enteredAt (Phase 1 CR-1-TMP-04).", domain: "pw:FunnelStageTenure", range: "xsd:dateTime", functional: true },
  { iri: "pw:supersededAt", label: "supersededAt", comment: "Transaction-time timestamp for bi-temporal model; must be >= validFrom (Phase 1 §1.10).", domain: "pw:Statement", range: "xsd:dateTime", functional: true },
  { iri: "pw:halfLifeDays", label: "halfLifeDays", comment: "Required: decay half-life in days; must be > 0 (Phase 1 §1.10).", domain: "pw:DecayProfile", range: "xsd:positiveInteger", functional: true },
  { iri: "pw:decayFunctionType", label: "decayFunctionType", comment: "Required: exponential | linear | step | sigmoid (Phase 1 §1.10).", domain: "pw:DecayProfile", range: "xsd:string", functional: true },
  { iri: "pw:temporalWindowDays", label: "temporalWindowDays", comment: "Recency filter window in days (Phase 0 §0.5).", domain: "owl:unionOf(pw:TargetingRule,pw:FollowUpRule)", range: "xsd:positiveInteger", functional: true },
  { iri: "pw:fluentName", label: "fluentName", comment: "Required: name of the fluent tracked by this state log entry.", domain: "pw:StateLog", range: "xsd:string", functional: true },
  { iri: "pw:initiatedAt", label: "initiatedAt", comment: "Required: when this fluent became true.", domain: "pw:StateLog", range: "xsd:dateTime", functional: true },
  { iri: "pw:terminatedAt", label: "terminatedAt", comment: "Null = fluent currently holds; must be >= initiatedAt (Phase 1 §1.10).", domain: "pw:StateLog", range: "xsd:dateTime", functional: true },
  { iri: "pw:assessedAt", label: "assessedAt", comment: "Required: when the ESG assessment was performed.", domain: "pw:AssessmentNode", range: "xsd:dateTime", functional: true },
  { iri: "pw:validUntil", label: "validUntil", comment: "Assessment expiry; must be >= assessedAt.", domain: "pw:AssessmentNode", range: "xsd:dateTime", functional: true },
  { iri: "pw:executedAt", label: "executedAt", comment: "Required: when outreach was executed on this channel.", domain: "pw:ChannelExecution", range: "xsd:dateTime", functional: true },
  { iri: "pw:nextEligibleAt", label: "nextEligibleAt", comment: "Earliest re-contact timestamp; prevents over-contact (Phase 0 §0.5).", domain: "pw:Contact", range: "xsd:dateTime", functional: true },

  // Phase 1 ESG Data Properties
  { iri: "pw:esgAssessmentValue", label: "esgAssessmentValue", comment: "Numeric value of an ESG assessment score or calculated metric (Phase 1 §5).", domain: "owl:unionOf(pw:AssessmentScore,pw:CalculatedValue)", range: "xsd:decimal", functional: true },
  { iri: "pw:esgReportingDate", label: "esgReportingDate", comment: "Date when the ESG reporting value was captured (Phase 1 §5).", domain: "pw:ReportingValue", range: "xsd:date", functional: true },
  { iri: "pw:esgCategoryLabel", label: "esgCategoryLabel", comment: "Display label for an ESG category or category group (Phase 1 §5).", domain: "owl:unionOf(pw:EsgCategory,pw:EsgCategoryGroup)", range: "xsd:string", functional: true },
  { iri: "pw:sdgNumber", label: "sdgNumber", comment: "UN SDG number (1-17) for a Sustainable Development Goal target (Phase 1 §5).", domain: "pw:SdgTarget", range: "xsd:integer", functional: true },
  { iri: "pw:sdgLabel", label: "sdgLabel", comment: "Display label for a UN SDG target (Phase 1 §5).", domain: "pw:SdgTarget", range: "xsd:string", functional: true },
  { iri: "pw:maturityLevelValue", label: "maturityLevelValue", comment: "Numeric value of a maturity level (0-4) (Phase 1 §5).", domain: "pw:MaturityLevel", range: "xsd:integer", functional: true },
  { iri: "pw:maturityLevelLabel", label: "maturityLevelLabel", comment: "Display label for a maturity level (Phase 1 §5).", domain: "pw:MaturityLevel", range: "xsd:string", functional: true },
  { iri: "pw:currentMaturityValue", label: "currentMaturityValue", comment: "Current maturity score for a category maturity assessment (Phase 1 §5).", domain: "pw:CategoryMaturity", range: "xsd:decimal", functional: true },
  { iri: "pw:targetMaturityValue", label: "targetMaturityValue", comment: "Target maturity score for a category maturity assessment (Phase 1 §5).", domain: "pw:CategoryMaturity", range: "xsd:decimal", functional: true },
  { iri: "pw:esgWeightValue", label: "esgWeightValue", comment: "Numeric weight for an ESG category in scoring (Phase 1 §5).", domain: "pw:EsgWeight", range: "xsd:float", functional: true },
  { iri: "pw:disclosureStandardName", label: "disclosureStandardName", comment: "Name of the disclosure standard (GRI, ESRS, SASB, BRSR, IFRS) (Phase 1 §5).", domain: "pw:DisclosureStandard", range: "xsd:string", functional: true },
  { iri: "pw:waterUsageVolume", label: "waterUsageVolume", comment: "Water consumption volume in cubic meters (Phase 1 ESG resource tracking).", domain: "pw:WaterUsage", range: "xsd:decimal", functional: true },
  { iri: "pw:wasteOutputVolume", label: "wasteOutputVolume", comment: "Waste output volume in metric tonnes (Phase 1 ESG resource tracking).", domain: "pw:WasteOutput", range: "xsd:decimal", functional: true },
  { iri: "pw:energyConsumption", label: "energyConsumption", comment: "Energy consumption in MWh for resource unit tracking (Phase 1 ESG resource tracking).", domain: "pw:ResourceUnit", range: "xsd:decimal", functional: true },
  { iri: "pw:floorWeight", label: "floorWeight", comment: "Minimum weight floor for decay profile; signal never drops below this value (Phase 0 §0.5).", domain: "pw:DecayProfile", range: "xsd:float", functional: true },
];

export interface NamedIndividualDeclaration {
  iri: string;
  label: string;
  classIri: string;
  sameAs?: string;
}

export const NAMED_INDIVIDUAL_DECLARATIONS: NamedIndividualDeclaration[] = [
  // Brands (3)
  { iri: "pw:BrandOnesource", label: "Onesource", classIri: "pw:Brand" },
  { iri: "pw:BrandSnowkap", label: "Snowkap", classIri: "pw:Brand", sameAs: "snowkap:SnowkapPlatform" },
  { iri: "pw:BrandProcure", label: "Procure", classIri: "pw:Brand" },

  // Funnel Stages (3)
  { iri: "pw:StageAwareness", label: "Awareness (Top of Funnel)", classIri: "pw:FunnelStage" },
  { iri: "pw:StageConsideration", label: "Consideration (Mid Funnel)", classIri: "pw:FunnelStage" },
  { iri: "pw:StageConversion", label: "Conversion (Bottom of Funnel)", classIri: "pw:FunnelStage" },

  // Deal Stages (8)
  { iri: "pw:DealStageProposalRequested", label: "Proposal Requested", classIri: "pw:DealStage" },
  { iri: "pw:DealStageProposalShared", label: "Proposal Shared", classIri: "pw:DealStage" },
  { iri: "pw:DealStageProposalRevision", label: "Proposal Revision", classIri: "pw:DealStage" },
  { iri: "pw:DealStageItDueDiligence", label: "IT Due Diligence", classIri: "pw:DealStage" },
  { iri: "pw:DealStageNegotiation", label: "Commercial Negotiation", classIri: "pw:DealStage" },
  { iri: "pw:DealStageWon", label: "Won", classIri: "pw:DealStage" },
  { iri: "pw:DealStageLost", label: "Lost", classIri: "pw:DealStage" },
  { iri: "pw:DealStageWentCold", label: "Went Cold", classIri: "pw:DealStage" },

  // Buyer Roles (5)
  { iri: "pw:RoleEconomicBuyer", label: "Economic Buyer", classIri: "pw:BuyerRole" },
  { iri: "pw:RoleChampion", label: "Champion", classIri: "pw:BuyerRole" },
  { iri: "pw:RolePowerUser", label: "Power User", classIri: "pw:BuyerRole" },
  { iri: "pw:RoleBlocker", label: "Blocker", classIri: "pw:BuyerRole" },
  { iri: "pw:RoleEndUser", label: "End User", classIri: "pw:BuyerRole" },

  // Porter's Forces (5)
  { iri: "pw:ForceThreatOfNewEntrants", label: "Threat of New Entrants", classIri: "pw:PortersForce" },
  { iri: "pw:ForceBargainingPowerOfSuppliers", label: "Bargaining Power of Suppliers", classIri: "pw:PortersForce" },
  { iri: "pw:ForceBargainingPowerOfBuyers", label: "Bargaining Power of Buyers", classIri: "pw:PortersForce" },
  { iri: "pw:ForceThreatOfSubstitutes", label: "Threat of Substitutes", classIri: "pw:PortersForce" },
  { iri: "pw:ForceCompetitiveRivalry", label: "Competitive Rivalry", classIri: "pw:PortersForce" },

  // PESTEL Factors (6)
  { iri: "pw:FactorPolitical", label: "Political", classIri: "pw:PestelFactor" },
  { iri: "pw:FactorEconomic", label: "Economic", classIri: "pw:PestelFactor" },
  { iri: "pw:FactorSocial", label: "Social", classIri: "pw:PestelFactor" },
  { iri: "pw:FactorTechnological", label: "Technological", classIri: "pw:PestelFactor" },
  { iri: "pw:FactorEnvironmental", label: "Environmental", classIri: "pw:PestelFactor" },
  { iri: "pw:FactorLegal", label: "Legal", classIri: "pw:PestelFactor" },

  // Signal Tranches (3)
  { iri: "pw:Tranche1Business", label: "Tranche 1: Business Signals", classIri: "pw:SignalTranche" },
  { iri: "pw:Tranche2Sustainability", label: "Tranche 2: Sustainability Signals", classIri: "pw:SignalTranche" },
  { iri: "pw:Tranche3SupplyChain", label: "Tranche 3: Supply Chain Signals", classIri: "pw:SignalTranche" },

  // Big Five Traits (5)
  { iri: "pw:TraitOpenness", label: "Openness to Experience", classIri: "pw:BigFiveTrait" },
  { iri: "pw:TraitConscientiousness", label: "Conscientiousness", classIri: "pw:BigFiveTrait" },
  { iri: "pw:TraitExtraversion", label: "Extraversion", classIri: "pw:BigFiveTrait" },
  { iri: "pw:TraitAgreeableness", label: "Agreeableness", classIri: "pw:BigFiveTrait" },
  { iri: "pw:TraitNeuroticism", label: "Neuroticism", classIri: "pw:BigFiveTrait" },

  // Communication Styles (4)
  { iri: "pw:StyleDataDriven", label: "Data-Driven", classIri: "pw:CommunicationStyle" },
  { iri: "pw:StyleRelationshipDriven", label: "Relationship-Driven", classIri: "pw:CommunicationStyle" },
  { iri: "pw:StyleVisionDriven", label: "Vision-Driven", classIri: "pw:CommunicationStyle" },
  { iri: "pw:StyleProcessDriven", label: "Process-Driven", classIri: "pw:CommunicationStyle" },

  // Decision Patterns (4)
  { iri: "pw:PatternAnalytical", label: "Analytical", classIri: "pw:DecisionPattern" },
  { iri: "pw:PatternIntuitive", label: "Intuitive", classIri: "pw:DecisionPattern" },
  { iri: "pw:PatternConsensusSeeking", label: "Consensus-Seeking", classIri: "pw:DecisionPattern" },
  { iri: "pw:PatternDirective", label: "Directive", classIri: "pw:DecisionPattern" },

  // BMC Blocks (9)
  { iri: "pw:BmcKeyPartners", label: "Key Partners", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcKeyActivities", label: "Key Activities", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcKeyResources", label: "Key Resources", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcValuePropositions", label: "Value Propositions", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcCustomerSegments", label: "Customer Segments", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcChannels", label: "Channels", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcCustomerRelationships", label: "Customer Relationships", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcRevenueStreams", label: "Revenue Streams", classIri: "pw:BmcBlock" },
  { iri: "pw:BmcCostStructure", label: "Cost Structure", classIri: "pw:BmcBlock" },

  // ESG Domains (3)
  { iri: "pw:DomainEnvironmental", label: "Environmental", classIri: "pw:EsgDomain" },
  { iri: "pw:DomainSocial", label: "Social", classIri: "pw:EsgDomain" },
  { iri: "pw:DomainGovernance", label: "Governance", classIri: "pw:EsgDomain" },

  // ESG Maturity Levels (5)
  { iri: "pw:MaturityLevel0", label: "Level 0: Nonexistent", classIri: "pw:MaturityLevel" },
  { iri: "pw:MaturityLevel1", label: "Level 1: Reactive", classIri: "pw:MaturityLevel" },
  { iri: "pw:MaturityLevel2", label: "Level 2: Structured", classIri: "pw:MaturityLevel" },
  { iri: "pw:MaturityLevel3", label: "Level 3: Integrated", classIri: "pw:MaturityLevel" },
  { iri: "pw:MaturityLevel4", label: "Level 4: Optimized", classIri: "pw:MaturityLevel" },

  // Disclosure Standards (5 — Phase 1 adds IFRS)
  { iri: "pw:StandardGRI", label: "GRI Standards", classIri: "pw:DisclosureStandard" },
  { iri: "pw:StandardESRS", label: "ESRS", classIri: "pw:DisclosureStandard" },
  { iri: "pw:StandardSASB", label: "SASB Standards", classIri: "pw:DisclosureStandard" },
  { iri: "pw:StandardBRSR", label: "BRSR (India)", classIri: "pw:DisclosureStandard" },
  { iri: "pw:StandardIFRS", label: "IFRS Sustainability Disclosure Standards", classIri: "pw:DisclosureStandard" },

  // SDG Targets (15)
  { iri: "pw:SDG1", label: "SDG 1: No Poverty", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG2", label: "SDG 2: Zero Hunger", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG3", label: "SDG 3: Good Health", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG5", label: "SDG 5: Gender Equality", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG6", label: "SDG 6: Clean Water", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG7", label: "SDG 7: Affordable Energy", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG8", label: "SDG 8: Decent Work", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG9", label: "SDG 9: Industry Innovation", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG10", label: "SDG 10: Reduced Inequalities", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG11", label: "SDG 11: Sustainable Cities", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG12", label: "SDG 12: Responsible Consumption", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG13", label: "SDG 13: Climate Action", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG15", label: "SDG 15: Life on Land", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG16", label: "SDG 16: Peace & Justice", classIri: "pw:SdgTarget" },
  { iri: "pw:SDG17", label: "SDG 17: Partnerships", classIri: "pw:SdgTarget" },

  // Statement Statuses (4)
  { iri: "pw:StatusActive", label: "Active", classIri: "pw:StatementStatus" },
  { iri: "pw:StatusSuperseded", label: "Superseded", classIri: "pw:StatementStatus" },
  { iri: "pw:StatusContested", label: "Contested", classIri: "pw:StatementStatus" },
  { iri: "pw:StatusRetracted", label: "Retracted", classIri: "pw:StatementStatus" },

  // Resolution Strategies (5)
  { iri: "pw:StrategyManualOverride", label: "Manual Override", classIri: "pw:ResolutionStrategy" },
  { iri: "pw:StrategySourcePriority", label: "Source Priority", classIri: "pw:ResolutionStrategy" },
  { iri: "pw:StrategyConfidence", label: "Confidence Score", classIri: "pw:ResolutionStrategy" },
  { iri: "pw:StrategyRecency", label: "Recency", classIri: "pw:ResolutionStrategy" },
  { iri: "pw:StrategyConsensus", label: "Consensus", classIri: "pw:ResolutionStrategy" },

  // Term Actions (4)
  { iri: "pw:ActionTermCreated", label: "Term Created", classIri: "pw:TermAction" },
  { iri: "pw:ActionTermRenamed", label: "Term Renamed", classIri: "pw:TermAction" },
  { iri: "pw:ActionTermDeprecated", label: "Term Deprecated", classIri: "pw:TermAction" },
  { iri: "pw:ActionTermRemoved", label: "Term Removed", classIri: "pw:TermAction" },

  // Allen Relations — 13 (7 base + 6 inverses, per Phase 0 §0.5.2)
  { iri: "pw:AllenBefore", label: "Before", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenAfter", label: "After (inverse of Before)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenMeets", label: "Meets", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenMetBy", label: "Met By (inverse of Meets)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenOverlaps", label: "Overlaps", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenOverlappedBy", label: "Overlapped By (inverse of Overlaps)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenStarts", label: "Starts", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenStartedBy", label: "Started By (inverse of Starts)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenDuring", label: "During", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenContains", label: "Contains (inverse of During)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenFinishes", label: "Finishes", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenFinishedBy", label: "Finished By (inverse of Finishes)", classIri: "pw:AllenRelation" },
  { iri: "pw:AllenEquals", label: "Equals", classIri: "pw:AllenRelation" },

  // Decay Profiles — 5 (Phase 0 §0.5.4)
  { iri: "pw:DecayContactEngagement", label: "Contact Engagement Decay (30d half-life, exponential)", classIri: "pw:DecayProfile" },
  { iri: "pw:DecayMarketSignal", label: "Market Signal Decay (90d half-life, exponential)", classIri: "pw:DecayProfile" },
  { iri: "pw:DecayFinancial", label: "Financial Decay (180d T_max, linear)", classIri: "pw:DecayProfile" },
  { iri: "pw:DecayTechStack", label: "Tech Stack Decay (validity window + 1yr grace, step)", classIri: "pw:DecayProfile" },
  { iri: "pw:DecayRegulatoryCompliance", label: "Regulatory Compliance Decay (~21d to 50%, logarithmic)", classIri: "pw:DecayProfile" },

  // Decay Function Types — 4 (Phase 1 §1.10)
  { iri: "pw:DecayExponential", label: "Exponential Decay", classIri: "pw:DecayFunctionType" },
  { iri: "pw:DecayLinear", label: "Linear Decay", classIri: "pw:DecayFunctionType" },
  { iri: "pw:DecayLogarithmic", label: "Logarithmic Decay", classIri: "pw:DecayFunctionType" },
  { iri: "pw:DecayStep", label: "Step Function Decay", classIri: "pw:DecayFunctionType" },

  // Event Calculus Predicates — 5 (Phase 0 §0.5.5)
  { iri: "pw:ECHappens", label: "Happens(event, time)", classIri: "pw:StateTransitionRule" },
  { iri: "pw:ECInitiates", label: "Initiates(event, fluent, time)", classIri: "pw:StateTransitionRule" },
  { iri: "pw:ECTerminates", label: "Terminates(event, fluent, time)", classIri: "pw:StateTransitionRule" },
  { iri: "pw:ECHoldsAt", label: "HoldsAt(fluent, time)", classIri: "pw:StateTransitionRule" },
  { iri: "pw:ECClipped", label: "Clipped(t1, fluent, t2)", classIri: "pw:StateTransitionRule" },

  // Source Systems — 12 (Phase 0 §0.4.1 base + Phase 1 CR-1-VER-06 expanded vocabulary)
  { iri: "pw:SourceManual", label: "Manual (priority 1)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceNotion", label: "Notion (priority 2)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceSupabase", label: "Supabase (priority 3)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceHubspot", label: "HubSpot (priority 4)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceBrevo", label: "Brevo (priority 5)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceUnipile", label: "Unipile (priority 6)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceLlm", label: "LLM (priority 7)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceScraper", label: "Scraper (priority 8)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceApollo", label: "Apollo (Phase 1 CR-1-VER-06)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourcePinecone", label: "Pinecone (Phase 1 CR-1-VER-06)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceMailwarm", label: "Mailwarm (Phase 1 CR-1-VER-06)", classIri: "pw:StatementStatus" },
  { iri: "pw:SourceQev", label: "QEV Analytics (Phase 1 CR-1-VER-06)", classIri: "pw:StatementStatus" },

  // Domain Modules — 8 (Phase 0 modularization plan)
  { iri: "pw:ModuleMarket", label: "pw-market", classIri: "pw:Organization" },
  { iri: "pw:ModuleCore", label: "pw-core", classIri: "pw:Organization" },
  { iri: "pw:ModulePerson", label: "pw-person", classIri: "pw:Organization" },
  { iri: "pw:ModuleProduct", label: "pw-product", classIri: "pw:Organization" },
  { iri: "pw:ModuleSales", label: "pw-sales", classIri: "pw:Organization" },
  { iri: "pw:ModulePmf", label: "pw-pmf", classIri: "pw:Organization" },
  { iri: "pw:ModuleCrm", label: "pw-crm", classIri: "pw:Organization" },
  { iri: "pw:ModuleEsg", label: "pw-esg", classIri: "pw:Organization" },

  // Cross-Domain State Transition Rules (Phase 0 §0.5.5)
  { iri: "pw:RuleDiscoveryCallCompleted", label: "DiscoveryCallCompleted -> InConsideration", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleProposalSent", label: "ProposalSent -> InConversion", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleDealWon", label: "DealWon -> IsCustomer", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleDealLost", label: "DealLost -> IsLost", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleUnsubscribed", label: "Unsubscribed -> IsOptedOut", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleReEngaged", label: "ReEngaged -> InAwareness", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleEnrichmentCompleted", label: "EnrichmentCompleted -> HasCurrentProfile", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RulePersonaReassessed", label: "PersonaReassessed -> HasPersonaMapping(new)", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleFeatureShipped", label: "FeatureShipped -> FeatureAvailable", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleObjectionLogged", label: "ObjectionLogged -> HasOpenObjection", classIri: "pw:StateTransitionRule" },
  { iri: "pw:RuleAssessmentCompleted", label: "AssessmentCompleted -> HasCurrentAssessment", classIri: "pw:StateTransitionRule" },
];

export interface SnowkapBridgeMapping {
  snowkapIri: string;
  pwType: string;
  pwRelation?: string;
  pwTarget?: string;
}

export const SNOWKAP_BRIDGE_MAPPINGS: SnowkapBridgeMapping[] = [
  // Brand linkage
  { snowkapIri: "pw:BrandSnowkap", pwType: "sameAs", pwTarget: "snowkap:SnowkapPlatform" },

  // Module alignment (10 modules)
  { snowkapIri: "snowkap:Module01CompanyOnboarding", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module02EsgTemplates", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module03Scope3Calculator", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module04SupplierOnboarding", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module05QuestionnaireBuilder", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module06FrameworkAutomation", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module07DocumentRepository", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module08AuditTrail", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module09AiCopilot", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },
  { snowkapIri: "snowkap:Module10TargetSettingBi", pwType: "pw:Module", pwRelation: "pw:belongsToBrand", pwTarget: "pw:BrandSnowkap" },

  // Persona alignment (8 personas)
  { snowkapIri: "snowkap:PersonaVpEsg", pwType: "pw:Persona", pwRelation: "pw:hasBuyerRole", pwTarget: "pw:RoleEconomicBuyer" },
  { snowkapIri: "snowkap:PersonaCfo", pwType: "pw:Persona", pwRelation: "pw:hasBuyerRole", pwTarget: "pw:RoleEconomicBuyer" },
  { snowkapIri: "snowkap:PersonaEsgManager", pwType: "pw:Persona", pwRelation: "pw:hasBuyerRole", pwTarget: "pw:RoleChampion" },
  { snowkapIri: "snowkap:PersonaProcurement", pwType: "pw:Persona", pwRelation: "pw:hasBuyerRole", pwTarget: "pw:RoleChampion" },
  { snowkapIri: "snowkap:PersonaEhsPlant", pwType: "pw:Persona", pwRelation: "pw:hasBuyerRole", pwTarget: "pw:RoleChampion" },
  { snowkapIri: "snowkap:PersonaAuditor", pwType: "pw:Persona" },
  { snowkapIri: "snowkap:PersonaSupplier", pwType: "pw:Persona" },
  { snowkapIri: "snowkap:PersonaIt", pwType: "pw:Persona" },

  // Competitor alignment (5)
  { snowkapIri: "snowkap:CompetitorConsultants", pwType: "pw:CompetitorClass" },
  { snowkapIri: "snowkap:CompetitorReportingPlatforms", pwType: "pw:CompetitorClass" },
  { snowkapIri: "snowkap:CompetitorCarbonAccounting", pwType: "pw:CompetitorClass" },
  { snowkapIri: "snowkap:CompetitorSupplierEsgTools", pwType: "pw:CompetitorClass" },
  { snowkapIri: "snowkap:CompetitorRatingsPlatforms", pwType: "pw:CompetitorClass" },
];

export const SNOWKAP_PREDICATE_ALIGNMENTS: { snowkap: string; pw: string }[] = [
  { snowkap: "snowkap:hasModule", pw: "pw:hasModule" },
  { snowkap: "snowkap:hasCapability", pw: "pw:hasFeature" },
  { snowkap: "snowkap:benefitsPersona", pw: "pw:resonatesWithPersona" },
  { snowkap: "snowkap:hasDemoTrack", pw: "pw:hasDemoTrack" },
  { snowkap: "snowkap:hasWeakness", pw: "pw:description" },
  { snowkap: "snowkap:facesObjection", pw: "pw:extractsObjection" },
  { snowkap: "snowkap:targetsIndustry", pw: "pw:operatesInIndustry" },
  { snowkap: "snowkap:coversFramework", pw: "pw:enablesValueClaim" },
];

export const SERIALIZATION_STATISTICS = {
  namespaces: 13,
  classes: 128,
  objectProperties: 118,
  dataProperties: 82,
  namedIndividuals: 165,
  snowkapBridgeMappings: 33,
  functionalPropertyMarkers: 35,
  equivalentClassEnumerated: 13,
  esgClasses: 22,
  esgObjectProperties: 29,
  esgNamedIndividuals: 29,
  versioningClasses: 7,
  versioningObjectProperties: 5,
  versioningDataProperties: 8,
  versioningNamedIndividuals: 13,
  temporalClasses: 8,
  temporalObjectProperties: 8,
  temporalDataProperties: 16,
  temporalNamedIndividuals: 44,
  phase0Constraints: 38,
  phase0ConstraintPerspectives: 7,
  phase1Constraints: 47,
  phase1ConstraintPerspectives: 7,
  allenRelations: 13,
  decayProfiles: 5,
  decayFunctionTypes: 4,
  eventCalculusPredicates: 5,
  sourceSystemIndividuals: 12,
  domainModuleIndividuals: 8,
  stateTransitionRules: 11,
  cascadingInvalidationChains: 6,
  phase1SuperclassDeclarations: 9,
  totalTurtleStatements: 1120,
};

export interface Phase1Constraint {
  id: string;
  perspective: string;
  description: string;
  table: string;
  constraintType: string;
  extendsPhase0?: string;
}

export const PHASE1_CONSTRAINTS: Phase1Constraint[] = [
  // Internet Research (6)
  { id: "CR-1-IR-01", perspective: "Internet Research", description: "Porter's force values must use canonical 5-force enum URIs", table: "porters_analysis", constraintType: "CHECK enum" },
  { id: "CR-1-IR-02", perspective: "Internet Research", description: "PESTEL factor values must use canonical 6-factor enum URIs", table: "pestel_analysis", constraintType: "CHECK enum" },
  { id: "CR-1-IR-03", perspective: "Internet Research", description: "BMC block values must use canonical 9-block enum URIs", table: "bmc_analysis", constraintType: "CHECK enum" },
  { id: "CR-1-IR-04", perspective: "Internet Research", description: "Signal tranche assignment must use canonical tranche URIs", table: "signal", constraintType: "CHECK enum" },
  { id: "CR-1-IR-05", perspective: "Internet Research", description: "SASB classification must reference valid SASB industry code", table: "sasb_classification", constraintType: "FK + CHECK" },
  { id: "CR-1-IR-06", perspective: "Internet Research", description: "News article source system must use Phase 1 expanded vocabulary", table: "news_article", constraintType: "CHECK enum", extendsPhase0: "CR-0-VER-02" },

  // PMF Qualification (5)
  { id: "CR-1-PMF-01", perspective: "PMF Qualification", description: "Buyer role values must use canonical 5-role enum URIs", table: "persona_mapping", constraintType: "CHECK enum" },
  { id: "CR-1-PMF-02", perspective: "PMF Qualification", description: "Brand references must use canonical brand URIs (Onesource, Snowkap, Procure)", table: "icp_segment", constraintType: "CHECK enum" },
  { id: "CR-1-PMF-03", perspective: "PMF Qualification", description: "PMF matrix cell must reference valid segment FK", table: "pmf_matrix_cell", constraintType: "FK + NOT NULL" },
  { id: "CR-1-PMF-04", perspective: "PMF Qualification", description: "PMF matrix cell must reference valid persona FK", table: "pmf_matrix_cell", constraintType: "FK + NOT NULL" },
  { id: "CR-1-PMF-05", perspective: "PMF Qualification", description: "Targeting rule must reference valid PMF matrix cell FK", table: "targeting_rule", constraintType: "FK + NOT NULL" },

  // Segmentation (5)
  { id: "CR-1-SEG-01", perspective: "Segmentation", description: "Class names must follow PascalCase naming convention", table: "ontology_class", constraintType: "TRIGGER (naming)" },
  { id: "CR-1-SEG-02", perspective: "Segmentation", description: "Property names must follow camelCase naming convention", table: "ontology_property", constraintType: "TRIGGER (naming)" },
  { id: "CR-1-SEG-03", perspective: "Segmentation", description: "Each canonical class must have exactly one canonical label (no duplicates)", table: "ontology_class", constraintType: "UNIQUE" },
  { id: "CR-1-SEG-04", perspective: "Segmentation", description: "Each synonym alias must be unique within its domain module", table: "synonym_mapping", constraintType: "UNIQUE" },
  { id: "CR-1-SEG-05", perspective: "Segmentation", description: "Module namespace assignment must use canonical module URIs (pw-core, pw-market, etc.)", table: "ontology_class", constraintType: "CHECK enum" },

  // Campaigns (5)
  { id: "CR-1-CMP-01", perspective: "Campaigns", description: "Funnel stage values must use canonical 3-stage enum URIs", table: "sending_domain", constraintType: "CHECK enum" },
  { id: "CR-1-CMP-02", perspective: "Campaigns", description: "Engagement event type values must use canonical event type vocabulary", table: "engagement_event", constraintType: "CHECK enum" },
  { id: "CR-1-CMP-03", perspective: "Campaigns", description: "Channel type values must use canonical channel vocabulary (email, linkedin, phone, sms)", table: "channel_execution", constraintType: "CHECK enum" },
  { id: "CR-1-CMP-04", perspective: "Campaigns", description: "Execution status values must use canonical status vocabulary (pending, sent, delivered, bounced, failed)", table: "channel_execution", constraintType: "CHECK enum" },
  { id: "CR-1-CMP-05", perspective: "Campaigns", description: "Warmup status values must use canonical warmup vocabulary (cold, warming, warm, hot)", table: "sending_domain", constraintType: "CHECK enum" },

  // CRM Activity (12)
  { id: "CR-1-CRM-01", perspective: "CRM Activity", description: "Deal stage values must use canonical 8-stage enum URIs", table: "deal", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-02", perspective: "CRM Activity", description: "Big Five trait names must use canonical 5-trait enum URIs", table: "big_five_profile", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-03", perspective: "CRM Activity", description: "Communication style values must use canonical 4-style enum URIs", table: "person_profile", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-04", perspective: "CRM Activity", description: "Decision pattern values must use canonical 4-pattern enum URIs", table: "person_profile", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-05", perspective: "CRM Activity", description: "ESG domain values must use canonical 3-domain enum URIs", table: "esg_assessment", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-06", perspective: "CRM Activity", description: "Maturity level values must use canonical 5-level enum URIs (0-4)", table: "category_maturity", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-07", perspective: "CRM Activity", description: "SDG target references must use canonical SDG URIs (SDG1-SDG17)", table: "esg_category", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-08", perspective: "CRM Activity", description: "Disclosure standard references must use canonical standard URIs (GRI, ESRS, SASB, BRSR, IFRS)", table: "reporting_value", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-09", perspective: "CRM Activity", description: "Seniority level values must use canonical seniority vocabulary (C-level, VP, Director, Manager, Individual Contributor)", table: "person_profile", constraintType: "CHECK enum" },
  { id: "CR-1-CRM-10", perspective: "CRM Activity", description: "Company readiness score components must be valid JSON with required signal tranche keys", table: "company_readiness_score", constraintType: "CHECK (JSON)" },
  { id: "CR-1-CRM-11", perspective: "CRM Activity", description: "Contact score value must be between 0 and 100", table: "contact_score", constraintType: "CHECK range" },
  { id: "CR-1-CRM-12", perspective: "CRM Activity", description: "ESG assessment validation view: all categories assessed with valid maturity levels", table: "esg_assessment", constraintType: "VIEW (validation)" },

  // Temporal Reasoning (7)
  { id: "CR-1-TMP-01", perspective: "Temporal Reasoning", description: "Allen relation values must use canonical 13-relation enum URIs", table: "temporal_relation", constraintType: "CHECK enum" },
  { id: "CR-1-TMP-02", perspective: "Temporal Reasoning", description: "Decay function type must use canonical 4-type enum URIs (exponential, linear, logarithmic, step)", table: "decay_profile", constraintType: "CHECK enum" },
  { id: "CR-1-TMP-03", perspective: "Temporal Reasoning", description: "Decay half-life must be positive (> 0)", table: "decay_profile", constraintType: "CHECK range", extendsPhase0: "CR-0-TMP-03" },
  { id: "CR-1-TMP-04", perspective: "Temporal Reasoning", description: "FunnelStageTenure enteredAt must precede exitedAt (when both present)", table: "funnel_stage_tenure", constraintType: "CHECK interval" },
  { id: "CR-1-TMP-05", perspective: "Temporal Reasoning", description: "StateLog initiatedAt must precede terminatedAt (when both present)", table: "state_log", constraintType: "CHECK interval" },
  { id: "CR-1-TMP-06", perspective: "Temporal Reasoning", description: "Interaction startedAt must precede endedAt (when both present)", table: "interaction", constraintType: "CHECK interval" },
  { id: "CR-1-TMP-07", perspective: "Temporal Reasoning", description: "Bi-temporal consistency: supersededAt must be >= validFrom", table: "statement", constraintType: "CHECK interval", extendsPhase0: "CR-0-TMP-01" },

  // Term Versioning & Contradiction (7)
  { id: "CR-1-VER-01", perspective: "Term Versioning", description: "Statement status must use canonical Phase 1 enum URIs (StatusActive, StatusSuperseded, StatusContested, StatusRetracted)", table: "statement", constraintType: "CHECK enum", extendsPhase0: "CR-0-VER-03" },
  { id: "CR-1-VER-02", perspective: "Term Versioning", description: "Resolution strategy must use canonical Phase 1 enum URIs", table: "contradiction_log", constraintType: "CHECK enum", extendsPhase0: "CR-0-VER-07" },
  { id: "CR-1-VER-03", perspective: "Term Versioning", description: "Term version log actions must use canonical vocabulary (TermCreated, TermRenamed, TermDeprecated, TermRemoved)", table: "term_version_log", constraintType: "CHECK enum" },
  { id: "CR-1-VER-04", perspective: "Term Versioning", description: "Deprecated terms must have a redirect to replacement canonical term", table: "term_version_log", constraintType: "CHECK (conditional NOT NULL)" },
  { id: "CR-1-VER-05", perspective: "Term Versioning", description: "No orphan synonyms: every synonym must resolve to a non-deprecated canonical class", table: "synonym_mapping", constraintType: "VIEW (validation)" },
  { id: "CR-1-VER-06", perspective: "Term Versioning", description: "Source system values must use Phase 1 expanded vocabulary (adds apollo, pinecone, mailwarm, qev)", table: "statement", constraintType: "CHECK enum", extendsPhase0: "CR-0-VER-02" },
  { id: "CR-1-VER-07", perspective: "Term Versioning", description: "Term version log entries must carry a timestamp and author for audit trail", table: "term_version_log", constraintType: "CHECK (NOT NULL audit)" },
];
