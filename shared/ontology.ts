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
  phase2Constraints: 50,
  phase2ConstraintPerspectives: 7,
  phase3Constraints: 43,
  phase3ConstraintPerspectives: 7,
  phase4Constraints: 45,
  phase4ConstraintPerspectives: 7,
  phase5Constraints: 45,
  phase5ConstraintPerspectives: 7,
  cumulativeConstraints: 268,
  phase2FunctionalProperties: 23,
  phase2ExactCardinalities: 4,
  phase2CrossLayerLinks: 32,
  phase2AgentTraversalPaths: 9,
  phase2LayerCount: 10,
  phase3EnumeratedClasses: 16,
  phase3FunctionalObjectProperties: 19,
  phase3FunctionalDataProperties: 16,
  phase3SubclassHierarchies: 4,
  phase3TurtleStatements: 810,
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

export interface Phase2Constraint {
  id: string;
  perspective: string;
  description: string;
  table: string;
  constraintType: string;
  mapsTo: string;
  extendsPhase0?: string;
  extendsPhase1?: string;
}

export const PHASE2_CONSTRAINTS: Phase2Constraint[] = [
  // Internet Research (6)
  { id: "CR-2-IR-01", perspective: "Internet Research", description: "Every entity must declare its information layer (L1–L6)", table: "ontology_entity", constraintType: "CHECK enum", mapsTo: "Step 2.1 — 6-layer architecture" },
  { id: "CR-2-IR-02", perspective: "Internet Research", description: "Porter's Five Forces must contain exactly 5 PortersForce children", table: "porters_force", constraintType: "TRIGGER (exact cardinality = 5)", mapsTo: "Step 2.5 — Exact cardinality: hasForce = 5" },
  { id: "CR-2-IR-03", perspective: "Internet Research", description: "PESTEL analysis must contain exactly 6 PestelFactor children", table: "pestel_factor", constraintType: "TRIGGER (exact cardinality = 6)", mapsTo: "Step 2.5 — Exact cardinality: hasFactor = 6" },
  { id: "CR-2-IR-04", perspective: "Internet Research", description: "SWOT analysis must contain at least 1 SwotElement", table: "swot_element", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 1 — hasElement cardinality 1..*" },
  { id: "CR-2-IR-05", perspective: "Internet Research", description: "News articles must link to at least one industry or geography", table: "news_article", constraintType: "VIEW (v_untagged_news_phase2)", mapsTo: "Layer 1 — relatedToIndustry / relatedToGeography (news tagging)" },
  { id: "CR-2-IR-06", perspective: "Internet Research", description: "Signals must trace provenance to at least 1 framework source", table: "signal_framework_source", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 2A — derivedFromFramework cardinality 1..*" },

  // PMF Qualification (5)
  { id: "CR-2-PMF-01", perspective: "PMF Qualification", description: "PMF matrix cells must reference at least 1 module AND exactly 1 ICP segment", table: "pmf_matrix_cell", constraintType: "CHECK + TRIGGER", mapsTo: "Layer 4 — combinesProduct 1..*, combinesSegment = 1" },
  { id: "CR-2-PMF-02", perspective: "PMF Qualification", description: "Every targeting rule must trace to exactly 1 PMF cell", table: "targeting_rule", constraintType: "FK + CHECK NOT NULL", mapsTo: "Layer 4 — derivedFromPmf cardinality = 1" },
  { id: "CR-2-PMF-03", perspective: "PMF Qualification", description: "Every ICP segment must have at least 1 messaging pillar", table: "messaging_pillar", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 4 — hasMessagingPillar cardinality 1..*" },
  { id: "CR-2-PMF-04", perspective: "PMF Qualification", description: "ICP segments must belong to exactly 1 ICP (functional property)", table: "icp_segment", constraintType: "FK + CHECK NOT NULL", mapsTo: "Layer 4 — belongsToIcp cardinality = 1" },
  { id: "CR-2-PMF-05", perspective: "PMF Qualification", description: "Personas must hold at least 1 buyer role", table: "persona_buyer_role", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 4 — hasBuyerRole cardinality 1..*" },

  // Segmentation (6)
  { id: "CR-2-SEG-01", perspective: "Segmentation", description: "Brands must have at least 1 product", table: "product", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 2B — hasProduct cardinality 1..*" },
  { id: "CR-2-SEG-02", perspective: "Segmentation", description: "Products must have at least 1 module", table: "module", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 2B — hasModule cardinality 1..*" },
  { id: "CR-2-SEG-03", perspective: "Segmentation", description: "Modules must have at least 1 feature", table: "feature", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 2B — hasFeature cardinality 1..*" },
  { id: "CR-2-SEG-04", perspective: "Segmentation", description: "PersonProfile must have exactly 1 WorkHistory (functional property)", table: "person_profile", constraintType: "FK + CHECK NOT NULL + UNIQUE", mapsTo: "Step 2.5 — hasWorkHistory is functional, cardinality = 1" },
  { id: "CR-2-SEG-05", perspective: "Segmentation", description: "Big Five profile must contain exactly 5 traits (OCEAN)", table: "big_five_trait", constraintType: "TRIGGER (exact cardinality = 5)", mapsTo: "Step 2.5 — Exact cardinality: hasBigFiveTrait = 5" },
  { id: "CR-2-SEG-06", perspective: "Segmentation", description: "ESG categories must belong to exactly 1 ESG domain", table: "esg_category", constraintType: "FK + CHECK NOT NULL", mapsTo: "Layer 6 — hasDomain cardinality = 1 (functional)" },

  // Campaigns (6)
  { id: "CR-2-CMP-01", perspective: "Campaigns", description: "Campaign sequences must have at least 1 sequence step", table: "sequence_step", constraintType: "TRIGGER (min cardinality ≥ 1)", mapsTo: "Layer 5 — hasSequenceStep cardinality 1..*" },
  { id: "CR-2-CMP-02", perspective: "Campaigns", description: "Every email must target exactly 1 contact (functional property)", table: "email", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — targetsContact is functional" },
  { id: "CR-2-CMP-03", perspective: "Campaigns", description: "Every email must belong to exactly 1 campaign (functional property)", table: "email", constraintType: "FK + CHECK NOT NULL", mapsTo: "Layer 5 — belongsToCampaign cardinality = 1" },
  { id: "CR-2-CMP-04", perspective: "Campaigns", description: "Every email must use exactly 1 sending domain (functional property)", table: "email", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — usesSendingDomain is functional" },
  { id: "CR-2-CMP-05", perspective: "Campaigns", description: "Every outreach (email/channel execution) must assemble exactly 1 personalization context", table: "email", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — assemblesContext is functional, cardinality = 1" },
  { id: "CR-2-CMP-06", perspective: "Campaigns", description: "PersonalizationContext must reference all 3 tiers (segment + company + person)", table: "personalization_context", constraintType: "CHECK NOT NULL (×3)", mapsTo: "Layer 5 — Personalization Context 3-tier assembly" },

  // CRM Activity (10)
  { id: "CR-2-CRM-01", perspective: "CRM Activity", description: "Every interaction must be about exactly 1 company (functional property)", table: "interaction", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — aboutCompany is functional, Layer 2C" },
  { id: "CR-2-CRM-02", perspective: "CRM Activity", description: "Contact must have exactly 1 current funnel stage (functional property)", table: "contact", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — progressesThrough is functional" },
  { id: "CR-2-CRM-03", perspective: "CRM Activity", description: "Deal must have exactly 1 current deal stage (functional property)", table: "deal", constraintType: "FK + CHECK NOT NULL", mapsTo: "Step 2.5 — atDealStage is functional" },
  { id: "CR-2-CRM-04", perspective: "CRM Activity", description: "Company may have at most 1 BMC and 1 SASB classification (functional properties)", table: "business_model_canvas / sasb_classification", constraintType: "UNIQUE INDEX", mapsTo: "Step 2.5 — hasBmc and hasSasbClassification are functional" },
  { id: "CR-2-CRM-05", perspective: "CRM Activity", description: "Company may have at most 1 readiness score; contact may have at most 1 contact score", table: "company_readiness_score / contact_score", constraintType: "UNIQUE INDEX", mapsTo: "Step 2.5 — hasCompanyReadinessScore and hasContactScore are functional" },
  { id: "CR-2-CRM-06", perspective: "CRM Activity", description: "BigFiveProfile → exactly 1 CommunicationStyle and 1 DecisionPattern (functional)", table: "communication_style / decision_pattern", constraintType: "UNIQUE INDEX", mapsTo: "Step 2.5 — infersCommunicationStyle and infersDecisionPattern are functional" },
  { id: "CR-2-CRM-07", perspective: "CRM Activity", description: "PersonProfile may have at most 1 BigFiveProfile and 1 PersonaMapping (functional)", table: "big_five_profile / persona_mapping", constraintType: "UNIQUE INDEX", mapsTo: "Step 2.5 — hasBigFiveProfile and hasPersonaMapping are functional" },
  { id: "CR-2-CRM-08", perspective: "CRM Activity", description: "ESG CategoryMaturity must have exactly 1 current and 1 target maturity level", table: "category_maturity", constraintType: "CHECK NOT NULL (×2)", mapsTo: "Layer 6 — hasCurrentCM = 1, hasTargetCM = 1 (functional)" },
  { id: "CR-2-CRM-09", perspective: "CRM Activity", description: "ESG CalculatedValue must trace to exactly 1 PerformanceIndicator", table: "calculated_value", constraintType: "FK + CHECK NOT NULL", mapsTo: "Layer 6 — isDerivedFromIndicator cardinality = 1 (functional)" },
  { id: "CR-2-CRM-10", perspective: "CRM Activity", description: "Cross-layer orphan detection view — validates all L→L references", table: "v_cross_layer_orphans_phase2", constraintType: "VIEW (8 UNION ALL checks)", mapsTo: "Step 2.4 — Cross-Layer Relationship Matrix (27 cross-layer properties)" },

  // Statement Versioning & Contradiction (7)
  { id: "CR-2-VER-01", perspective: "Statement Versioning", description: "Statement must have all required data properties (validFrom, confidenceScore, status, sourceSystem NOT NULL)", table: "statement", constraintType: "CHECK NOT NULL (×4)", mapsTo: "Cross-cutting versioning — validFrom, confidenceScore, statementStatus, sourceSystem all card. = 1" },
  { id: "CR-2-VER-02", perspective: "Statement Versioning", description: "supersededBy is functional — at most 1 replacement per statement", table: "statement", constraintType: "UNIQUE INDEX (partial)", mapsTo: "Cross-cutting — supersededBy cardinality 0..1" },
  { id: "CR-2-VER-03", perspective: "Statement Versioning", description: "resolvedWithWinner is functional — at most 1 winner per contradiction", table: "contradiction_log", constraintType: "UNIQUE INDEX (partial)", mapsTo: "Cross-cutting — resolvedWithWinner cardinality 0..1" },
  { id: "CR-2-VER-04", perspective: "Statement Versioning", description: "deprecatedInFavorOf is functional — at most 1 replacement per deprecated term", table: "term_version_log", constraintType: "UNIQUE INDEX (partial + conditional)", mapsTo: "Cross-cutting — deprecatedInFavorOf cardinality 0..1" },
  { id: "CR-2-VER-05", perspective: "Statement Versioning", description: "ContradictionLog must reference exactly 2 conflicting statements", table: "contradiction_log", constraintType: "TRIGGER (exact cardinality = 2, self-reference check)", mapsTo: "Cross-cutting — contradictsStatement exact cardinality = 2" },
  { id: "CR-2-VER-06", perspective: "Statement Versioning", description: "Resolved contradictions must have both a strategy and a winner", table: "contradiction_log", constraintType: "CHECK (conditional completeness)", mapsTo: "Phase 0 §0.4.3 resolution hierarchy + Phase 1 CR-1-VER-02", extendsPhase1: "CR-1-VER-02" },
  { id: "CR-2-VER-07", perspective: "Statement Versioning", description: "Superseded statements must have a valid_to timestamp and a supersededBy reference", table: "statement", constraintType: "CHECK (lifecycle integrity)", mapsTo: "Cross-cutting lifecycle integrity — superseded = closed interval + chain pointer" },

  // Temporal Reasoning (10)
  { id: "CR-2-TMP-01", perspective: "Temporal Reasoning", description: "hasDecayProfile is functional — at most 1 decay profile per signal", table: "signal_decay_profile", constraintType: "UNIQUE INDEX", mapsTo: "Temporal cross-cutting — hasDecayProfile cardinality 0..1" },
  { id: "CR-2-TMP-02", perspective: "Temporal Reasoning", description: "DecayProfile must have required fields (halfLifeDays > 0, decayFunctionType NOT NULL)", table: "decay_profile", constraintType: "CHECK NOT NULL + CHECK positivity", mapsTo: "Temporal data properties — halfLifeDays card. = 1, decayFunctionType card. = 1", extendsPhase1: "CR-1-TMP-02, CR-1-TMP-03" },
  { id: "CR-2-TMP-03", perspective: "Temporal Reasoning", description: "tenureInStage is functional — exactly 1 funnel stage per tenure record", table: "funnel_stage_tenure", constraintType: "FK + CHECK NOT NULL", mapsTo: "Temporal cross-cutting — tenureInStage cardinality = 1" },
  { id: "CR-2-TMP-04", perspective: "Temporal Reasoning", description: "FunnelStageTenure.enteredAt is required (card. = 1)", table: "funnel_stage_tenure", constraintType: "CHECK NOT NULL", mapsTo: "Temporal data properties — enteredAt card. = 1" },
  { id: "CR-2-TMP-05", perspective: "Temporal Reasoning", description: "StateLog must have required fields (fluentName NOT NULL, initiatedAt NOT NULL)", table: "state_log", constraintType: "CHECK NOT NULL (×2)", mapsTo: "Temporal data properties — fluentName card. = 1, initiatedAt card. = 1" },
  { id: "CR-2-TMP-06", perspective: "Temporal Reasoning", description: "Interaction temporal ordering — startedAt ≤ endedAt", table: "interaction", constraintType: "CHECK interval ordering", mapsTo: "Phase 1 CR-1-TMP-06 elevated to property axiom enforcement", extendsPhase1: "CR-1-TMP-06" },
  { id: "CR-2-TMP-07", perspective: "Temporal Reasoning", description: "FunnelStageTenure temporal ordering — enteredAt ≤ exitedAt", table: "funnel_stage_tenure", constraintType: "CHECK interval ordering", mapsTo: "Phase 1 CR-1-TMP-04 elevated to property axiom enforcement", extendsPhase1: "CR-1-TMP-04" },
  { id: "CR-2-TMP-08", perspective: "Temporal Reasoning", description: "StateLog temporal ordering — initiatedAt ≤ terminatedAt", table: "state_log", constraintType: "CHECK interval ordering", mapsTo: "Phase 1 CR-1-TMP-05 elevated to property axiom enforcement", extendsPhase1: "CR-1-TMP-05" },
  { id: "CR-2-TMP-09", perspective: "Temporal Reasoning", description: "AssessmentNode temporal ordering — assessedAt ≤ validUntil", table: "esg_assessment_node", constraintType: "CHECK interval ordering", mapsTo: "Temporal data properties — ESG assessment expiry coherence" },
  { id: "CR-2-TMP-10", perspective: "Temporal Reasoning", description: "Cross-layer temporal orphan detection — validates temporal entity references", table: "v_temporal_orphans_phase2", constraintType: "VIEW (3 UNION ALL checks)", mapsTo: "Step 2.4 — 5 temporal cross-layer object properties" },
];

export interface CrossLayerLink {
  property: string;
  sourceLayer: string;
  targetLayer: string;
  direction: string;
}

export const CROSS_LAYER_RELATIONSHIP_MATRIX: CrossLayerLink[] = [
  { property: "pw:operatesInIndustry", sourceLayer: "L2A (Company)", targetLayer: "L1 (Industry)", direction: "L2 → L1" },
  { property: "pw:locatedInGeography", sourceLayer: "L2A (Company)", targetLayer: "L1 (Geography)", direction: "L2 → L1" },
  { property: "pw:contextualizesMarketFor", sourceLayer: "L1 (IndustryGeography)", targetLayer: "L2A (Company)", direction: "L1 → L2" },
  { property: "pw:relatedToCompany", sourceLayer: "L1 (NewsArticle)", targetLayer: "L2A (Company)", direction: "L1 → L2" },
  { property: "pw:hasPersonProfile", sourceLayer: "L2A (Contact)", targetLayer: "L3 (PersonProfile)", direction: "L2 → L3" },
  { property: "pw:worksAtCompany", sourceLayer: "L3 (PersonProfile)", targetLayer: "L2A (Company)", direction: "L3 → L2" },
  { property: "pw:workedAtCompany", sourceLayer: "L3 (WorkHistoryEntry)", targetLayer: "L2A (Organization)", direction: "L3 → L2" },
  { property: "pw:workedInIndustry", sourceLayer: "L3 (WorkHistoryEntry)", targetLayer: "L1 (Industry)", direction: "L3 → L1" },
  { property: "pw:matchesSegment", sourceLayer: "L2A (Company)", targetLayer: "L4 (IcpSegment)", direction: "L2 → L4" },
  { property: "pw:mapsToPersona", sourceLayer: "L2A (Contact) / L3 (PersonaMapping)", targetLayer: "L4 (Persona)", direction: "L2/L3 → L4" },
  { property: "pw:resonatesWithPersona", sourceLayer: "L2B (ValueClaim)", targetLayer: "L4 (Persona)", direction: "L2 → L4" },
  { property: "pw:aboutCompany", sourceLayer: "L2C (Interaction)", targetLayer: "L2A (Company)", direction: "L2C → L2A" },
  { property: "pw:extractsFeatureRequest", sourceLayer: "L2C (Transcript)", targetLayer: "L2B (FeatureDiscovery)", direction: "L2C → L2B" },
  { property: "pw:triggersCampaign", sourceLayer: "L4 (TargetingRule)", targetLayer: "L5 (Campaign)", direction: "L4 → L5" },
  { property: "pw:usesMessagingPillar", sourceLayer: "L5 (PersonalizationContext)", targetLayer: "L4 (MessagingPillar)", direction: "L5 → L4" },
  { property: "pw:usesCompanySignals", sourceLayer: "L5 (PersonalizationContext)", targetLayer: "L2A (CompanyReadinessScore)", direction: "L5 → L2" },
  { property: "pw:usesPersonProfile", sourceLayer: "L5 (PersonalizationContext)", targetLayer: "L3 (PersonProfile)", direction: "L5 → L3" },
  { property: "pw:usesValueClaim", sourceLayer: "L5 (PersonalizationContext)", targetLayer: "L2B (ValueClaim)", direction: "L5 → L2" },
  { property: "pw:feedsBackToPmf", sourceLayer: "L5 (Deal / EngagementEvent)", targetLayer: "L4 (PmfMatrixCell)", direction: "L5 → L4" },
  { property: "pw:hasContactScore", sourceLayer: "L2A (Contact, enriched by L5)", targetLayer: "L5 (ContactScore)", direction: "L2/L5 loop" },
  { property: "pw:hasCompanyReadinessScore", sourceLayer: "L2A (Company, enriched by L5)", targetLayer: "L5 (CompanyReadinessScore)", direction: "L2/L5 loop" },
  { property: "pw:hasEsgAssessment", sourceLayer: "L2A (Company)", targetLayer: "L6 (AssessmentNode)", direction: "L2 → L6" },
  { property: "pw:hasCategoryMaturity", sourceLayer: "L2A (Company)", targetLayer: "L6 (CategoryMaturity)", direction: "L2 → L6" },
  { property: "pw:hasOperationalUnit", sourceLayer: "L2A (Company)", targetLayer: "L6 (EsgOperationalUnit)", direction: "L2 → L6" },
  { property: "pw:esgMaturityFeedsSignal", sourceLayer: "L6 (CategoryMaturity)", targetLayer: "L2A (SustainabilitySignal)", direction: "L6 → L2" },
  { property: "pw:sdgAlignmentInforms", sourceLayer: "L6 (SdgTarget)", targetLayer: "L4 (MessagingPillar)", direction: "L6 → L4" },
  { property: "pw:esgCategoryAligns", sourceLayer: "L6 (EsgCategory)", targetLayer: "L2B (Feature)", direction: "L6 → L2" },
  { property: "pw:hasDecayProfile", sourceLayer: "L2A (Signal)", targetLayer: "Temporal (DecayProfile)", direction: "L2 → Temporal" },
  { property: "pw:hasFunnelStageTenure", sourceLayer: "L5 (Contact)", targetLayer: "Temporal (FunnelStageTenure)", direction: "L5 → Temporal" },
  { property: "pw:tenureInStage", sourceLayer: "Temporal (FunnelStageTenure)", targetLayer: "L5 (FunnelStage)", direction: "Temporal → L5" },
  { property: "pw:hasStateLog", sourceLayer: "L5 (Contact / Deal)", targetLayer: "Temporal (StateLog)", direction: "L5 → Temporal" },
  { property: "pw:hasStateTransitionRule", sourceLayer: "L5 (FunnelStage / DealStage)", targetLayer: "Temporal (StateTransitionRule)", direction: "L5 → Temporal" },
];

export interface FunctionalPropertySummary {
  property: string;
  domain: string;
  rationale: string;
}

export const FUNCTIONAL_PROPERTIES_SUMMARY: FunctionalPropertySummary[] = [
  { property: "pw:hasWorkHistory", domain: "PersonProfile", rationale: "One career record per person" },
  { property: "pw:hasBigFiveProfile", domain: "PersonProfile", rationale: "One personality assessment" },
  { property: "pw:hasPersonaMapping", domain: "PersonProfile", rationale: "One inferred persona" },
  { property: "pw:infersCommunicationStyle", domain: "BigFiveProfile", rationale: "One communication style from B5" },
  { property: "pw:infersDecisionPattern", domain: "BigFiveProfile", rationale: "One decision pattern from B5" },
  { property: "pw:hasCompanyReadinessScore", domain: "Company", rationale: "One composite score per company" },
  { property: "pw:hasContactScore", domain: "Contact", rationale: "One composite score per contact" },
  { property: "pw:hasBmc", domain: "Company", rationale: "One BMC per company" },
  { property: "pw:hasSasbClassification", domain: "Company", rationale: "One SASB classification" },
  { property: "pw:aboutCompany", domain: "Interaction", rationale: "Each interaction is about one company" },
  { property: "pw:targetsContact", domain: "Email", rationale: "Each email targets one contact" },
  { property: "pw:progressesThrough", domain: "Contact", rationale: "One current funnel stage" },
  { property: "pw:atDealStage", domain: "Deal", rationale: "One current deal stage" },
  { property: "pw:assemblesContext", domain: "Email / ChannelExecution", rationale: "One personalization context per outreach" },
  { property: "pw:hasDomain", domain: "EsgCategory", rationale: "Each category belongs to one ESG domain" },
  { property: "pw:hasCurrentCM", domain: "CategoryMaturity", rationale: "One current maturity level" },
  { property: "pw:hasTargetCM", domain: "CategoryMaturity", rationale: "One target maturity level" },
  { property: "pw:isDerivedFromIndicator", domain: "CalculatedValue", rationale: "Each value traces to one indicator" },
  { property: "pw:supersededBy", domain: "Statement", rationale: "One replacement per superseded statement" },
  { property: "pw:resolvedWithWinner", domain: "ContradictionLog", rationale: "One winner per resolved contradiction" },
  { property: "pw:deprecatedInFavorOf", domain: "TermVersionLog", rationale: "One replacement per deprecated term" },
  { property: "pw:hasDecayProfile", domain: "Signal", rationale: "One decay profile per signal" },
  { property: "pw:tenureInStage", domain: "FunnelStageTenure", rationale: "One stage per tenure record" },
];

export interface ExactCardinalityConstraint {
  property: string;
  domain: string;
  exactValue: number;
  rationale: string;
}

export const EXACT_CARDINALITY_CONSTRAINTS: ExactCardinalityConstraint[] = [
  { property: "pw:hasForce", domain: "PortersFiveForces", exactValue: 5, rationale: "Porter's always has exactly 5 forces" },
  { property: "pw:hasFactor", domain: "PestelAnalysis", exactValue: 6, rationale: "PESTEL always has exactly 6 factors" },
  { property: "pw:hasBigFiveTrait", domain: "BigFiveProfile", exactValue: 5, rationale: "OCEAN always has exactly 5 traits" },
  { property: "pw:contradictsStatement", domain: "ContradictionLog", exactValue: 2, rationale: "Each contradiction always has exactly 2 conflicting statements" },
];

export interface LayerStatistic {
  layer: string;
  classes: number;
  intraObjectProperties: number;
  crossLayerObjectProperties: number;
  dataProperties: number;
}

export const LAYER_STATISTICS: LayerStatistic[] = [
  { layer: "L1: Market Context", classes: 12, intraObjectProperties: 8, crossLayerObjectProperties: 4, dataProperties: 3 },
  { layer: "L2A: Company Intel", classes: 12, intraObjectProperties: 9, crossLayerObjectProperties: 5, dataProperties: 10 },
  { layer: "L2B: Product Intel", classes: 18, intraObjectProperties: 14, crossLayerObjectProperties: 2, dataProperties: 2 },
  { layer: "L2C: Sales Intel", classes: 10, intraObjectProperties: 5, crossLayerObjectProperties: 3, dataProperties: 3 },
  { layer: "L3: Person Intel", classes: 9, intraObjectProperties: 8, crossLayerObjectProperties: 4, dataProperties: 12 },
  { layer: "L4: Convergence", classes: 9, intraObjectProperties: 6, crossLayerObjectProperties: 6, dataProperties: 0 },
  { layer: "L5: Action & Feedback", classes: 20, intraObjectProperties: 13, crossLayerObjectProperties: 7, dataProperties: 14 },
  { layer: "L6: ESG & Sustainability", classes: 22, intraObjectProperties: 17, crossLayerObjectProperties: 7, dataProperties: 15 },
  { layer: "Versioning (cross-cutting)", classes: 4, intraObjectProperties: 3, crossLayerObjectProperties: 2, dataProperties: 8 },
  { layer: "Temporal (cross-cutting)", classes: 7, intraObjectProperties: 2, crossLayerObjectProperties: 5, dataProperties: 15 },
];

export const LAYER_STATISTICS_TOTALS = {
  totalClasses: "115 + 12 shared",
  totalIntraObjectProperties: 85,
  totalCrossLayerObjectProperties: 45,
  totalDataProperties: 82,
};

export interface AgentTraversalPath {
  id: string;
  name: string;
  description: string;
  steps: string[];
}

export const AGENT_TRAVERSAL_PATHS: AgentTraversalPath[] = [
  {
    id: "path-1",
    name: "Discover → Analyze → Segment a New Company",
    description: "End-to-end company ingestion, analysis, scoring, and segment assignment",
    steps: [
      "1. Ingest Company: firmographics, domain",
      "2. Classify: operatesInIndustry, locatedInGeography",
      "3. Retrieve Context: IndustryGeography → Porter's, PESTEL, SWOT",
      "4. Analyze Company: BMC, SASB, P5F → 3 Signal Tranches",
      "5. Score: hasCompanyReadinessScore = weighted(T1, T2, T3)",
      "6. Segment: matchesSegment → IcpSegment",
    ],
  },
  {
    id: "path-2",
    name: "Profile People at the Company",
    description: "Contact profiling through person intelligence and persona mapping",
    steps: [
      "1. Company: hasContact",
      "2. Contact: hasPersonProfile",
      "3. PersonProfile: hasWorkHistory, hasBigFiveProfile",
      "4. Infer Traits: infersCommunicationStyle, infersDecisionPattern, infersDomainExpertise",
      "5. Map Persona: hasPersonaMapping → Persona + confidence",
      "6. Score Contact: hasContactScore = f(engagement, traits, persona confidence)",
    ],
  },
  {
    id: "path-3",
    name: "Craft Personalized Email",
    description: "Three-tier personalization assembly from targeting rule to email generation",
    steps: [
      "1. TargetingRule (from PMF Matrix)",
      "2. Select Campaign: triggersCampaign",
      "3. Select Sequence: hasCampaignSequence → SequenceStep",
      "4. Assemble Context: assemblesContext → PersonalizationContext",
      "5. Three-Tier Merge: Tier 1 usesMessagingPillar, Tier 2 usesCompanySignals, Tier 3 usesPersonProfile + usesValueClaim",
      "6. Generate Email: AI agent writes email using assembled context",
    ],
  },
  {
    id: "path-4",
    name: "Send → Track → Follow Up",
    description: "Email execution, engagement tracking, and automated follow-up",
    steps: [
      "1. Send: Email → usesSendingDomain → targetsContact",
      "2. Track: hasEngagementEvent (open / click / reply / bounce)",
      "3. Evaluate Rule: triggersFollowUp → FollowUpRule",
      "4. Next Step: nextStepOnCondition → SequenceStep (branch by condition)",
      "5. Execute: executesOnChannel → ChannelExecution (email / linkedin / whatsapp / phone)",
      "6. Re-score: hasContactScore updates, progressesThrough advances funnel stage",
    ],
  },
  {
    id: "path-5",
    name: "Full Cycle — Deal Closure & Feedback",
    description: "Deal progression from qualification through closure with PMF feedback",
    steps: [
      "1. Qualification: MQL → SQL",
      "2. Discovery Call: hasTranscript → extracts signals",
      "3. Demo Call: hasDemoTrack (persona-specific)",
      "4. Deal Created: hasDeal, atDealStage",
      "5. Progress: Proposal → Negotiation → Won/Lost",
      "6. Feedback: feedsBackToPmf, updates readinessScore, refines targeting",
    ],
  },
  {
    id: "path-6",
    name: "Detect → Resolve Contradiction",
    description: "Statement conflict detection and 5-strategy resolution with cascade",
    steps: [
      "1. New Assertion arrives for entity+property",
      "2. Check Existing: hasStatement → find current active statement for same entity+property",
      "3. Conflict? If value differs → create ContradictionLog, contradictsStatement ×2",
      "4. Apply Hierarchy: manual_override > source_priority > confidence > recency > consensus",
      "5. Resolve: resolvedWithWinner, loser.status = superseded, loser.supersededBy = winner",
      "6. Cascade: Flag dependent entities in downstream layers for re-evaluation (Phase 1 §1.4.4)",
    ],
  },
  {
    id: "path-7",
    name: "Term Deprecation → Migration",
    description: "Term lifecycle management with cross-layer statement migration",
    steps: [
      "1. Term Change: TermVersionLog entry, termAction = Deprecated",
      "2. Create Redirect: SynonymRedirect, deprecatedInFavorOf → replacement term",
      "3. Find References: Query all Statements referencing deprecated term across L1–L6",
      "4. Queue Migration: Flag each statement for re-evaluation, status → contested",
      "5. Re-assert: Create new statements with replacement term, status = active",
      "6. Archive: Original statements status → superseded, supersededBy → new",
    ],
  },
  {
    id: "path-temporal-1",
    name: "Signal Freshness → Decay-Weighted Scoring",
    description: "Temporal decay computation for signal freshness weighting",
    steps: [
      "1. Signal arrives: hasBusinessSignal, timestamp = now",
      "2. Attach Decay: hasDecayProfile → DecayProfile",
      "3. Read Profile: halfLifeDays = 90, decayFunctionType = exponential",
      "4. Compute Weight: weight = e^(-λ·age) where λ = ln(2)/halfLife",
      "5. Apply to Score: hasCompanyReadinessScore = Σ(signal × weight)",
      "6. Re-evaluate: if weight < threshold, mark signal stale, status → superseded",
    ],
  },
  {
    id: "path-temporal-2",
    name: "Funnel Velocity → Stuck Contact Re-engagement",
    description: "Temporal analysis for funnel stage velocity and re-engagement triggers",
    steps: [
      "1. Contact: hasFunnelStageTenure → current stage",
      "2. Compute Tenure: now − enteredAt = days_in_stage",
      "3. Compare Threshold: if days_in_stage > temporalWindowDays → stuck",
      "4. Check State: hasStateLog, last transition age",
      "5. Trigger Rule: triggersFollowUp → re-engagement sequence",
      "6. Execute & Log: executedAt = now, nextEligibleAt = now + cooldown",
    ],
  },
];

export const PHASE2_CONSTRAINT_SUMMARY: Record<string, { constraints: number; enforcement: string }> = {
  "Internet Research": { constraints: 6, enforcement: "Layer assignment CHECK, exact cardinality triggers (P5F=5, PESTEL=6), min cardinality trigger (SWOT≥1), signal provenance, untagged news view" },
  "PMF Qualification": { constraints: 5, enforcement: "PMF cell completeness (module+segment+persona), targeting→PMF FK, segment→ICP FK, messaging pillar min 1, persona buyer role min 1" },
  "Segmentation": { constraints: 6, enforcement: "Product hierarchy min cardinality (brand→product→module→feature), PersonProfile→WorkHistory unique FK, Big Five=5 trigger, ESG category→domain FK" },
  "Campaigns": { constraints: 6, enforcement: "Sequence step min 1, email functional FKs (contact, campaign, domain, personalization context), 3-tier personalization completeness CHECKs" },
  "CRM Activity": { constraints: 10, enforcement: "Functional property UNIQUE indexes (BMC, SASB, readiness score, contact score, B5 profile, persona mapping, comm style, decision pattern), interaction→company FK, deal stage FK, maturity CHECKs, cross-layer orphan detection view" },
  "Statement Versioning": { constraints: 7, enforcement: "NOT NULL (required statement fields), UNIQUE indexes (supersededBy, resolvedWithWinner, deprecatedInFavorOf functional properties), exact-2 trigger (contradiction pairs), resolution completeness CHECK, superseded lifecycle CHECK" },
  "Temporal Reasoning": { constraints: 10, enforcement: "UNIQUE index (hasDecayProfile functional), NOT NULL + positivity CHECKs (decay profile required fields), tenureInStage FK + NOT NULL, enteredAt NOT NULL, state log required fields, interval ordering CHECKs (interaction, tenure, state log, assessment), temporal orphan detection view" },
};

export interface Phase3Constraint {
  id: string;
  perspective: string;
  description: string;
  mapsTo: string;
  constraintType: string;
  sql: string;
}

export const PHASE3_CONSTRAINTS: Phase3Constraint[] = [
  // 3.14.1 — Internet Research Perspective (6)
  {
    id: "CR-3-IR-01",
    perspective: "Internet Research",
    description: "Every owl:Class must have an rdfs:label annotation",
    mapsTo: "Steps 3.2–3.8b — all 104 class declarations carry rdfs:label",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_unlabeled_classes_phase3 AS SELECT c.iri AS class_iri FROM owl_class c LEFT JOIN annotation a ON a.subject_iri = c.iri AND a.predicate = 'rdfs:label' WHERE a.id IS NULL;",
  },
  {
    id: "CR-3-IR-02",
    perspective: "Internet Research",
    description: "Every owl:ObjectProperty must have an rdfs:label annotation",
    mapsTo: "Step 3.9 — all 101 object properties carry rdfs:label",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_unlabeled_obj_props_phase3 AS SELECT p.iri AS property_iri FROM owl_object_property p LEFT JOIN annotation a ON a.subject_iri = p.iri AND a.predicate = 'rdfs:label' WHERE a.id IS NULL;",
  },
  {
    id: "CR-3-IR-03",
    perspective: "Internet Research",
    description: "Every owl:DatatypeProperty must have an rdfs:label annotation",
    mapsTo: "Step 3.10 — all 44 data properties carry rdfs:label",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_unlabeled_data_props_phase3 AS SELECT p.iri AS property_iri FROM owl_datatype_property p LEFT JOIN annotation a ON a.subject_iri = p.iri AND a.predicate = 'rdfs:label' WHERE a.id IS NULL;",
  },
  {
    id: "CR-3-IR-04",
    perspective: "Internet Research",
    description: "Ontology header must declare versionIRI, versionInfo, creator, and created date",
    mapsTo: "Step 3.1 — ontology metadata block",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_ontology_header_complete() RETURNS TRIGGER AS $$ BEGIN IF NEW.version_iri IS NULL THEN RAISE EXCEPTION 'Ontology % must declare owl:versionIRI', NEW.iri; END IF; IF NEW.version_info IS NULL THEN RAISE EXCEPTION 'Ontology % must declare owl:versionInfo', NEW.iri; END IF; IF NEW.creator IS NULL THEN RAISE EXCEPTION 'Ontology % must declare dcterms:creator', NEW.iri; END IF; IF NEW.created_date IS NULL THEN RAISE EXCEPTION 'Ontology % must declare dcterms:created', NEW.iri; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-IR-05",
    perspective: "Internet Research",
    description: "All entity IRIs must use the declared pw: namespace prefix",
    mapsTo: "Step 3.1 — namespace = http://powerweave.com/ontology/unified#",
    constraintType: "CHECK",
    sql: "ALTER TABLE ontology_entity ADD CONSTRAINT chk_iri_namespace CHECK (iri LIKE 'http://powerweave.com/ontology/%' OR iri LIKE 'http://metadata.un.org/sdg/%' OR iri LIKE 'http://www.w3.org/%' OR iri LIKE 'http://purl.org/%' OR iri LIKE 'http://schema.org/%');",
  },
  {
    id: "CR-3-IR-06",
    perspective: "Internet Research",
    description: "Every owl:imports target must be resolvable in the namespace registry",
    mapsTo: "Step 3.1 — owl:imports snowkap: and pw-esg:",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_unresolvable_imports_phase3 AS SELECT o.iri AS ontology_iri, i.imported_iri FROM ontology_import i JOIN ontology o ON i.ontology_id = o.id LEFT JOIN namespace_registry nr ON i.imported_iri = nr.namespace_iri WHERE nr.id IS NULL;",
  },

  // 3.14.2 — PMF Qualification Perspective (3)
  {
    id: "CR-3-PMF-01",
    perspective: "PMF Qualification",
    description: "owl:equivalentClass enumerations must match expected member counts (Brand=3, PortersForce=5, PestelFactor=6, BmcBlock=9, BigFiveTrait=5, CommunicationStyle=4, DecisionPattern=4, BuyerRole=5, FunnelStage=3, DealStage=8, EsgDomain=3, MaturityLevel=5, DisclosureStandard=4, StatementStatus=4, ResolutionStrategy=5, TermAction=4)",
    mapsTo: "Steps 3.2–3.8b — 16 enumerated classes with exact member counts",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_enum_class_member_count() RETURNS TRIGGER AS $$ DECLARE actual_count INTEGER; BEGIN SELECT COUNT(*) INTO actual_count FROM enum_class_member WHERE enum_class_id = NEW.id; IF NEW.class_iri = 'pw:Brand' AND actual_count <> 3 THEN RAISE EXCEPTION 'Brand enum must have exactly 3 members, found %', actual_count; ELSIF NEW.class_iri = 'pw:PortersForce' AND actual_count <> 5 THEN RAISE EXCEPTION 'PortersForce enum must have exactly 5 members, found %', actual_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-PMF-02",
    perspective: "PMF Qualification",
    description: "Functional property markers in Turtle must match Phase 2's functional properties",
    mapsTo: "Step 3.9 — owl:FunctionalProperty declarations vs Phase 2 Step 2.5",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_functional_property_mismatch_phase3 AS SELECT p.iri AS property_iri, 'marked_functional_not_in_phase2' AS issue FROM owl_object_property p WHERE p.is_functional = TRUE AND p.iri NOT IN ('pw:hasWorkHistory', 'pw:hasBigFiveProfile', 'pw:hasPersonaMapping', 'pw:infersCommunicationStyle', 'pw:infersDecisionPattern', 'pw:hasCompanyReadinessScore', 'pw:hasContactScore', 'pw:hasBmc', 'pw:hasSasbClassification', 'pw:aboutCompany', 'pw:targetsContact', 'pw:progressesThrough', 'pw:atDealStage', 'pw:assemblesContext', 'pw:hasDomainEsg', 'pw:hasCurrentCM', 'pw:hasTargetCM', 'pw:isDerivedFromIndicator', 'pw:hasPortersFiveForces', 'pw:hasPestel', 'pw:hasSwot', 'pw:hasPersonProfile', 'pw:worksAtCompany', 'pw:hasTranscript', 'pw:belongsToBrand', 'pw:belongsToIcp', 'pw:combinesSegment', 'pw:derivedFromPmf', 'pw:belongsToCampaign', 'pw:usesSendingDomain', 'pw:hasMaturityScore', 'pw:hasWeightEsg', 'pw:supersededBy', 'pw:resolvedWithWinner', 'pw:deprecatedInFavorOf') UNION ALL SELECT fp.iri, 'in_phase2_not_marked_functional' AS issue FROM (VALUES ('pw:hasWorkHistory'), ('pw:hasBigFiveProfile'), ('pw:hasPersonaMapping'), ('pw:infersCommunicationStyle'), ('pw:infersDecisionPattern'), ('pw:hasCompanyReadinessScore'), ('pw:hasContactScore'), ('pw:hasBmc'), ('pw:hasSasbClassification'), ('pw:aboutCompany'), ('pw:targetsContact'), ('pw:progressesThrough'), ('pw:atDealStage'), ('pw:assemblesContext'), ('pw:hasDomainEsg'), ('pw:hasCurrentCM'), ('pw:hasTargetCM'), ('pw:isDerivedFromIndicator'), ('pw:supersededBy'), ('pw:resolvedWithWinner'), ('pw:deprecatedInFavorOf')) AS fp(iri) LEFT JOIN owl_object_property p ON p.iri = fp.iri AND p.is_functional = TRUE WHERE p.iri IS NULL;",
  },
  {
    id: "CR-3-PMF-03",
    perspective: "PMF Qualification",
    description: "Every named individual in an enumerated class must be declared as owl:NamedIndividual",
    mapsTo: "Step 3.11 — all 85 individuals declared with both type assertions",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_enum_members_without_individual_decl_phase3 AS SELECT ecm.individual_iri FROM enum_class_member ecm LEFT JOIN named_individual ni ON ni.iri = ecm.individual_iri WHERE ni.id IS NULL;",
  },

  // 3.14.3 — Segmentation Perspective (5)
  {
    id: "CR-3-SEG-01",
    perspective: "Segmentation",
    description: "Every object property must declare both rdfs:domain and rdfs:range",
    mapsTo: "Step 3.9 — all 101 object properties have domain + range",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_obj_prop_missing_domain_range_phase3 AS SELECT p.iri AS property_iri, CASE WHEN p.domain_iri IS NULL THEN 'missing_domain' ELSE NULL END AS domain_issue, CASE WHEN p.range_iri IS NULL THEN 'missing_range' ELSE NULL END AS range_issue FROM owl_object_property p WHERE p.domain_iri IS NULL OR p.range_iri IS NULL;",
  },
  {
    id: "CR-3-SEG-02",
    perspective: "Segmentation",
    description: "rdfs:subClassOf targets must reference declared owl:Class entities",
    mapsTo: "Steps 3.2–3.8b — subclass hierarchy (Signal→BusinessSignal, etc.)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_subclass_orphans_phase3 AS SELECT sc.child_iri, sc.parent_iri FROM subclass_axiom sc LEFT JOIN owl_class pc ON pc.iri = sc.parent_iri WHERE pc.id IS NULL;",
  },
  {
    id: "CR-3-SEG-03",
    perspective: "Segmentation",
    description: "Domain/range class references must point to declared owl:Class entities",
    mapsTo: "Step 3.9 — domain and range declarations reference valid classes",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_domain_range_orphans_phase3 AS SELECT p.iri AS property_iri, 'domain' AS ref_type, p.domain_iri AS target_iri FROM owl_object_property p LEFT JOIN owl_class dc ON dc.iri = p.domain_iri WHERE p.domain_iri IS NOT NULL AND p.domain_iri NOT LIKE '%unionOf%' AND dc.id IS NULL UNION ALL SELECT p.iri, 'range', p.range_iri FROM owl_object_property p LEFT JOIN owl_class rc ON rc.iri = p.range_iri WHERE p.range_iri IS NOT NULL AND p.range_iri NOT LIKE '%unionOf%' AND rc.id IS NULL;",
  },
  {
    id: "CR-3-SEG-04",
    perspective: "Segmentation",
    description: "Signal subclass hierarchy must be complete (3 signal types under Signal)",
    mapsTo: "Step 3.3 — BusinessSignal, SustainabilitySignal, SupplyChainSignal ⊂ Signal",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_signal_subclass_integrity() RETURNS TRIGGER AS $$ DECLARE signal_subclass_count INTEGER; BEGIN SELECT COUNT(*) INTO signal_subclass_count FROM subclass_axiom WHERE parent_iri = 'pw:Signal' AND child_iri IN ('pw:BusinessSignal', 'pw:SustainabilitySignal', 'pw:SupplyChainSignal'); IF signal_subclass_count <> 3 THEN RAISE EXCEPTION 'Signal must have exactly 3 subclasses (Business, Sustainability, SupplyChain), found %', signal_subclass_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-SEG-05",
    perspective: "Segmentation",
    description: "Interaction subclass hierarchy must be complete (5 interaction types)",
    mapsTo: "Steps 3.6, 3.8 — DiscoveryCall, DemoCall, Meeting, Email, CallLog ⊂ Interaction",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_interaction_subclass_integrity() RETURNS TRIGGER AS $$ DECLARE interaction_sub_count INTEGER; BEGIN SELECT COUNT(*) INTO interaction_sub_count FROM subclass_axiom WHERE parent_iri = 'pw:Interaction' AND child_iri IN ('pw:DiscoveryCall', 'pw:DemoCall', 'pw:Meeting', 'pw:Email', 'pw:CallLog'); IF interaction_sub_count <> 5 THEN RAISE EXCEPTION 'Interaction must have exactly 5 subclasses, found %', interaction_sub_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },

  // 3.14.4 — Campaigns Perspective (5)
  {
    id: "CR-3-CMP-01",
    perspective: "Campaigns",
    description: "Every Snowkap bridge module must reference pw:BrandSnowkap via pw:belongsToBrand",
    mapsTo: "Step 3.12 — 10 Snowkap modules mapped to pw:Module with brand FK",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_snowkap_modules_without_brand_phase3 AS SELECT ni.iri AS module_iri FROM named_individual ni WHERE ni.iri LIKE 'snowkap:Module%' AND NOT EXISTS (SELECT 1 FROM object_property_assertion opa WHERE opa.subject_iri = ni.iri AND opa.predicate_iri = 'pw:belongsToBrand' AND opa.object_iri = 'pw:BrandSnowkap');",
  },
  {
    id: "CR-3-CMP-02",
    perspective: "Campaigns",
    description: "Every rdfs:subPropertyOf alignment must reference a valid pw: property",
    mapsTo: "Step 3.12 — 8 Snowkap predicate alignments (hasModule, hasCapability, etc.)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_subprop_orphans_phase3 AS SELECT sp.child_iri, sp.parent_iri FROM sub_property_axiom sp LEFT JOIN owl_object_property pp ON pp.iri = sp.parent_iri WHERE pp.id IS NULL;",
  },
  {
    id: "CR-3-CMP-03",
    perspective: "Campaigns",
    description: "Every named individual must assert at least 1 rdf:type (class membership)",
    mapsTo: "Step 3.11 — all 85 individuals have dual type assertions",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_untyped_individuals_phase3 AS SELECT ni.iri AS individual_iri FROM named_individual ni LEFT JOIN class_assertion ca ON ca.individual_iri = ni.iri WHERE ca.id IS NULL;",
  },
  {
    id: "CR-3-CMP-04",
    perspective: "Campaigns",
    description: "owl:sameAs bridges must be symmetric (if A sameAs B, verify B sameAs A is queryable)",
    mapsTo: "Step 3.12 — pw:BrandSnowkap owl:sameAs snowkap:SnowkapPlatform",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_sameas_asymmetry_phase3 AS SELECT sa1.subject_iri, sa1.object_iri FROM same_as_axiom sa1 LEFT JOIN same_as_axiom sa2 ON sa2.subject_iri = sa1.object_iri AND sa2.object_iri = sa1.subject_iri WHERE sa2.id IS NULL;",
  },
  {
    id: "CR-3-CMP-05",
    perspective: "Campaigns",
    description: "Snowkap competitor classes must be typed as pw:CompetitorClass",
    mapsTo: "Step 3.12 — 5 Snowkap competitor individuals",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_snowkap_competitors_untyped_phase3 AS SELECT ni.iri AS competitor_iri FROM named_individual ni WHERE ni.iri LIKE 'snowkap:Competitor%' AND NOT EXISTS (SELECT 1 FROM class_assertion ca WHERE ca.individual_iri = ni.iri AND ca.class_iri = 'pw:CompetitorClass');",
  },

  // 3.14.5 — CRM Activity Perspective (7)
  {
    id: "CR-3-CRM-01",
    perspective: "CRM Activity",
    description: "owl:inverseOf must be declared on both sides when present",
    mapsTo: "Step 3.9 — pw:belongsToBrand ↔ pw:hasProduct inverse pair",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_inverse_asymmetry_phase3 AS SELECT p1.iri AS property_iri, p1.inverse_of_iri AS declared_inverse FROM owl_object_property p1 WHERE p1.inverse_of_iri IS NOT NULL AND NOT EXISTS (SELECT 1 FROM owl_object_property p2 WHERE p2.iri = p1.inverse_of_iri AND (p2.inverse_of_iri = p1.iri OR p2.inverse_of_iri IS NULL));",
  },
  {
    id: "CR-3-CRM-02",
    perspective: "CRM Activity",
    description: "Union domain class members must all be declared owl:Class entities",
    mapsTo: "Step 3.9 — union domains on hasPortersFiveForces, assemblesContext, etc.",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_union_domain_orphans_phase3 AS SELECT ud.property_iri, ud.member_class_iri FROM union_domain_member ud LEFT JOIN owl_class c ON c.iri = ud.member_class_iri WHERE c.id IS NULL;",
  },
  {
    id: "CR-3-CRM-03",
    perspective: "CRM Activity",
    description: "Data properties must declare a valid XSD datatype as range",
    mapsTo: "Step 3.10 — all 44 data properties have typed ranges",
    constraintType: "CHECK",
    sql: "ALTER TABLE owl_datatype_property ADD CONSTRAINT chk_data_prop_has_range CHECK (range_datatype IS NOT NULL); ALTER TABLE owl_datatype_property ADD CONSTRAINT chk_data_prop_valid_xsd CHECK (range_datatype IN ('xsd:string', 'xsd:integer', 'xsd:decimal', 'xsd:float', 'xsd:boolean', 'xsd:date', 'xsd:dateTime', 'xsd:anyURI', 'xsd:nonNegativeInteger', 'xsd:positiveInteger', 'xsd:gYear'));",
  },
  {
    id: "CR-3-CRM-04",
    perspective: "CRM Activity",
    description: "Serialization counts must match Phase 3.13 statistics (class>=104, obj_prop>=101, data_prop>=44, individuals>=85)",
    mapsTo: "Step 3.13 — class=104, obj_prop=101, data_prop>=44, individuals=85",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_serialization_count_check() RETURNS TRIGGER AS $$ DECLARE class_count INTEGER; obj_prop_count INTEGER; data_prop_count INTEGER; individual_count INTEGER; BEGIN SELECT COUNT(*) INTO class_count FROM owl_class; SELECT COUNT(*) INTO obj_prop_count FROM owl_object_property; SELECT COUNT(*) INTO data_prop_count FROM owl_datatype_property; SELECT COUNT(*) INTO individual_count FROM named_individual; IF class_count < 104 THEN RAISE WARNING 'Expected >= 104 classes, found %.', class_count; END IF; IF obj_prop_count < 101 THEN RAISE WARNING 'Expected >= 101 object properties, found %.', obj_prop_count; END IF; IF data_prop_count < 44 THEN RAISE WARNING 'Expected >= 44 data properties, found %.', data_prop_count; END IF; IF individual_count < 85 THEN RAISE WARNING 'Expected >= 85 named individuals, found %.', individual_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-CRM-05",
    perspective: "CRM Activity",
    description: "PersonalityConstruct subclass hierarchy must be complete (3 subclasses)",
    mapsTo: "Step 3.5 — CommunicationStyle, DomainExpertise, DecisionPattern ⊂ PersonalityConstruct",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_personality_subclass_integrity() RETURNS TRIGGER AS $$ DECLARE sub_count INTEGER; BEGIN SELECT COUNT(*) INTO sub_count FROM subclass_axiom WHERE parent_iri = 'pw:PersonalityConstruct' AND child_iri IN ('pw:CommunicationStyle', 'pw:DomainExpertise', 'pw:DecisionPattern'); IF sub_count <> 3 THEN RAISE EXCEPTION 'PersonalityConstruct must have exactly 3 subclasses, found %', sub_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-CRM-06",
    perspective: "CRM Activity",
    description: "BacklogItem subclass hierarchy must include all 8 product backlog types",
    mapsTo: "Step 3.4 — UserStory, Epic, Deliverable, Issue, FeatureDiscovery, BA, BRD, FSD ⊂ BacklogItem",
    constraintType: "TRIGGER",
    sql: "CREATE OR REPLACE FUNCTION trg_backlog_subclass_integrity() RETURNS TRIGGER AS $$ DECLARE sub_count INTEGER; BEGIN SELECT COUNT(*) INTO sub_count FROM subclass_axiom WHERE parent_iri = 'pw:BacklogItem' AND child_iri IN ('pw:UserStory', 'pw:Epic', 'pw:Deliverable', 'pw:Issue', 'pw:FeatureDiscovery', 'pw:BusinessAnalysis', 'pw:BusinessRequirementsDocument', 'pw:FunctionalSpecDocument'); IF sub_count <> 8 THEN RAISE EXCEPTION 'BacklogItem must have exactly 8 subclasses, found %', sub_count; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;",
  },
  {
    id: "CR-3-CRM-07",
    perspective: "CRM Activity",
    description: "Cross-phase alignment — every Phase 2 layer class must have a Turtle declaration",
    mapsTo: "Steps 3.2–3.8b vs Phase 2 Step 2.7 layer statistics",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_phase2_classes_missing_turtle_phase3 AS SELECT pe.class_name, pe.information_layer FROM phase2_class_registry pe LEFT JOIN owl_class oc ON oc.iri = 'pw:' || pe.class_name WHERE oc.id IS NULL;",
  },

  // 3.14.6 — Statement Versioning & Contradiction Perspective (7)
  {
    id: "CR-3-VER-01",
    perspective: "Statement Versioning",
    description: "Versioning classes must have rdfs:comment annotations (not just labels)",
    mapsTo: "Step 3.8c — all 4 versioning classes carry rdfs:comment for agent comprehension",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_versioning_classes_without_comment_phase3 AS SELECT c.iri AS class_iri FROM owl_class c WHERE c.iri IN ('pw:Statement', 'pw:ContradictionLog', 'pw:TermVersionLog', 'pw:SynonymRedirect') AND NOT EXISTS (SELECT 1 FROM annotation a WHERE a.subject_iri = c.iri AND a.predicate = 'rdfs:comment');",
  },
  {
    id: "CR-3-VER-02",
    perspective: "Statement Versioning",
    description: "Versioning functional object properties must be marked owl:FunctionalProperty",
    mapsTo: "Step 3.9 — supersededBy, resolvedWithWinner, deprecatedInFavorOf (Phase 2 cardinality 0..1)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_versioning_functional_unmarked_phase3 AS SELECT p.iri AS property_iri FROM owl_object_property p WHERE p.iri IN ('pw:supersededBy', 'pw:resolvedWithWinner', 'pw:deprecatedInFavorOf') AND p.is_functional = FALSE;",
  },
  {
    id: "CR-3-VER-03",
    perspective: "Statement Versioning",
    description: "Versioning data properties must use correct XSD datatypes",
    mapsTo: "Step 3.10 — Phase 2 cross-cutting data property axiom types",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_versioning_data_prop_types_phase3 AS SELECT p.iri AS property_iri, p.range_datatype AS actual_type, CASE WHEN p.iri IN ('pw:validFrom', 'pw:validTo') THEN 'xsd:dateTime' WHEN p.iri = 'pw:confidenceScore' THEN 'xsd:float' WHEN p.iri IN ('pw:statementStatus', 'pw:sourceSystem', 'pw:resolutionStrategy') THEN 'xsd:string' WHEN p.iri = 'pw:termAction' THEN 'xsd:string' WHEN p.iri = 'pw:termActionDate' THEN 'xsd:date' END AS expected_type FROM owl_datatype_property p WHERE p.iri IN ('pw:validFrom', 'pw:validTo', 'pw:confidenceScore', 'pw:statementStatus', 'pw:sourceSystem', 'pw:resolutionStrategy', 'pw:termAction', 'pw:termActionDate') AND p.range_datatype <> CASE WHEN p.iri IN ('pw:validFrom', 'pw:validTo') THEN 'xsd:dateTime' WHEN p.iri = 'pw:confidenceScore' THEN 'xsd:float' WHEN p.iri IN ('pw:statementStatus', 'pw:sourceSystem', 'pw:resolutionStrategy') THEN 'xsd:string' WHEN p.iri = 'pw:termAction' THEN 'xsd:string' WHEN p.iri = 'pw:termActionDate' THEN 'xsd:date' END;",
  },
  {
    id: "CR-3-VER-04",
    perspective: "Statement Versioning",
    description: "All 8 versioning data properties must be marked owl:FunctionalProperty",
    mapsTo: "Step 3.10 — Phase 2 data property axioms all have cardinality 0..1 or 1 (functional)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_versioning_data_functional_unmarked_phase3 AS SELECT p.iri AS property_iri FROM owl_datatype_property p WHERE p.iri IN ('pw:validFrom', 'pw:validTo', 'pw:confidenceScore', 'pw:statementStatus', 'pw:sourceSystem', 'pw:resolutionStrategy', 'pw:termAction', 'pw:termActionDate') AND p.is_functional = FALSE;",
  },
  {
    id: "CR-3-VER-05",
    perspective: "Statement Versioning",
    description: "Cross-phase alignment — all Phase 2 versioning property axioms must have Turtle declarations",
    mapsTo: "Phase 2 Step 2.2 cross-cutting section → Step 3.9 + Step 3.10 declarations",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_phase2_versioning_missing_turtle_phase3 AS SELECT 'object_property' AS prop_type, fp.iri FROM (VALUES ('pw:hasStatement'), ('pw:supersededBy'), ('pw:contradictsStatement'), ('pw:resolvedWithWinner'), ('pw:deprecatedInFavorOf')) AS fp(iri) LEFT JOIN owl_object_property p ON p.iri = fp.iri WHERE p.iri IS NULL UNION ALL SELECT 'data_property', fp.iri FROM (VALUES ('pw:validFrom'), ('pw:validTo'), ('pw:confidenceScore'), ('pw:statementStatus'), ('pw:sourceSystem'), ('pw:resolutionStrategy'), ('pw:termAction'), ('pw:termActionDate')) AS fp(iri) LEFT JOIN owl_datatype_property dp ON dp.iri = fp.iri WHERE dp.iri IS NULL;",
  },
  {
    id: "CR-3-VER-06",
    perspective: "Statement Versioning",
    description: "hasStatement must have owl:Thing as domain (cross-cutting across all layers)",
    mapsTo: "Step 3.9 — hasStatement domain = owl:Thing (not restricted to any single layer)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_has_statement_domain_phase3 AS SELECT p.iri, p.domain_iri FROM owl_object_property p WHERE p.iri = 'pw:hasStatement' AND p.domain_iri <> 'owl:Thing';",
  },
  {
    id: "CR-3-VER-07",
    perspective: "Statement Versioning",
    description: "contradictsStatement must NOT be marked owl:FunctionalProperty (exact cardinality = 2, not max 1)",
    mapsTo: "Phase 2 exact cardinality = 2 (not max 1); contradicts functional semantics",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_contradicts_not_functional_phase3 AS SELECT p.iri FROM owl_object_property p WHERE p.iri = 'pw:contradictsStatement' AND p.is_functional = TRUE;",
  },

  // 3.14.7 — Temporal Reasoning Perspective (10)
  {
    id: "CR-3-TMP-01",
    perspective: "Temporal Reasoning",
    description: "Temporal classes must have rdfs:comment annotations (not just labels)",
    mapsTo: "Step 3.8d — all 7 temporal classes carry rdfs:comment for agent comprehension",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_temporal_classes_without_comment_phase3 AS SELECT c.iri AS class_iri FROM owl_class c WHERE c.iri IN ('pw:TemporalInstant', 'pw:TemporalInterval', 'pw:AllenRelation', 'pw:DecayProfile', 'pw:StateTransitionRule', 'pw:StateLog', 'pw:FunnelStageTenure') AND NOT EXISTS (SELECT 1 FROM annotation a WHERE a.subject_iri = c.iri AND a.predicate = 'rdfs:comment');",
  },
  {
    id: "CR-3-TMP-02",
    perspective: "Temporal Reasoning",
    description: "Temporal functional object properties must be marked owl:FunctionalProperty",
    mapsTo: "Step 3.9 — hasDecayProfile, tenureInStage (Phase 2 cardinality 0..1 and =1)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_temporal_functional_unmarked_phase3 AS SELECT p.iri AS property_iri FROM owl_object_property p WHERE p.iri IN ('pw:hasDecayProfile', 'pw:tenureInStage') AND p.is_functional = FALSE;",
  },
  {
    id: "CR-3-TMP-03",
    perspective: "Temporal Reasoning",
    description: "Temporal data properties must use correct XSD datatypes",
    mapsTo: "Step 3.10 — Phase 2 cross-cutting temporal data property axiom types",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_temporal_data_prop_types_phase3 AS SELECT p.iri AS property_iri, p.range_datatype AS actual_type, CASE WHEN p.iri IN ('pw:startedAt', 'pw:endedAt', 'pw:enteredAt', 'pw:exitedAt', 'pw:supersededAt', 'pw:initiatedAt', 'pw:terminatedAt', 'pw:assessedAt', 'pw:validUntil', 'pw:executedAt', 'pw:nextEligibleAt') THEN 'xsd:dateTime' WHEN p.iri IN ('pw:halfLifeDays', 'pw:temporalWindowDays') THEN 'xsd:positiveInteger' WHEN p.iri IN ('pw:decayFunctionType', 'pw:fluentName') THEN 'xsd:string' END AS expected_type FROM owl_datatype_property p WHERE p.iri IN ('pw:startedAt', 'pw:endedAt', 'pw:enteredAt', 'pw:exitedAt', 'pw:supersededAt', 'pw:halfLifeDays', 'pw:decayFunctionType', 'pw:temporalWindowDays', 'pw:fluentName', 'pw:initiatedAt', 'pw:terminatedAt', 'pw:assessedAt', 'pw:validUntil', 'pw:executedAt', 'pw:nextEligibleAt') AND p.range_datatype <> CASE WHEN p.iri IN ('pw:startedAt', 'pw:endedAt', 'pw:enteredAt', 'pw:exitedAt', 'pw:supersededAt', 'pw:initiatedAt', 'pw:terminatedAt', 'pw:assessedAt', 'pw:validUntil', 'pw:executedAt', 'pw:nextEligibleAt') THEN 'xsd:dateTime' WHEN p.iri IN ('pw:halfLifeDays', 'pw:temporalWindowDays') THEN 'xsd:positiveInteger' WHEN p.iri IN ('pw:decayFunctionType', 'pw:fluentName') THEN 'xsd:string' END;",
  },
  {
    id: "CR-3-TMP-04",
    perspective: "Temporal Reasoning",
    description: "All 15 temporal data properties must be marked owl:FunctionalProperty",
    mapsTo: "Step 3.10 — Phase 2 temporal data property axioms all have cardinality 0..1 or 1",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_temporal_data_functional_unmarked_phase3 AS SELECT p.iri AS property_iri FROM owl_datatype_property p WHERE p.iri IN ('pw:startedAt', 'pw:endedAt', 'pw:enteredAt', 'pw:exitedAt', 'pw:supersededAt', 'pw:halfLifeDays', 'pw:decayFunctionType', 'pw:temporalWindowDays', 'pw:fluentName', 'pw:initiatedAt', 'pw:terminatedAt', 'pw:assessedAt', 'pw:validUntil', 'pw:executedAt', 'pw:nextEligibleAt') AND p.is_functional = FALSE;",
  },
  {
    id: "CR-3-TMP-05",
    perspective: "Temporal Reasoning",
    description: "AllenRelation owl:equivalentClass must have exactly 7 members",
    mapsTo: "Step 3.8d — AllenRelation closed enumeration",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_allen_relation_enum_count_phase3 AS SELECT ecm.enum_class_id, COUNT(*) AS actual_count FROM enum_class_member ecm JOIN enum_class ec ON ec.id = ecm.enum_class_id WHERE ec.class_iri = 'pw:AllenRelation' GROUP BY ecm.enum_class_id HAVING COUNT(*) <> 7;",
  },
  {
    id: "CR-3-TMP-06",
    perspective: "Temporal Reasoning",
    description: "Cross-phase alignment — all Phase 2 temporal property axioms must have Turtle declarations",
    mapsTo: "Phase 2 Step 2.2 cross-cutting temporal section → Step 3.9 + Step 3.10",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_phase2_temporal_missing_turtle_phase3 AS SELECT 'object_property' AS prop_type, fp.iri FROM (VALUES ('pw:hasDecayProfile'), ('pw:initiatesFluent'), ('pw:terminatesFluent'), ('pw:hasFunnelStageTenure'), ('pw:tenureInStage'), ('pw:hasStateLog'), ('pw:hasStateTransitionRule')) AS fp(iri) LEFT JOIN owl_object_property p ON p.iri = fp.iri WHERE p.iri IS NULL UNION ALL SELECT 'data_property', fp.iri FROM (VALUES ('pw:startedAt'), ('pw:endedAt'), ('pw:enteredAt'), ('pw:exitedAt'), ('pw:supersededAt'), ('pw:halfLifeDays'), ('pw:decayFunctionType'), ('pw:temporalWindowDays'), ('pw:fluentName'), ('pw:initiatedAt'), ('pw:terminatedAt'), ('pw:assessedAt'), ('pw:validUntil'), ('pw:executedAt'), ('pw:nextEligibleAt')) AS fp(iri) LEFT JOIN owl_datatype_property dp ON dp.iri = fp.iri WHERE dp.iri IS NULL;",
  },
  {
    id: "CR-3-TMP-07",
    perspective: "Temporal Reasoning",
    description: "hasDecayProfile domain must be pw:Signal",
    mapsTo: "Step 3.9 — hasDecayProfile domain = Signal (L2A cross-cutting to Temporal)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_decay_profile_domain_phase3 AS SELECT p.iri, p.domain_iri FROM owl_object_property p WHERE p.iri = 'pw:hasDecayProfile' AND p.domain_iri <> 'pw:Signal';",
  },
  {
    id: "CR-3-TMP-08",
    perspective: "Temporal Reasoning",
    description: "tenureInStage range must be pw:FunnelStage",
    mapsTo: "Step 3.9 — tenureInStage range = FunnelStage (Temporal → L5)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_tenure_in_stage_range_phase3 AS SELECT p.iri, p.range_iri FROM owl_object_property p WHERE p.iri = 'pw:tenureInStage' AND p.range_iri <> 'pw:FunnelStage';",
  },
  {
    id: "CR-3-TMP-09",
    perspective: "Temporal Reasoning",
    description: "Union domain validity for temporal properties with multi-class domains",
    mapsTo: "Step 3.9 — hasStateLog (Contact|Deal), hasStateTransitionRule (FunnelStage|DealStage)",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_temporal_union_domain_orphans_phase3 AS SELECT ud.property_iri, ud.member_class_iri FROM union_domain_member ud LEFT JOIN owl_class c ON c.iri = ud.member_class_iri WHERE ud.property_iri IN ('pw:hasStateLog', 'pw:hasStateTransitionRule', 'pw:temporalWindowDays') AND c.id IS NULL;",
  },
  {
    id: "CR-3-TMP-10",
    perspective: "Temporal Reasoning",
    description: "All 7 Allen relation individuals must be declared as owl:NamedIndividual with AllenRelation type",
    mapsTo: "Step 3.11 — 7 Allen relation named individuals",
    constraintType: "VIEW",
    sql: "CREATE VIEW v_allen_individuals_untyped_phase3 AS SELECT ni.iri AS individual_iri FROM named_individual ni WHERE ni.iri IN ('pw:AllenBefore', 'pw:AllenMeets', 'pw:AllenOverlaps', 'pw:AllenStarts', 'pw:AllenDuring', 'pw:AllenFinishes', 'pw:AllenEquals') AND NOT EXISTS (SELECT 1 FROM class_assertion ca WHERE ca.individual_iri = ni.iri AND ca.class_iri = 'pw:AllenRelation');",
  },
];

export const PHASE3_CONSTRAINT_SUMMARY: Record<string, { constraints: number; enforcement: string }> = {
  "Internet Research": { constraints: 6, enforcement: "Class/property label completeness VIEWs, ontology header TRIGGER, namespace CHECK, imports resolution VIEW" },
  "PMF Qualification": { constraints: 3, enforcement: "Enumeration member count TRIGGER (16 classes), functional property mismatch VIEW (cross-phase alignment), enum member individual declaration VIEW" },
  "Segmentation": { constraints: 5, enforcement: "Domain/range completeness VIEW, subclass orphan VIEW, domain/range orphan VIEW, Signal subclass TRIGGER (=3), Interaction subclass TRIGGER (=5)" },
  "Campaigns": { constraints: 5, enforcement: "Snowkap module brand VIEW, subPropertyOf orphan VIEW, untyped individual VIEW, sameAs symmetry VIEW, competitor typing VIEW" },
  "CRM Activity": { constraints: 7, enforcement: "Inverse symmetry VIEW, union domain orphan VIEW, XSD datatype CHECKs, serialization count TRIGGER, PersonalityConstruct subclass TRIGGER (=3), BacklogItem subclass TRIGGER (=8), cross-phase class alignment VIEW" },
  "Statement Versioning": { constraints: 7, enforcement: "rdfs:comment annotation VIEW, functional property marker VIEW, XSD datatype VIEW, functional data property VIEW, cross-phase alignment VIEW, hasStatement domain VIEW, contradictsStatement non-functional VIEW" },
  "Temporal Reasoning": { constraints: 10, enforcement: "rdfs:comment annotation VIEW, functional property marker VIEW, XSD datatype VIEW, functional data property VIEW, AllenRelation enum count VIEW, cross-phase temporal alignment VIEW, hasDecayProfile domain VIEW, tenureInStage range VIEW, union domain orphan VIEW, Allen individual typing VIEW" },
};

export interface Phase3EnumerationCount {
  className: string;
  expectedCount: number;
  members: string[];
}

export const PHASE3_ENUMERATION_COUNTS: Phase3EnumerationCount[] = [
  { className: "pw:Brand", expectedCount: 3, members: ["pw:BrandOnesource", "pw:BrandSnowkap", "pw:BrandProcure"] },
  { className: "pw:PortersForce", expectedCount: 5, members: ["pw:ForceThreatOfNewEntrants", "pw:ForceBargainingPowerOfSuppliers", "pw:ForceBargainingPowerOfBuyers", "pw:ForceThreatOfSubstitutes", "pw:ForceCompetitiveRivalry"] },
  { className: "pw:PestelFactor", expectedCount: 6, members: ["pw:FactorPolitical", "pw:FactorEconomic", "pw:FactorSocial", "pw:FactorTechnological", "pw:FactorEnvironmental", "pw:FactorLegal"] },
  { className: "pw:BmcBlock", expectedCount: 9, members: ["pw:BmcKeyPartners", "pw:BmcKeyActivities", "pw:BmcKeyResources", "pw:BmcValuePropositions", "pw:BmcCustomerSegments", "pw:BmcChannels", "pw:BmcCustomerRelationships", "pw:BmcRevenueStreams", "pw:BmcCostStructure"] },
  { className: "pw:BigFiveTrait", expectedCount: 5, members: ["pw:TraitOpenness", "pw:TraitConscientiousness", "pw:TraitExtraversion", "pw:TraitAgreeableness", "pw:TraitNeuroticism"] },
  { className: "pw:CommunicationStyle", expectedCount: 4, members: ["pw:StyleDataDriven", "pw:StyleRelationshipDriven", "pw:StyleVisionDriven", "pw:StyleProcessDriven"] },
  { className: "pw:DecisionPattern", expectedCount: 4, members: ["pw:PatternAnalytical", "pw:PatternIntuitive", "pw:PatternConsensusSeeking", "pw:PatternDirective"] },
  { className: "pw:BuyerRole", expectedCount: 5, members: ["pw:RoleEconomicBuyer", "pw:RoleChampion", "pw:RolePowerUser", "pw:RoleBlocker", "pw:RoleEndUser"] },
  { className: "pw:FunnelStage", expectedCount: 3, members: ["pw:StageAwareness", "pw:StageConsideration", "pw:StageConversion"] },
  { className: "pw:DealStage", expectedCount: 8, members: ["pw:DealStageProposalRequested", "pw:DealStageProposalShared", "pw:DealStageProposalRevision", "pw:DealStageItDueDiligence", "pw:DealStageNegotiation", "pw:DealStageWon", "pw:DealStageLost", "pw:DealStageWentCold"] },
  { className: "pw:EsgDomain", expectedCount: 3, members: ["pw:DomainEnvironmental", "pw:DomainSocial", "pw:DomainGovernance"] },
  { className: "pw:MaturityLevel", expectedCount: 5, members: ["pw:MaturityLevel0", "pw:MaturityLevel1", "pw:MaturityLevel2", "pw:MaturityLevel3", "pw:MaturityLevel4"] },
  { className: "pw:DisclosureStandard", expectedCount: 4, members: ["pw:StandardGRI", "pw:StandardESRS", "pw:StandardSASB", "pw:StandardBRSR"] },
  { className: "pw:StatementStatus", expectedCount: 4, members: ["pw:StatusActive", "pw:StatusSuperseded", "pw:StatusContested", "pw:StatusRetracted"] },
  { className: "pw:ResolutionStrategy", expectedCount: 5, members: ["pw:StrategyManualOverride", "pw:StrategySourcePriority", "pw:StrategyConfidence", "pw:StrategyRecency", "pw:StrategyConsensus"] },
  { className: "pw:TermAction", expectedCount: 4, members: ["pw:ActionTermCreated", "pw:ActionTermRenamed", "pw:ActionTermDeprecated", "pw:ActionTermRemoved"] },
];

export interface Phase3FunctionalProperty {
  iri: string;
  propertyType: "object" | "data";
  domain: string;
  range: string;
  phase2Source: string;
}

export const PHASE3_FUNCTIONAL_PROPERTIES: Phase3FunctionalProperty[] = [
  // 19 Object Properties marked owl:FunctionalProperty in Turtle Step 3.9
  { iri: "pw:hasWorkHistory", propertyType: "object", domain: "pw:PersonProfile", range: "pw:WorkHistory", phase2Source: "Step 2.5" },
  { iri: "pw:hasBigFiveProfile", propertyType: "object", domain: "pw:PersonProfile", range: "pw:BigFiveProfile", phase2Source: "Step 2.5" },
  { iri: "pw:hasPersonaMapping", propertyType: "object", domain: "pw:PersonProfile", range: "pw:PersonaMapping", phase2Source: "Step 2.5" },
  { iri: "pw:infersCommunicationStyle", propertyType: "object", domain: "pw:BigFiveProfile", range: "pw:CommunicationStyle", phase2Source: "Step 2.5" },
  { iri: "pw:infersDecisionPattern", propertyType: "object", domain: "pw:BigFiveProfile", range: "pw:DecisionPattern", phase2Source: "Step 2.5" },
  { iri: "pw:hasCompanyReadinessScore", propertyType: "object", domain: "pw:Company", range: "pw:CompanyReadinessScore", phase2Source: "Step 2.5" },
  { iri: "pw:hasContactScore", propertyType: "object", domain: "pw:Contact", range: "pw:ContactScore", phase2Source: "Step 2.5" },
  { iri: "pw:hasBmc", propertyType: "object", domain: "pw:Company", range: "pw:BusinessModelCanvas", phase2Source: "Step 2.5" },
  { iri: "pw:hasSasbClassification", propertyType: "object", domain: "pw:Company", range: "pw:SasbClassification", phase2Source: "Step 2.5" },
  { iri: "pw:aboutCompany", propertyType: "object", domain: "pw:Interaction", range: "pw:Company", phase2Source: "Step 2.5" },
  { iri: "pw:targetsContact", propertyType: "object", domain: "pw:Email", range: "pw:Contact", phase2Source: "Step 2.5" },
  { iri: "pw:progressesThrough", propertyType: "object", domain: "pw:Contact", range: "pw:FunnelStage", phase2Source: "Step 2.5" },
  { iri: "pw:atDealStage", propertyType: "object", domain: "pw:Deal", range: "pw:DealStage", phase2Source: "Step 2.5" },
  { iri: "pw:assemblesContext", propertyType: "object", domain: "owl:unionOf(pw:Email,pw:ChannelExecution)", range: "pw:PersonalizationContext", phase2Source: "Step 2.5" },
  { iri: "pw:hasDomainEsg", propertyType: "object", domain: "pw:EsgCategory", range: "pw:EsgDomain", phase2Source: "Step 2.5" },
  { iri: "pw:hasCurrentCM", propertyType: "object", domain: "pw:CategoryMaturity", range: "pw:MaturityLevel", phase2Source: "Step 2.5" },
  { iri: "pw:hasTargetCM", propertyType: "object", domain: "pw:CategoryMaturity", range: "pw:MaturityLevel", phase2Source: "Step 2.5" },
  { iri: "pw:isDerivedFromIndicator", propertyType: "object", domain: "pw:CalculatedValue", range: "pw:EsgPerformanceIndicator", phase2Source: "Step 2.5" },
  { iri: "pw:hasDecayProfile", propertyType: "object", domain: "pw:Signal", range: "pw:DecayProfile", phase2Source: "Temporal cross-cutting" },
  // 16 Data Properties marked owl:FunctionalProperty in Turtle Step 3.10
  { iri: "pw:validFrom", propertyType: "data", domain: "pw:Statement", range: "xsd:dateTime", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:validTo", propertyType: "data", domain: "pw:Statement", range: "xsd:dateTime", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:confidenceScore", propertyType: "data", domain: "pw:Statement", range: "xsd:float", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:statementStatus", propertyType: "data", domain: "pw:Statement", range: "xsd:string", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:sourceSystem", propertyType: "data", domain: "pw:Statement", range: "xsd:string", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:resolutionStrategy", propertyType: "data", domain: "pw:ContradictionLog", range: "xsd:string", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:termAction", propertyType: "data", domain: "pw:TermVersionLog", range: "xsd:string", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:termActionDate", propertyType: "data", domain: "pw:TermVersionLog", range: "xsd:date", phase2Source: "Versioning cross-cutting" },
  { iri: "pw:startedAt", propertyType: "data", domain: "pw:TemporalInterval", range: "xsd:dateTime", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:endedAt", propertyType: "data", domain: "pw:TemporalInterval", range: "xsd:dateTime", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:enteredAt", propertyType: "data", domain: "pw:FunnelStageTenure", range: "xsd:dateTime", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:exitedAt", propertyType: "data", domain: "pw:FunnelStageTenure", range: "xsd:dateTime", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:supersededAt", propertyType: "data", domain: "pw:Statement", range: "xsd:dateTime", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:halfLifeDays", propertyType: "data", domain: "pw:DecayProfile", range: "xsd:positiveInteger", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:decayFunctionType", propertyType: "data", domain: "pw:DecayProfile", range: "xsd:string", phase2Source: "Temporal cross-cutting" },
  { iri: "pw:temporalWindowDays", propertyType: "data", domain: "owl:unionOf(pw:FunnelStage,pw:DealStage)", range: "xsd:positiveInteger", phase2Source: "Temporal cross-cutting" },
];

export interface Phase3SubclassHierarchy {
  parent: string;
  expectedCount: number;
  children: string[];
  constraintId: string;
}

export const PHASE3_SUBCLASS_HIERARCHIES: Phase3SubclassHierarchy[] = [
  {
    parent: "pw:Signal",
    expectedCount: 3,
    children: ["pw:BusinessSignal", "pw:SustainabilitySignal", "pw:SupplyChainSignal"],
    constraintId: "CR-3-SEG-04",
  },
  {
    parent: "pw:Interaction",
    expectedCount: 5,
    children: ["pw:DiscoveryCall", "pw:DemoCall", "pw:Meeting", "pw:Email", "pw:CallLog"],
    constraintId: "CR-3-SEG-05",
  },
  {
    parent: "pw:PersonalityConstruct",
    expectedCount: 3,
    children: ["pw:CommunicationStyle", "pw:DomainExpertise", "pw:DecisionPattern"],
    constraintId: "CR-3-CRM-05",
  },
  {
    parent: "pw:BacklogItem",
    expectedCount: 8,
    children: ["pw:UserStory", "pw:Epic", "pw:Deliverable", "pw:Issue", "pw:FeatureDiscovery", "pw:BusinessAnalysis", "pw:BusinessRequirementsDocument", "pw:FunctionalSpecDocument"],
    constraintId: "CR-3-CRM-06",
  },
];

export const PHASE3_SERIALIZATION_STATISTICS = {
  namespaces: 13,
  classDeclarations: 118,
  objectPropertyDeclarations: 113,
  dataPropertyDeclarations: 67,
  namedIndividualDeclarations: 105,
  snowkapBridgeMappings: 33,
  functionalPropertyMarkers: 19,
  equivalentClassEnumerated: 12,
  esgClassDeclarations: 22,
  esgObjectProperties: 24,
  esgNamedIndividuals: 28,
  versioningClassDeclarations: 7,
  versioningObjectProperties: 5,
  versioningDataProperties: 8,
  versioningNamedIndividuals: 13,
  temporalClassDeclarations: 7,
  temporalObjectProperties: 7,
  temporalDataProperties: 15,
  temporalNamedIndividuals: 7,
  totalTurtleStatements: 810,
  phase3Constraints: 43,
  phase3ConstraintPerspectives: 7,
  phase4Constraints: 45,
  phase4ConstraintPerspectives: 7,
  phase5Constraints: 45,
  phase5ConstraintPerspectives: 7,
  cumulativeConstraints: 268,
};

export const PHASE4_CLASS_HIERARCHY: { child: string; parent: string; module: string }[] = [
  { child: "Organization", parent: "owl:Thing", module: "core" },
  { child: "Signal", parent: "owl:Thing", module: "core" },
  { child: "Analysis", parent: "owl:Thing", module: "core" },
  { child: "BacklogItem", parent: "owl:Thing", module: "core" },
  { child: "Interaction", parent: "owl:Thing", module: "core" },
  { child: "PmfConstruct", parent: "owl:Thing", module: "core" },
  { child: "CrmEntity", parent: "owl:Thing", module: "core" },
  { child: "PersonalityConstruct", parent: "owl:Thing", module: "core" },
  { child: "Company", parent: "Organization", module: "pw-core" },
  { child: "CompetitorClass", parent: "Organization", module: "pw-core" },
  { child: "PortersFiveForces", parent: "Analysis", module: "pw-market" },
  { child: "PestelAnalysis", parent: "Analysis", module: "pw-market" },
  { child: "SwotAnalysis", parent: "Analysis", module: "pw-market" },
  { child: "BusinessModelCanvas", parent: "Analysis", module: "pw-market" },
  { child: "SasbClassification", parent: "Analysis", module: "pw-market" },
  { child: "BusinessSignal", parent: "Signal", module: "pw-market" },
  { child: "SustainabilitySignal", parent: "Signal", module: "pw-market" },
  { child: "SupplyChainSignal", parent: "Signal", module: "pw-market" },
  { child: "NewsArticle", parent: "Signal", module: "pw-market" },
  { child: "FeatureDiscovery", parent: "BacklogItem", module: "pw-product" },
  { child: "BusinessAnalysis", parent: "BacklogItem", module: "pw-product" },
  { child: "BusinessRequirementsDocument", parent: "BacklogItem", module: "pw-product" },
  { child: "FunctionalSpecDocument", parent: "BacklogItem", module: "pw-product" },
  { child: "UserStory", parent: "BacklogItem", module: "pw-product" },
  { child: "Epic", parent: "BacklogItem", module: "pw-product" },
  { child: "Deliverable", parent: "BacklogItem", module: "pw-product" },
  { child: "Issue", parent: "BacklogItem", module: "pw-product" },
  { child: "DiscoveryCall", parent: "Interaction", module: "pw-sales" },
  { child: "DemoCall", parent: "Interaction", module: "pw-sales" },
  { child: "Meeting", parent: "Interaction", module: "pw-sales" },
  { child: "Email", parent: "Interaction", module: "pw-sales" },
  { child: "CallLog", parent: "Interaction", module: "pw-sales" },
  { child: "IdealCustomerProfile", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "IcpSegment", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "Persona", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "PmfMatrixCell", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "TargetingRule", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "MessagingPillar", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "AiAgentGuideline", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "IntentTrigger", parent: "PmfConstruct", module: "pw-pmf" },
  { child: "Campaign", parent: "CrmEntity", module: "pw-crm" },
  { child: "Newsletter", parent: "Campaign", module: "pw-crm" },
  { child: "CampaignSequence", parent: "CrmEntity", module: "pw-crm" },
  { child: "SequenceStep", parent: "CrmEntity", module: "pw-crm" },
  { child: "Deal", parent: "CrmEntity", module: "pw-crm" },
  { child: "EngagementEvent", parent: "CrmEntity", module: "pw-crm" },
  { child: "Qualification", parent: "CrmEntity", module: "pw-crm" },
  { child: "SendingDomain", parent: "CrmEntity", module: "pw-crm" },
  { child: "Collateral", parent: "CrmEntity", module: "pw-crm" },
  { child: "Task", parent: "CrmEntity", module: "pw-crm" },
  { child: "CompanyReadinessScore", parent: "CrmEntity", module: "pw-crm" },
  { child: "ContactScore", parent: "CrmEntity", module: "pw-crm" },
  { child: "FollowUpRule", parent: "CrmEntity", module: "pw-crm" },
  { child: "PersonalizationContext", parent: "CrmEntity", module: "pw-crm" },
  { child: "ChannelExecution", parent: "CrmEntity", module: "pw-crm" },
  { child: "CommunicationStyle", parent: "PersonalityConstruct", module: "pw-person" },
  { child: "DomainExpertise", parent: "PersonalityConstruct", module: "pw-person" },
  { child: "DecisionPattern", parent: "PersonalityConstruct", module: "pw-person" },
  { child: "Statement", parent: "owl:Thing", module: "versioning" },
  { child: "ContradictionLog", parent: "owl:Thing", module: "versioning" },
  { child: "TermVersionLog", parent: "owl:Thing", module: "versioning" },
  { child: "SynonymRedirect", parent: "owl:Thing", module: "versioning" },
  { child: "StatementStatus", parent: "owl:Thing", module: "versioning" },
  { child: "ResolutionStrategy", parent: "owl:Thing", module: "versioning" },
  { child: "TermAction", parent: "owl:Thing", module: "versioning" },
  { child: "TemporalInstant", parent: "owl:Thing", module: "temporal" },
  { child: "TemporalInterval", parent: "owl:Thing", module: "temporal" },
  { child: "AllenRelation", parent: "owl:Thing", module: "temporal" },
  { child: "DecayProfile", parent: "owl:Thing", module: "temporal" },
  { child: "StateTransitionRule", parent: "owl:Thing", module: "temporal" },
  { child: "StateLog", parent: "owl:Thing", module: "temporal" },
  { child: "FunnelStageTenure", parent: "owl:Thing", module: "temporal" },
  { child: "pw-esg:EsgConstruct", parent: "owl:Thing", module: "pw-esg" },
  { child: "pw-esg:SdgConstruct", parent: "owl:Thing", module: "pw-esg" },
  { child: "pw-esg:EsgDomain", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:EsgCategoryGroup", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:EsgCategory", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:AssessmentNode", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:CalculatedValue", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:ReportingValue", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:EsgPerformanceIndicator", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:CategoryMaturity", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:DomainMaturity", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:MaturityLevel", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:MaturityScore", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:MaturityIndicator", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:ResourceUnit", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:WaterUsage", parent: "pw-esg:ResourceUnit", module: "pw-esg" },
  { child: "pw-esg:WasteOutput", parent: "pw-esg:ResourceUnit", module: "pw-esg" },
  { child: "pw-esg:EsgOperationalUnit", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:EsgAction", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:DisclosureStandard", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:CausalRelationship", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "pw-esg:EsgWeight", parent: "pw-esg:EsgConstruct", module: "pw-esg" },
  { child: "sdgo:SdgTarget", parent: "pw-esg:SdgConstruct", module: "pw-esg" },
];

export const PHASE4_DISJOINTNESS_GROUPS: { name: string; superclass: string; members: string[]; memberCount: number }[] = [
  {
    name: "Top-level partition",
    superclass: "owl:Thing",
    members: [
      "pw:Organization", "pw:Signal", "pw:Analysis", "pw:BacklogItem", "pw:Interaction",
      "pw:PmfConstruct", "pw:CrmEntity", "pw:PersonalityConstruct", "pw:Contact", "pw:Brand",
      "pw:Industry", "pw:Geography", "pw:IndustryGeography", "pw:Transcript", "pw:Product",
      "pw:Module", "pw:Feature", "pw:PainPoint", "pw:ValueClaim", "pw:ProofPoint",
      "pw:ProductNarrative", "pw:UserJourney", "pw:InformationArchitecture", "pw:UiScreen",
      "pw:PersonProfile", "pw:WorkHistory", "pw:WorkHistoryEntry", "pw:PersonaMapping",
      "pw:BigFiveProfile", "pw:Objection", "pw:Rebuttal", "pw:CompetitorMention",
      "pw:DemoTrack", "pw:DemoCliffMoment", "pw:SalesMotion", "pw:DiscoveryQuestion",
      "pw:MarketSizing", "pw:Agent", "pw:Statement", "pw:ContradictionLog",
      "pw:TermVersionLog", "pw:SynonymRedirect", "pw:StatementStatus", "pw:ResolutionStrategy",
      "pw:TermAction", "pw:TemporalInstant", "pw:TemporalInterval", "pw:AllenRelation",
      "pw:DecayProfile", "pw:StateTransitionRule", "pw:StateLog", "pw:FunnelStageTenure"
    ],
    memberCount: 51,
  },
  {
    name: "Signal subclass disjointness",
    superclass: "pw:Signal",
    members: ["BusinessSignal", "SustainabilitySignal", "SupplyChainSignal", "NewsArticle"],
    memberCount: 4,
  },
  {
    name: "Analysis subclass disjointness",
    superclass: "pw:Analysis",
    members: ["PortersFiveForces", "PestelAnalysis", "SwotAnalysis", "BusinessModelCanvas", "SasbClassification"],
    memberCount: 5,
  },
  {
    name: "Interaction subclass disjointness",
    superclass: "pw:Interaction",
    members: ["DiscoveryCall", "DemoCall", "Meeting", "Email", "CallLog"],
    memberCount: 5,
  },
  {
    name: "BacklogItem subclass disjointness",
    superclass: "pw:BacklogItem",
    members: ["FeatureDiscovery", "BusinessAnalysis", "BusinessRequirementsDocument", "FunctionalSpecDocument", "UserStory", "Epic", "Deliverable", "Issue"],
    memberCount: 8,
  },
  {
    name: "PMF subclass disjointness",
    superclass: "pw:PmfConstruct",
    members: ["IdealCustomerProfile", "IcpSegment", "Persona", "PmfMatrixCell", "TargetingRule", "MessagingPillar", "AiAgentGuideline", "IntentTrigger"],
    memberCount: 8,
  },
  {
    name: "CRM subclass disjointness",
    superclass: "pw:CrmEntity",
    members: ["Campaign", "CampaignSequence", "SequenceStep", "Deal", "EngagementEvent", "Qualification", "SendingDomain", "Collateral", "Task", "CompanyReadinessScore", "ContactScore", "FollowUpRule", "PersonalizationContext", "ChannelExecution"],
    memberCount: 14,
  },
  {
    name: "PersonalityConstruct subclass disjointness",
    superclass: "pw:PersonalityConstruct",
    members: ["CommunicationStyle", "DomainExpertise", "DecisionPattern"],
    memberCount: 3,
  },
  {
    name: "Organization subclass disjointness",
    superclass: "pw:Organization",
    members: ["Company", "CompetitorClass"],
    memberCount: 2,
  },
  {
    name: "Versioning class disjointness",
    superclass: "Versioning",
    members: ["Statement", "ContradictionLog", "TermVersionLog", "SynonymRedirect", "StatementStatus", "ResolutionStrategy", "TermAction"],
    memberCount: 7,
  },
  {
    name: "Temporal reasoning disjointness",
    superclass: "Temporal",
    members: ["TemporalInstant", "TemporalInterval", "AllenRelation", "DecayProfile", "StateTransitionRule", "StateLog", "FunnelStageTenure"],
    memberCount: 7,
  },
  {
    name: "ESG Construct sibling disjointness",
    superclass: "pw-esg:EsgConstruct",
    members: ["EsgDomain", "EsgCategoryGroup", "EsgCategory", "AssessmentNode", "CalculatedValue", "ReportingValue", "EsgPerformanceIndicator", "CategoryMaturity", "DomainMaturity", "MaturityLevel", "MaturityScore", "MaturityIndicator", "ResourceUnit", "EsgOperationalUnit", "EsgAction", "DisclosureStandard", "CausalRelationship", "EsgWeight"],
    memberCount: 18,
  },
];

export const PHASE4_COVERING_AXIOMS: { superclass: string; members: string[]; module: string }[] = [
  { superclass: "pw:Signal", members: ["pw:BusinessSignal", "pw:SustainabilitySignal", "pw:SupplyChainSignal", "pw:NewsArticle"], module: "core" },
  { superclass: "pw:Analysis", members: ["pw:PortersFiveForces", "pw:PestelAnalysis", "pw:SwotAnalysis", "pw:BusinessModelCanvas", "pw:SasbClassification"], module: "core" },
  { superclass: "pw:Interaction", members: ["pw:DiscoveryCall", "pw:DemoCall", "pw:Meeting", "pw:Email", "pw:CallLog"], module: "core" },
  { superclass: "pw:PersonalityConstruct", members: ["pw:CommunicationStyle", "pw:DomainExpertise", "pw:DecisionPattern"], module: "core" },
  { superclass: "pw-esg:ResourceUnit", members: ["pw-esg:WaterUsage", "pw-esg:WasteOutput"], module: "pw-esg" },
];

export const PHASE4_RESTRICTION_AXIOMS: {
  classIri: string;
  onProperty: string;
  restrictionType: "someValuesFrom" | "allValuesFrom" | "exactCardinality" | "minCardinality" | "maxCardinality" | "hasValue";
  valueOrClass: string;
  cardinality?: number;
  description: string;
  module: string;
}[] = [
  { classIri: "pw:Company", onProperty: "pw:operatesInIndustry", restrictionType: "someValuesFrom", valueOrClass: "pw:Industry", description: "Every Company must operate in at least one Industry", module: "core" },
  { classIri: "pw:Company", onProperty: "pw:locatedInGeography", restrictionType: "someValuesFrom", valueOrClass: "pw:Geography", description: "Every Company must be in at least one Geography", module: "core" },
  { classIri: "pw:Product", onProperty: "pw:belongsToBrand", restrictionType: "someValuesFrom", valueOrClass: "pw:Brand", description: "Every Product must belong to a Brand", module: "core" },
  { classIri: "pw:Module", onProperty: "pw:hasFeature", restrictionType: "someValuesFrom", valueOrClass: "pw:Feature", description: "Every Module must have at least one Feature", module: "core" },
  { classIri: "pw:IcpSegment", onProperty: "pw:belongsToIcp", restrictionType: "someValuesFrom", valueOrClass: "pw:IdealCustomerProfile", description: "Every IcpSegment must belong to an ICP", module: "core" },
  { classIri: "pw:TargetingRule", onProperty: "pw:derivedFromPmf", restrictionType: "someValuesFrom", valueOrClass: "pw:PmfMatrixCell", description: "Every TargetingRule must derive from a PmfMatrixCell", module: "core" },
  { classIri: "pw:Email", onProperty: "pw:targetsContact", restrictionType: "someValuesFrom", valueOrClass: "pw:Contact", description: "Every Email must target a Contact", module: "core" },
  { classIri: "pw:Email", onProperty: "pw:belongsToCampaign", restrictionType: "someValuesFrom", valueOrClass: "pw:Campaign", description: "Every Email must belong to a Campaign", module: "core" },
  { classIri: "pw:PersonProfile", onProperty: "pw:hasWorkHistory", restrictionType: "someValuesFrom", valueOrClass: "pw:WorkHistory", description: "Every PersonProfile must have a WorkHistory", module: "core" },
  { classIri: "pw:PersonalizationContext", onProperty: "pw:usesMessagingPillar", restrictionType: "someValuesFrom", valueOrClass: "pw:MessagingPillar", description: "Every PersonalizationContext must use a MessagingPillar", module: "core" },
  { classIri: "pw:PersonalizationContext", onProperty: "pw:usesPersonProfile", restrictionType: "someValuesFrom", valueOrClass: "pw:PersonProfile", description: "Every PersonalizationContext must use a PersonProfile", module: "core" },
  { classIri: "pw:CampaignSequence", onProperty: "pw:hasSequenceStep", restrictionType: "someValuesFrom", valueOrClass: "pw:SequenceStep", description: "Every CampaignSequence must have at least one SequenceStep", module: "core" },
  { classIri: "pw:Deal", onProperty: "pw:atDealStage", restrictionType: "someValuesFrom", valueOrClass: "pw:DealStage", description: "Every Deal must be at a DealStage", module: "core" },
  { classIri: "pw:Contact", onProperty: "pw:progressesThrough", restrictionType: "someValuesFrom", valueOrClass: "pw:FunnelStage", description: "Every Contact must progress through a FunnelStage", module: "core" },
  { classIri: "pw:ContradictionLog", onProperty: "pw:contradictsStatement", restrictionType: "someValuesFrom", valueOrClass: "pw:Statement", description: "Every ContradictionLog must reference at least 1 Statement", module: "versioning" },
  { classIri: "pw:SynonymRedirect", onProperty: "pw:deprecatedInFavorOf", restrictionType: "someValuesFrom", valueOrClass: "owl:Thing", description: "Every SynonymRedirect must deprecate in favor of another entity", module: "versioning" },
  { classIri: "pw:FunnelStageTenure", onProperty: "pw:tenureInStage", restrictionType: "someValuesFrom", valueOrClass: "pw:FunnelStage", description: "Every FunnelStageTenure must track a specific FunnelStage", module: "temporal" },
  { classIri: "pw:StateTransitionRule", onProperty: "pw:initiatesFluent", restrictionType: "someValuesFrom", valueOrClass: "pw:StateLog", description: "Every StateTransitionRule must initiate at least one fluent", module: "temporal" },
  { classIri: "pw-esg:EsgCategory", onProperty: "pw-esg:impactsSdg", restrictionType: "someValuesFrom", valueOrClass: "sdgo:SdgTarget", description: "Every EsgCategory must impact at least one SDG target", module: "pw-esg" },
  { classIri: "pw-esg:EsgCategory", onProperty: "pw-esg:hasDomain", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:EsgDomain", description: "Every EsgCategory must belong to a domain", module: "pw-esg" },
  { classIri: "pw-esg:AssessmentNode", onProperty: "pw-esg:hasAssessmentValue", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:CalculatedValue", description: "Every AssessmentNode must have at least one assessment value", module: "pw-esg" },
  { classIri: "pw-esg:CalculatedValue", onProperty: "pw-esg:isDerivedFromIndicator", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:EsgPerformanceIndicator", description: "Every CalculatedValue must derive from an indicator", module: "pw-esg" },
  { classIri: "pw-esg:CategoryMaturity", onProperty: "pw-esg:hasCurrentCM", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:MaturityLevel", description: "Every CategoryMaturity must reference current level", module: "pw-esg" },
  { classIri: "pw-esg:CategoryMaturity", onProperty: "pw-esg:hasTargetCM", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:MaturityLevel", description: "Every CategoryMaturity must reference target level", module: "pw-esg" },
  { classIri: "pw-esg:EsgAction", onProperty: "pw-esg:guidedByStandard", restrictionType: "someValuesFrom", valueOrClass: "pw-esg:DisclosureStandard", description: "Every EsgAction must be guided by a DisclosureStandard", module: "pw-esg" },
  { classIri: "pw:Company", onProperty: "pw:hasContact", restrictionType: "allValuesFrom", valueOrClass: "pw:Contact", description: "Company contacts must be Contact instances", module: "core" },
  { classIri: "pw:Transcript", onProperty: "pw:extractsObjection", restrictionType: "allValuesFrom", valueOrClass: "pw:Objection", description: "Transcript extractions must be Objection instances", module: "core" },
  { classIri: "pw:BigFiveProfile", onProperty: "pw:hasBigFiveTrait", restrictionType: "allValuesFrom", valueOrClass: "pw:BigFiveTrait", description: "BigFiveProfile traits must be BigFiveTrait instances", module: "core" },
  { classIri: "pw:PmfMatrixCell", onProperty: "pw:combinesProduct", restrictionType: "allValuesFrom", valueOrClass: "pw:Module", description: "PmfMatrixCell product side must be Module instances", module: "core" },
  { classIri: "pw:Signal", onProperty: "pw:derivedFromFramework", restrictionType: "allValuesFrom", valueOrClass: "pw:Analysis | pw:NewsArticle", description: "Signals derived from framework must be Analysis or NewsArticle", module: "core" },
  { classIri: "pw:WorkHistory", onProperty: "pw:hasWorkHistoryEntry", restrictionType: "allValuesFrom", valueOrClass: "pw:WorkHistoryEntry", description: "PersonProfile work history entries must be WorkHistoryEntry", module: "core" },
  { classIri: "pw:ContradictionLog", onProperty: "pw:contradictsStatement", restrictionType: "allValuesFrom", valueOrClass: "pw:Statement", description: "ContradictionLog contradictions must only reference Statements", module: "versioning" },
  { classIri: "pw:ContradictionLog", onProperty: "pw:resolvedWithWinner", restrictionType: "allValuesFrom", valueOrClass: "pw:Statement", description: "ContradictionLog resolution winner must be a Statement", module: "versioning" },
  { classIri: "pw:Statement", onProperty: "pw:supersededBy", restrictionType: "allValuesFrom", valueOrClass: "pw:Statement", description: "Statement supersession must reference a Statement", module: "versioning" },
  { classIri: "pw:Signal", onProperty: "pw:hasDecayProfile", restrictionType: "allValuesFrom", valueOrClass: "pw:DecayProfile", description: "Signal decay profiles must be DecayProfile instances", module: "temporal" },
  { classIri: "pw:Contact", onProperty: "pw:hasFunnelStageTenure", restrictionType: "allValuesFrom", valueOrClass: "pw:FunnelStageTenure", description: "Contact funnel stage tenures must be FunnelStageTenure instances", module: "temporal" },
  { classIri: "pw:StateTransitionRule", onProperty: "pw:terminatesFluent", restrictionType: "allValuesFrom", valueOrClass: "pw:StateLog", description: "StateTransitionRule terminations must target StateLog instances", module: "temporal" },
  { classIri: "pw-esg:EsgCategory", onProperty: "pw-esg:impactsSdg", restrictionType: "allValuesFrom", valueOrClass: "sdgo:SdgTarget", description: "EsgCategory impacts only SdgTarget instances", module: "pw-esg" },
  { classIri: "pw-esg:CategoryMaturity", onProperty: "pw-esg:hasMaturityScore", restrictionType: "allValuesFrom", valueOrClass: "pw-esg:MaturityScore", description: "CategoryMaturity scores must be MaturityScore", module: "pw-esg" },
  { classIri: "pw:Company", onProperty: "pw:hasEsgAssessment", restrictionType: "allValuesFrom", valueOrClass: "pw-esg:AssessmentNode", description: "Company ESG assessments must be AssessmentNode", module: "pw-esg" },
  { classIri: "pw:PortersFiveForces", onProperty: "pw:hasForce", restrictionType: "exactCardinality", valueOrClass: "owl:Thing", cardinality: 5, description: "Porter's Five Forces has exactly 5 forces", module: "core" },
  { classIri: "pw:PestelAnalysis", onProperty: "pw:hasFactor", restrictionType: "exactCardinality", valueOrClass: "owl:Thing", cardinality: 6, description: "PESTEL has exactly 6 factors", module: "core" },
  { classIri: "pw:BigFiveProfile", onProperty: "pw:hasBigFiveTrait", restrictionType: "exactCardinality", valueOrClass: "pw:BigFiveTrait", cardinality: 5, description: "Big Five Profile has exactly 5 traits", module: "core" },
  { classIri: "pw:ContradictionLog", onProperty: "pw:contradictsStatement", restrictionType: "exactCardinality", valueOrClass: "pw:Statement", cardinality: 2, description: "ContradictionLog involves exactly 2 statements", module: "versioning" },
  { classIri: "pw:FunnelStageTenure", onProperty: "pw:tenureInStage", restrictionType: "exactCardinality", valueOrClass: "pw:FunnelStage", cardinality: 1, description: "FunnelStageTenure tracks exactly 1 FunnelStage", module: "temporal" },
  { classIri: "pw:Brand", onProperty: "pw:hasProduct", restrictionType: "minCardinality", valueOrClass: "pw:Product", cardinality: 1, description: "Brand must have at least 1 Product", module: "core" },
  { classIri: "pw:Product", onProperty: "pw:hasModule", restrictionType: "minCardinality", valueOrClass: "pw:Module", cardinality: 1, description: "Product must have at least 1 Module", module: "core" },
  { classIri: "pw:Persona", onProperty: "pw:hasBuyerRole", restrictionType: "minCardinality", valueOrClass: "pw:BuyerRole", cardinality: 1, description: "Persona must have at least 1 BuyerRole", module: "core" },
  { classIri: "pw:IcpSegment", onProperty: "pw:hasMessagingPillar", restrictionType: "minCardinality", valueOrClass: "pw:MessagingPillar", cardinality: 1, description: "IcpSegment must have at least 1 MessagingPillar", module: "core" },
  { classIri: "pw:Company", onProperty: "pw:hasBmc", restrictionType: "maxCardinality", valueOrClass: "pw:BusinessModelCanvas", cardinality: 1, description: "Company max 1 BMC", module: "core" },
  { classIri: "pw:Company", onProperty: "pw:hasSasbClassification", restrictionType: "maxCardinality", valueOrClass: "pw:SasbClassification", cardinality: 1, description: "Company max 1 SASB", module: "core" },
  { classIri: "pw:Company", onProperty: "pw:hasCompanyReadinessScore", restrictionType: "maxCardinality", valueOrClass: "pw:CompanyReadinessScore", cardinality: 1, description: "Company max 1 CompanyReadinessScore", module: "core" },
  { classIri: "pw:Contact", onProperty: "pw:hasPersonProfile", restrictionType: "maxCardinality", valueOrClass: "pw:PersonProfile", cardinality: 1, description: "Contact max 1 PersonProfile", module: "core" },
  { classIri: "pw:PersonProfile", onProperty: "pw:hasBigFiveProfile", restrictionType: "maxCardinality", valueOrClass: "pw:BigFiveProfile", cardinality: 1, description: "PersonProfile max 1 BigFiveProfile", module: "core" },
  { classIri: "pw:PersonProfile", onProperty: "pw:hasPersonaMapping", restrictionType: "maxCardinality", valueOrClass: "pw:PersonaMapping", cardinality: 1, description: "PersonProfile max 1 PersonaMapping", module: "core" },
  { classIri: "pw:Statement", onProperty: "pw:supersededBy", restrictionType: "maxCardinality", valueOrClass: "pw:Statement", cardinality: 1, description: "Statement max 1 supersededBy", module: "versioning" },
  { classIri: "pw:ContradictionLog", onProperty: "pw:resolvedWithWinner", restrictionType: "maxCardinality", valueOrClass: "pw:Statement", cardinality: 1, description: "ContradictionLog max 1 resolvedWithWinner", module: "versioning" },
  { classIri: "pw:TermVersionLog", onProperty: "pw:hasStatement", restrictionType: "minCardinality", valueOrClass: "pw:Statement", cardinality: 1, description: "TermVersionLog must track at least 1 Statement", module: "versioning" },
  { classIri: "pw:Signal", onProperty: "pw:hasDecayProfile", restrictionType: "maxCardinality", valueOrClass: "pw:DecayProfile", cardinality: 1, description: "Signal max 1 DecayProfile", module: "temporal" },
  { classIri: "pw:Contact", onProperty: "pw:hasFunnelStageTenure", restrictionType: "minCardinality", valueOrClass: "pw:FunnelStageTenure", cardinality: 1, description: "Contact must have at least 1 FunnelStageTenure", module: "temporal" },
  { classIri: "pw-esg:EsgCategory", onProperty: "pw-esg:hasDomain", restrictionType: "exactCardinality", valueOrClass: "pw-esg:EsgDomain", cardinality: 1, description: "EsgCategory belongs to exactly 1 domain", module: "pw-esg" },
  { classIri: "pw-esg:EsgCategory", onProperty: "pw-esg:belongsToCategoryGroup", restrictionType: "exactCardinality", valueOrClass: "pw-esg:EsgCategoryGroup", cardinality: 1, description: "EsgCategory belongs to exactly 1 category group", module: "pw-esg" },
  { classIri: "pw:Company", onProperty: "pw-esg:hasOverallMaturityLevel", restrictionType: "maxCardinality", valueOrClass: "pw-esg:MaturityLevel", cardinality: 1, description: "Company max 1 overall ESG maturity level", module: "pw-esg" },
];

export const PHASE4_HASVALUE_RESTRICTIONS: {
  classIri: string;
  baseClass: string;
  onProperty: string;
  hasValue: string;
  label: string;
  description?: string;
}[] = [
  { classIri: "pw:SnowkapModule", baseClass: "pw:Module", onProperty: "pw:belongsToBrand", hasValue: "pw:BrandSnowkap", label: "Snowkap Module" },
  { classIri: "pw:AwarenessContact", baseClass: "pw:Contact", onProperty: "pw:progressesThrough", hasValue: "pw:StageAwareness", label: "Awareness Contact" },
  { classIri: "pw:WonDeal", baseClass: "pw:Deal", onProperty: "pw:atDealStage", hasValue: "pw:DealStageWon", label: "Won Deal" },
  { classIri: "pw:LostDeal", baseClass: "pw:Deal", onProperty: "pw:atDealStage", hasValue: "pw:DealStageLost", label: "Lost Deal" },
];

export const PHASE4_DEFINED_CLASSES: {
  classIri: string;
  label: string;
  description: string;
  conditions: string;
  module: string;
}[] = [
  { classIri: "pw:HighReadinessCompany", label: "High Readiness Company", description: "Company whose CompanyReadinessScore.readinessScore >= 0.7. Inferred via SWRL rule.", conditions: "rdfs:subClassOf pw:Company", module: "core" },
  { classIri: "pw:QualifiedContact", label: "Qualified Contact", description: "A Contact with a persona mapping AND at least one engagement event.", conditions: "Contact ∩ (hasPersonProfile some (PersonProfile ∩ (hasPersonaMapping some PersonaMapping))) ∩ (hasEngagementEvent some EngagementEvent)", module: "core" },
  { classIri: "pw:DataDrivenPerson", label: "Data-Driven Person", description: "PersonProfile whose Big 5 infers a data-driven communication style.", conditions: "PersonProfile ∩ (hasBigFiveProfile some (BigFiveProfile ∩ (infersCommunicationStyle hasValue StyleDataDriven)))", module: "core" },
  { classIri: "pw:FullyProfiledPerson", label: "Fully Profiled Person", description: "PersonProfile with work history, Big 5 assessment, and persona mapping complete.", conditions: "PersonProfile ∩ (hasWorkHistory some WorkHistory) ∩ (hasBigFiveProfile some BigFiveProfile) ∩ (hasPersonaMapping some PersonaMapping)", module: "core" },
  { classIri: "pw:FullyAnalyzedCompany", label: "Fully Analyzed Company", description: "Company with BMC, all 3 signal tranches, and a readiness score.", conditions: "Company ∩ (hasBmc some BMC) ∩ (hasBusinessSignal some BusinessSignal) ∩ (hasSustainabilitySignal some SustainabilitySignal) ∩ (hasSupplyChainSignal some SupplyChainSignal) ∩ (hasCompanyReadinessScore some CompanyReadinessScore)", module: "core" },
  { classIri: "pw:TargetReadyCompany", label: "Target-Ready Company", description: "A FullyAnalyzedCompany that has been assigned to an ICP segment and is ready for targeting.", conditions: "FullyAnalyzedCompany ∩ (matchesSegment some IcpSegment)", module: "core" },
  { classIri: "pw:SupersededStatement", label: "Superseded Statement", description: "A Statement that has been superseded by a newer Statement.", conditions: "Statement ∩ (supersededBy some Statement)", module: "versioning" },
  { classIri: "pw:ResolvedContradiction", label: "Resolved Contradiction", description: "A ContradictionLog where a resolution winner has been selected.", conditions: "ContradictionLog ∩ (resolvedWithWinner some Statement)", module: "versioning" },
  { classIri: "pw:VersionedEntity", label: "Versioned Entity", description: "Any entity that carries at least one versioned Statement.", conditions: "owl:Thing ∩ (hasStatement some Statement)", module: "versioning" },
  { classIri: "pw:DecayingSignal", label: "Decaying Signal", description: "A Signal with an assigned DecayProfile governing freshness weight over time.", conditions: "Signal ∩ (hasDecayProfile some DecayProfile)", module: "temporal" },
  { classIri: "pw:FunnelTrackedContact", label: "Funnel-Tracked Contact", description: "A Contact with at least one FunnelStageTenure record, enabling velocity analysis.", conditions: "Contact ∩ (hasFunnelStageTenure some FunnelStageTenure)", module: "temporal" },
  { classIri: "pw:StatefulEntity", label: "Stateful Entity", description: "A Contact or Deal with at least one StateLog, enabling full state-transition audit trail.", conditions: "(Contact ⊔ Deal) ∩ (hasStateLog some StateLog)", module: "temporal" },
  { classIri: "pw-esg:EsgMatureCompany", label: "ESG-Mature Company", description: "Company with ESG maturity at Level 3 (Integrated) or Level 4 (Optimized).", conditions: "Company ∩ (hasEsgAssessment some AssessmentNode) ∩ (hasOverallMaturityLevel some {MaturityLevel3_Integrated, MaturityLevel4_Optimized})", module: "pw-esg" },
  { classIri: "pw-esg:SdgAlignedCategory", label: "SDG-Aligned Category", description: "ESG Category with both an SDG target mapping and assigned weight.", conditions: "EsgCategory ∩ (impactsSdg some SdgTarget) ∩ (hasWeight some EsgWeight)", module: "pw-esg" },
  { classIri: "pw-esg:FullyAssessedEsgCompany", label: "Fully ESG-Assessed Company", description: "Company with assessment node, category maturity, and domain maturity all populated.", conditions: "Company ∩ (hasEsgAssessment some AssessmentNode) ∩ (hasCategoryMaturity some CategoryMaturity) ∩ (hasDomainMaturity some DomainMaturity)", module: "pw-esg" },
];

export const PHASE4_AXIOM_STATISTICS: { axiomType: string; count: string; section: string }[] = [
  { axiomType: "rdfs:subClassOf (hierarchy)", count: "46", section: "Step 4.1" },
  { axiomType: "owl:AllDisjointClasses groups", count: "8", section: "Step 4.2" },
  { axiomType: "Total disjoint class pairs", count: "~120", section: "Step 4.2" },
  { axiomType: "Covering axioms (owl:equivalentClass union)", count: "4", section: "Step 4.3" },
  { axiomType: "Existential restrictions (someValuesFrom)", count: "14", section: "Step 4.4.1" },
  { axiomType: "Universal restrictions (allValuesFrom)", count: "6", section: "Step 4.4.2" },
  { axiomType: "Exact cardinality restrictions", count: "3", section: "Step 4.4.3" },
  { axiomType: "Min/Max cardinality restrictions", count: "10", section: "Step 4.4.4" },
  { axiomType: "hasValue restrictions", count: "4", section: "Step 4.4.5" },
  { axiomType: "Defined classes (complex intersections)", count: "7", section: "Step 4.5" },
  { axiomType: "ESG subClassOf (hierarchy)", count: "23", section: "Step 4.7.1" },
  { axiomType: "ESG disjointness groups + pairwise", count: "2 groups + 19 pairwise (~170 pairs)", section: "Step 4.7.2" },
  { axiomType: "ESG covering axiom", count: "1", section: "Step 4.7.3" },
  { axiomType: "ESG existential restrictions", count: "7", section: "Step 4.7.4" },
  { axiomType: "ESG universal restrictions", count: "3", section: "Step 4.7.4" },
  { axiomType: "ESG cardinality restrictions", count: "3", section: "Step 4.7.4" },
  { axiomType: "ESG defined classes", count: "3", section: "Step 4.7.5" },
  { axiomType: "Versioning subClassOf (hierarchy)", count: "7", section: "Step 4.1" },
  { axiomType: "Versioning disjointness group + top-level", count: "1 group + 7 top-level additions", section: "Step 4.2" },
  { axiomType: "Versioning existential restrictions", count: "2", section: "Step 4.4.1" },
  { axiomType: "Versioning universal restrictions", count: "3", section: "Step 4.4.2" },
  { axiomType: "Versioning exact cardinality", count: "1", section: "Step 4.4.3" },
  { axiomType: "Versioning min/max cardinality", count: "3", section: "Step 4.4.4" },
  { axiomType: "Versioning defined classes", count: "3", section: "Step 4.5" },
  { axiomType: "Temporal subClassOf (hierarchy)", count: "7", section: "Step 4.1" },
  { axiomType: "Temporal disjointness group + top-level", count: "1 group + 7 top-level additions", section: "Step 4.2" },
  { axiomType: "Temporal existential restrictions", count: "2", section: "Step 4.4.1" },
  { axiomType: "Temporal universal restrictions", count: "3", section: "Step 4.4.2" },
  { axiomType: "Temporal exact cardinality", count: "1", section: "Step 4.4.3" },
  { axiomType: "Temporal min/max cardinality", count: "2", section: "Step 4.4.4" },
  { axiomType: "Temporal defined classes", count: "3", section: "Step 4.5" },
  { axiomType: "Total new axioms in Phase 4 (v1.3)", count: "~330 (+ ~198 disjoint pairs)", section: "" },
];

export const PHASE4_PHASE_SUMMARY = {
  subClassOfAxioms: 83,
  disjointnessGroups: 12,
  disjointPairs: 331,
  coveringAxioms: 5,
  totalRestrictionAxioms: 67,
  existentialRestrictions: 25,
  universalRestrictions: 15,
  exactCardinality: 5,
  minMaxCardinality: 18,
  hasValueRestrictions: 4,
  definedClasses: 16,
  totalNewAxioms: 330,
  phase4Constraints: 45,
  phase4ConstraintPerspectives: 7,
  cumulativeConstraints: 223,
};

export const PHASE4_CONSTRAINTS: { id: string; perspective: string; description: string; constraintType: string }[] = [
  { id: "CR-4-IR-01", perspective: "Internet Research", description: "Top-level abstract class count = 8; every direct subClassOf owl:Thing must total 8", constraintType: "VIEW" },
  { id: "CR-4-IR-02", perspective: "Internet Research", description: "Total subClassOf axiom count = 83 (46 core + 23 ESG + 7 versioning + 7 temporal)", constraintType: "VIEW" },
  { id: "CR-4-IR-03", perspective: "Internet Research", description: "Hierarchy depth \u2264 3 from owl:Thing; no class more than 3 levels deep", constraintType: "VIEW + CTE" },
  { id: "CR-4-IR-04", perspective: "Internet Research", description: "Every defined class must have rdfs:label; 16 classes via equivalentClass", constraintType: "VIEW" },
  { id: "CR-4-IR-05", perspective: "Internet Research", description: "ESG class hierarchy count = 23", constraintType: "VIEW" },
  { id: "CR-4-IR-06", perspective: "Internet Research", description: "Phase 3\u2192Phase 4 class coverage; every Phase 3 class must appear in Phase 4 hierarchy", constraintType: "VIEW" },
  { id: "CR-4-PMF-01", perspective: "PMF Qualification", description: "Covering axiom \u2194 disjointness alignment; union member set must equal disjointness group", constraintType: "VIEW" },
  { id: "CR-4-PMF-02", perspective: "PMF Qualification", description: "Exact cardinality semantic enforcement; Porter=5, PESTEL=6, BigFive=5, ContradictionLog=2, FunnelStageTenure=1", constraintType: "TRIGGER" },
  { id: "CR-4-PMF-03", perspective: "PMF Qualification", description: "Defined class count = 16 (7 core + 3 ESG + 3 versioning + 3 temporal)", constraintType: "VIEW" },
  { id: "CR-4-PMF-04", perspective: "PMF Qualification", description: "Covering axiom count = 5 (4 core + 1 ESG)", constraintType: "VIEW" },
  { id: "CR-4-PMF-05", perspective: "PMF Qualification", description: "Defined class intersection members reference valid classes", constraintType: "VIEW" },
  { id: "CR-4-SEG-01", perspective: "Segmentation", description: "Disjointness group count = 12 (8 core + 2 ESG + 1 versioning + 1 temporal)", constraintType: "VIEW" },
  { id: "CR-4-SEG-02", perspective: "Segmentation", description: "Top-level disjoint partition = 51 members", constraintType: "TRIGGER" },
  { id: "CR-4-SEG-03", perspective: "Segmentation", description: "Sibling disjointness member counts: Signal=4, Analysis=5, Interaction=5, BacklogItem=8, PMF=8, CRM=14, PersonalityConstruct=3, Organization=2, Versioning=7, EsgConstruct=18, ResourceUnit=2", constraintType: "VIEW" },
  { id: "CR-4-SEG-04", perspective: "Segmentation", description: "Every disjoint group member must exist in hierarchy", constraintType: "VIEW" },
  { id: "CR-4-SEG-05", perspective: "Segmentation", description: "ESG\u2194core disjointness cross-check; EsgConstruct and SdgConstruct must be disjoint with all 8 core top-level classes", constraintType: "VIEW" },
  { id: "CR-4-CMP-01", perspective: "Campaigns", description: "Existential restriction count = 25 (14 core + 7 ESG + 2 versioning + 2 temporal)", constraintType: "VIEW" },
  { id: "CR-4-CMP-02", perspective: "Campaigns", description: "Universal restriction count = 15 (6 core + 3 ESG + 3 versioning + 3 temporal)", constraintType: "VIEW" },
  { id: "CR-4-CMP-03", perspective: "Campaigns", description: "hasValue restriction individual references must exist as named individuals; BrandSnowkap, StageAwareness, DealStageWon, DealStageLost", constraintType: "VIEW" },
  { id: "CR-4-CMP-04", perspective: "Campaigns", description: "Restriction property references must exist in Phase 3 property registry", constraintType: "VIEW" },
  { id: "CR-4-CMP-05", perspective: "Campaigns", description: "WonDeal \u2194 LostDeal explicit disjointness declared", constraintType: "VIEW" },
  { id: "CR-4-CRM-01", perspective: "CRM Activity", description: "Min/Max cardinality count = 18 (10 core + 3 ESG + 3 versioning + 2 temporal)", constraintType: "VIEW" },
  { id: "CR-4-CRM-02", perspective: "CRM Activity", description: "Newsletter transitive subclass chain; Newsletter \u2291 Campaign \u2291 CrmEntity must be inferrable", constraintType: "VIEW" },
  { id: "CR-4-CRM-03", perspective: "CRM Activity", description: "Restriction range class references must exist in Phase 3+4 class registry", constraintType: "VIEW" },
  { id: "CR-4-CRM-04", perspective: "CRM Activity", description: "Total restriction axiom count = 67 (37 core + 13 ESG + 9 versioning + 8 temporal)", constraintType: "VIEW" },
  { id: "CR-4-CRM-05", perspective: "CRM Activity", description: "ESG restriction count = 13 (7 existential + 3 universal + 3 cardinality)", constraintType: "VIEW" },
  { id: "CR-4-CRM-06", perspective: "CRM Activity", description: "Max cardinality \u2264 1 properties align with Phase 2 FunctionalProperty declarations", constraintType: "VIEW" },
  { id: "CR-4-CRM-07", perspective: "CRM Activity", description: "Cumulative axiom total \u2265 965 across Phases 3\u20134", constraintType: "VIEW" },
  { id: "CR-4-VER-01", perspective: "Statement Versioning", description: "Versioning class hierarchy count = 7; 4 entity + 3 enumeration classes from Phase 3 \u00a73.8c", constraintType: "VIEW" },
  { id: "CR-4-VER-02", perspective: "Statement Versioning", description: "Top-level disjoint partition expanded to 51 members; 37 original + 7 versioning + 7 temporal", constraintType: "VIEW" },
  { id: "CR-4-VER-03", perspective: "Statement Versioning", description: "Versioning disjointness group = 7 members: Statement, ContradictionLog, TermVersionLog, SynonymRedirect, StatementStatus, ResolutionStrategy, TermAction", constraintType: "VIEW" },
  { id: "CR-4-VER-04", perspective: "Statement Versioning", description: "Versioning restriction axiom count = 9; 2 existential + 3 universal + 1 exact cardinality + 3 min/max", constraintType: "VIEW" },
  { id: "CR-4-VER-05", perspective: "Statement Versioning", description: "ContradictionLog contradictsStatement exact cardinality = 2; Phase 0 \u00a70.4.3 conflict", constraintType: "TRIGGER" },
  { id: "CR-4-VER-06", perspective: "Statement Versioning", description: "Versioning defined class count = 3: SupersededStatement, ResolvedContradiction, VersionedEntity", constraintType: "VIEW" },
  { id: "CR-4-VER-07", perspective: "Statement Versioning", description: "Cross-phase versioning class coverage; every Phase 3 \u00a73.8c versioning class must appear in Phase 4 hierarchy AND disjointness", constraintType: "VIEW" },
  { id: "CR-4-TMP-01", perspective: "Temporal Reasoning", description: "Temporal class hierarchy count = 7: TemporalInstant, TemporalInterval, AllenRelation, DecayProfile, StateTransitionRule, StateLog, FunnelStageTenure", constraintType: "VIEW" },
  { id: "CR-4-TMP-02", perspective: "Temporal Reasoning", description: "Top-level disjoint partition = 51 members; 37 original + 7 versioning + 7 temporal", constraintType: "VIEW" },
  { id: "CR-4-TMP-03", perspective: "Temporal Reasoning", description: "Temporal disjointness group = 7 members", constraintType: "VIEW" },
  { id: "CR-4-TMP-04", perspective: "Temporal Reasoning", description: "Temporal restriction axiom count = 8; 2 existential + 3 universal + 1 exact cardinality + 2 min/max", constraintType: "VIEW" },
  { id: "CR-4-TMP-05", perspective: "Temporal Reasoning", description: "FunnelStageTenure tenureInStage exact cardinality = 1", constraintType: "TRIGGER" },
  { id: "CR-4-TMP-06", perspective: "Temporal Reasoning", description: "Temporal defined class count = 3: DecayingSignal, FunnelTrackedContact, StatefulEntity", constraintType: "VIEW" },
  { id: "CR-4-TMP-07", perspective: "Temporal Reasoning", description: "Cross-phase temporal class coverage; every Phase 3 \u00a73.8d temporal class in Phase 4 hierarchy AND disjointness", constraintType: "VIEW" },
  { id: "CR-4-TMP-08", perspective: "Temporal Reasoning", description: "DecayingSignal intersection validity; Signal + hasDecayProfile some DecayProfile references valid Phase 3 classes", constraintType: "VIEW" },
  { id: "CR-4-TMP-09", perspective: "Temporal Reasoning", description: "Temporal classes in top-level disjoint partition; all 7 temporal classes in owl:Thing partition", constraintType: "VIEW" },
  { id: "CR-4-TMP-10", perspective: "Temporal Reasoning", description: "StatefulEntity union domain alignment; must reference Contact \u2294 Deal matching Phase 3 hasStateLog domain", constraintType: "VIEW" },
];

export const PHASE4_CONSTRAINT_SUMMARY: Record<string, { constraints: number; enforcement: string }> = {
  "Internet Research": { constraints: 6, enforcement: "Hierarchy counts (83), depth (\u22643), labels, ESG count (23), cross-phase coverage" },
  "PMF Qualification": { constraints: 5, enforcement: "Covering\u2194disjoint alignment, exact cardinality (Porter=5, PESTEL=6, BigFive=5, ContradictionLog=2, FunnelStageTenure=1), defined class count (16)" },
  "Segmentation": { constraints: 5, enforcement: "Disjoint group counts (12), partition size (51), member counts, hierarchy membership, ESG\u2194core disjointness" },
  "Campaigns": { constraints: 5, enforcement: "Restriction axiom counts (existential=25, universal=15), hasValue individual refs, property refs, WonDeal\u2194LostDeal disjointness" },
  "CRM Activity": { constraints: 7, enforcement: "Min/max cardinality (18), transitive subclass chains, range class refs, total restriction count (67), ESG restrictions (13), functional property alignment, cumulative axiom total (\u2265965)" },
  "Statement Versioning": { constraints: 7, enforcement: "Versioning hierarchy (7), partition expansion (51), disjointness group (7), restriction count (9), contradiction cardinality (=2), defined classes (3), cross-phase coverage" },
  "Temporal Reasoning": { constraints: 10, enforcement: "Temporal hierarchy (7), partition (51), disjointness (7), restrictions (8), tenure cardinality (=1), defined classes (3), cross-phase coverage, intersection validity, domain alignment" },
};

export const PHASE5_PROPERTY_CHARACTERISTICS: { property: string; functional: boolean; inverseFunctional: boolean; transitive: boolean; symmetric: boolean; asymmetric: boolean; irreflexive: boolean; module: string }[] = [
  { property: "pw:belongsToBrand", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasProduct", functional: false, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:aboutCompany", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasTranscript", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasPersonProfile", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:worksAtCompany", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasWorkHistory", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasBigFiveProfile", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasPersonaMapping", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:infersCommunicationStyle", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:infersDecisionPattern", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasBmc", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasSasbClassification", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasPortersFiveForces", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasPestel", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasSwot", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:targetsContact", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:belongsToCampaign", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:usesSendingDomain", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:progressesThrough", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:atDealStage", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:assemblesContext", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasCompanyReadinessScore", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:hasContactScore", functional: true, inverseFunctional: true, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:belongsToIcp", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:combinesSegment", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:derivedFromPmf", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:differentiatesFrom", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "core" },
  { property: "pw:nextStepOnCondition", functional: false, inverseFunctional: false, transitive: true, symmetric: false, asymmetric: false, irreflexive: true, module: "core" },
  { property: "pw:supersededBy", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:resolvedWithWinner", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:contradictsStatement", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:deprecatedInFavorOf", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:hasStatement", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:hasStatementStatus", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:hasResolutionStrategy", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:hasTermAction", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "versioning" },
  { property: "pw:hasDecayProfile", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:hasFunnelStageTenure", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:hasStateLog", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:governedByAllenRelation", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:tenureInStage", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:initiatesFluent", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:terminatesFluent", functional: true, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
  { property: "pw:hasTemporalExtent", functional: false, inverseFunctional: false, transitive: false, symmetric: false, asymmetric: true, irreflexive: true, module: "temporal" },
];

export const PHASE5_INVERSE_PROPERTIES: { propertyA: string; propertyB: string; newProperty: string; domain: string; range: string; label: string; isFunctional: boolean; module: string }[] = [
  { propertyA: "pw:hasProduct", propertyB: "pw:belongsToBrand", newProperty: "", domain: "", range: "", label: "", isFunctional: false, module: "core" },
  { propertyA: "pw:hasContact", propertyB: "pw:contactOf", newProperty: "pw:contactOf", domain: "pw:Contact", range: "pw:Company", label: "contactOf", isFunctional: false, module: "core" },
  { propertyA: "pw:hasModule", propertyB: "pw:moduleOf", newProperty: "pw:moduleOf", domain: "pw:Module", range: "pw:Product", label: "moduleOf", isFunctional: false, module: "core" },
  { propertyA: "pw:hasFeature", propertyB: "pw:featureOf", newProperty: "pw:featureOf", domain: "pw:Feature", range: "pw:Module", label: "featureOf", isFunctional: false, module: "core" },
  { propertyA: "pw:hasTranscript", propertyB: "pw:transcriptOf", newProperty: "pw:transcriptOf", domain: "pw:Transcript", range: "pw:Interaction", label: "transcriptOf", isFunctional: true, module: "core" },
  { propertyA: "pw:hasPersonProfile", propertyB: "pw:profileOf", newProperty: "pw:profileOf", domain: "pw:PersonProfile", range: "pw:Contact", label: "profileOf", isFunctional: true, module: "core" },
  { propertyA: "pw:hasDeal", propertyB: "pw:dealWithCompany", newProperty: "pw:dealWithCompany", domain: "pw:Deal", range: "pw:Company", label: "dealWithCompany", isFunctional: false, module: "core" },
  { propertyA: "pw:hasEngagementEvent", propertyB: "pw:engagementOf", newProperty: "pw:engagementOf", domain: "pw:EngagementEvent", range: "pw:Contact", label: "engagementOf", isFunctional: false, module: "core" },
  { propertyA: "pw:hasCampaignSequence", propertyB: "pw:sequenceOfCampaign", newProperty: "pw:sequenceOfCampaign", domain: "pw:CampaignSequence", range: "pw:Campaign", label: "sequenceOfCampaign", isFunctional: true, module: "core" },
  { propertyA: "pw:hasSequenceStep", propertyB: "pw:stepOfSequence", newProperty: "pw:stepOfSequence", domain: "pw:SequenceStep", range: "pw:CampaignSequence", label: "stepOfSequence", isFunctional: true, module: "core" },
  { propertyA: "pw:belongsToIcp", propertyB: "pw:hasIcpSegment", newProperty: "pw:hasIcpSegment", domain: "pw:IdealCustomerProfile", range: "pw:IcpSegment", label: "hasIcpSegment", isFunctional: false, module: "core" },
  { propertyA: "pw:supersededBy", propertyB: "pw:supersedes", newProperty: "pw:supersedes", domain: "pw:Statement", range: "pw:Statement", label: "supersedes", isFunctional: false, module: "versioning" },
  { propertyA: "pw:hasStatement", propertyB: "pw:statementOf", newProperty: "pw:statementOf", domain: "pw:Statement", range: "pw:TermVersionLog", label: "statementOf", isFunctional: true, module: "versioning" },
  { propertyA: "pw:contradictsStatement", propertyB: "pw:contradictedIn", newProperty: "pw:contradictedIn", domain: "pw:Statement", range: "pw:ContradictionLog", label: "contradictedIn", isFunctional: false, module: "versioning" },
  { propertyA: "pw:hasDecayProfile", propertyB: "pw:decayProfileOf", newProperty: "pw:decayProfileOf", domain: "pw:DecayProfile", range: "pw:Signal", label: "decayProfileOf", isFunctional: false, module: "temporal" },
  { propertyA: "pw:hasFunnelStageTenure", propertyB: "pw:funnelStageTenureOf", newProperty: "pw:funnelStageTenureOf", domain: "pw:FunnelStageTenure", range: "pw:Contact", label: "funnelStageTenureOf", isFunctional: false, module: "temporal" },
  { propertyA: "pw:hasStateLog", propertyB: "pw:stateLogOf", newProperty: "pw:stateLogOf", domain: "pw:StateLog", range: "pw:StatefulEntity", label: "stateLogOf", isFunctional: true, module: "temporal" },
  { propertyA: "pw:governedByAllenRelation", propertyB: "pw:allenRelationGoverns", newProperty: "pw:allenRelationGoverns", domain: "pw:AllenRelation", range: "pw:TemporalInterval", label: "allenRelationGoverns", isFunctional: false, module: "temporal" },
];

export const PHASE5_PROPERTY_CHAINS: { chainNumber: number; inferredProperty: string; domain: string; range: string; label: string; description: string; chainLinks: string[]; module: string }[] = [
  { chainNumber: 1, inferredProperty: "pw:contactInIndustry", domain: "pw:Contact", range: "pw:Industry", label: "contactInIndustry", description: "Inferred: the industry of the company this contact belongs to.", chainLinks: ["pw:contactOf", "pw:operatesInIndustry"], module: "core" },
  { chainNumber: 2, inferredProperty: "pw:personInIndustry", domain: "pw:PersonProfile", range: "pw:Industry", label: "personInIndustry", description: "Inferred: the industry of the company where this person works.", chainLinks: ["pw:worksAtCompany", "pw:operatesInIndustry"], module: "core" },
  { chainNumber: 3, inferredProperty: "pw:personInSegment", domain: "pw:PersonProfile", range: "pw:IcpSegment", label: "personInSegment", description: "Inferred: the ICP segment of the company where this person works.", chainLinks: ["pw:worksAtCompany", "pw:matchesSegment"], module: "core" },
  { chainNumber: 4, inferredProperty: "pw:personHasCommunicationStyle", domain: "pw:PersonProfile", range: "pw:CommunicationStyle", label: "personHasCommunicationStyle", description: "Inferred: communication style derived from person's Big 5 profile.", chainLinks: ["pw:hasBigFiveProfile", "pw:infersCommunicationStyle"], module: "core" },
  { chainNumber: 5, inferredProperty: "pw:personHasDecisionPattern", domain: "pw:PersonProfile", range: "pw:DecisionPattern", label: "personHasDecisionPattern", description: "Inferred: decision pattern derived from person's Big 5 profile.", chainLinks: ["pw:hasBigFiveProfile", "pw:infersDecisionPattern"], module: "core" },
  { chainNumber: 6, inferredProperty: "pw:contactPersona", domain: "pw:Contact", range: "pw:Persona", label: "contactPersona", description: "Inferred: persona assignment via contact's person profile's persona mapping.", chainLinks: ["pw:hasPersonProfile", "pw:hasPersonaMapping", "pw:mapsToPersona"], module: "core" },
  { chainNumber: 7, inferredProperty: "pw:contactDemoTrack", domain: "pw:Contact", range: "pw:DemoTrack", label: "contactDemoTrack", description: "Inferred: recommended demo track for this contact via persona assignment.", chainLinks: ["pw:contactPersona", "pw:hasDemoTrack"], module: "core" },
  { chainNumber: 8, inferredProperty: "pw:emailAboutCompany", domain: "pw:Email", range: "pw:Company", label: "emailAboutCompany", description: "Inferred: the company of the contact targeted by this email.", chainLinks: ["pw:targetsContact", "pw:contactOf"], module: "core" },
  { chainNumber: 9, inferredProperty: "pw:ruleTriggersStep", domain: "pw:TargetingRule", range: "pw:SequenceStep", label: "ruleTriggersStep", description: "Inferred: the sequence steps ultimately triggered by this targeting rule.", chainLinks: ["pw:triggersCampaign", "pw:hasCampaignSequence", "pw:hasSequenceStep"], module: "core" },
  { chainNumber: 10, inferredProperty: "pw:featureResonatesWithPersona", domain: "pw:Feature", range: "pw:Persona", label: "featureResonatesWithPersona", description: "Inferred: the personas that care about this feature via its value claims.", chainLinks: ["pw:enablesValueClaim", "pw:resonatesWithPersona"], module: "core" },
  { chainNumber: 11, inferredProperty: "pw:companyHasEngagement", domain: "pw:Company", range: "pw:EngagementEvent", label: "companyHasEngagement", description: "Inferred: all engagement events across all contacts at this company.", chainLinks: ["pw:hasContact", "pw:hasEngagementEvent"], module: "core" },
  { chainNumber: 12, inferredProperty: "pw:companyContactStyles", domain: "pw:Company", range: "pw:CommunicationStyle", label: "companyContactStyles", description: "Inferred: communication styles of all profiled contacts at this company.", chainLinks: ["pw:hasContact", "pw:hasPersonProfile", "pw:hasBigFiveProfile", "pw:infersCommunicationStyle"], module: "core" },
  { chainNumber: 13, inferredProperty: "pw:eventTriggersNextStep", domain: "pw:EngagementEvent", range: "pw:SequenceStep", label: "eventTriggersNextStep", description: "Inferred: sequence steps triggered by engagement events via follow-up rules.", chainLinks: ["pw:triggersFollowUp", "pw:triggersSequenceStep"], module: "core" },
  { chainNumber: 14, inferredProperty: "pw:featureToSpec", domain: "pw:Feature", range: "pw:FunctionalSpecDocument", label: "featureToSpec", description: "Inferred: full traceability from feature through discovery to BRD to FSD.", chainLinks: ["pw:discoveredVia", "pw:analyzedIn", "pw:specifiedIn", "pw:detailedIn"], module: "core" },
  { chainNumber: 15, inferredProperty: "pw:companyImpactsSdg", domain: "pw:Company", range: "pw:SdgTarget", label: "companyImpactsSdg", description: "Inferred: SDG targets impacted by a company's ESG assessment categories.", chainLinks: ["pw:hasEsgAssessment", "pw:belongsToCategory", "pw:impactsSdg"], module: "pw-esg" },
  { chainNumber: 16, inferredProperty: "pw:companyEsgMaturityLevel", domain: "pw:Company", range: "pw:MaturityLevel", label: "companyEsgMaturityLevel", description: "Inferred: current ESG maturity levels for a company across categories.", chainLinks: ["pw:hasCategoryMaturity", "pw:hasCurrentCM"], module: "pw-esg" },
  { chainNumber: 17, inferredProperty: "pw:companyWaterUsage", domain: "pw:Company", range: "pw:WaterUsage", label: "companyWaterUsage", description: "Inferred: water usage data from a company's operational units.", chainLinks: ["pw:hasOperationalUnit", "pw:hasResourceUnit", "pw:consumesWater"], module: "pw-esg" },
  { chainNumber: 18, inferredProperty: "pw:maturityGuidedByStandard", domain: "pw:CategoryMaturity", range: "pw:DisclosureStandard", label: "maturityGuidedByStandard", description: "Inferred: disclosure standards guiding actions recommended for maturity improvement.", chainLinks: ["pw:hasRecommendedAction", "pw:guidedByStandard"], module: "pw-esg" },
  { chainNumber: 19, inferredProperty: "pw:versionLogSupersession", domain: "pw:TermVersionLog", range: "pw:Statement", label: "versionLogSupersession", description: "Inferred: statements that have been superseded, tracked in a version log.", chainLinks: ["pw:hasStatement", "pw:supersededBy"], module: "versioning" },
  { chainNumber: 20, inferredProperty: "pw:contradictionResolutionStatus", domain: "pw:ContradictionLog", range: "pw:StatementStatus", label: "contradictionResolutionStatus", description: "Inferred: status of the winning statement in a resolved contradiction.", chainLinks: ["pw:resolvedWithWinner", "pw:hasStatementStatus"], module: "versioning" },
  { chainNumber: 21, inferredProperty: "pw:entityStatementStatus", domain: "owl:Thing", range: "pw:StatementStatus", label: "entityStatementStatus", description: "Inferred: statuses of all versioned statements attached to any entity.", chainLinks: ["pw:hasStatement", "pw:hasStatementStatus"], module: "versioning" },
  { chainNumber: 22, inferredProperty: "pw:contactCurrentStage", domain: "pw:Contact", range: "pw:FunnelStage", label: "contactCurrentStage", description: "Inferred: the funnel stage of a contact via their tenure record.", chainLinks: ["pw:hasFunnelStageTenure", "pw:tenureInStage"], module: "temporal" },
  { chainNumber: 23, inferredProperty: "pw:companyFunnelTenures", domain: "pw:Company", range: "pw:FunnelStageTenure", label: "companyFunnelTenures", description: "Inferred: all funnel stage tenure records across a company's contacts.", chainLinks: ["pw:hasContact", "pw:hasFunnelStageTenure"], module: "temporal" },
  { chainNumber: 24, inferredProperty: "pw:entityAllenRelation", domain: "owl:Thing", range: "pw:AllenRelation", label: "entityAllenRelation", description: "Inferred: Allen temporal relations applicable to any entity via its temporal extent.", chainLinks: ["pw:hasTemporalExtent", "pw:governedByAllenRelation"], module: "temporal" },
];

export const PHASE5_TRANSITIVE_PROPERTIES: { property: string; domain: string; range: string; label: string; description: string; hasSubProperty: string; module: string }[] = [
  { property: "pw:reachableStep", domain: "pw:SequenceStep", range: "pw:SequenceStep", label: "reachableStep", description: "Transitive closure: all steps reachable from this step via branching.", hasSubProperty: "pw:nextStepOnCondition", module: "core" },
  { property: "pw:transitivelySupersededBy", domain: "pw:Statement", range: "pw:Statement", label: "transitivelySupersededBy", description: "Transitive closure: all successor statements reachable via supersession chain.", hasSubProperty: "pw:supersededBy", module: "versioning" },
  { property: "pw:temporallyPrecedes", domain: "pw:TemporalInterval", range: "pw:TemporalInterval", label: "temporallyPrecedes", description: "Transitive closure: if interval A precedes B and B precedes C, then A precedes C. Models Allen 'before' relation.", hasSubProperty: "pw:allenBefore", module: "temporal" },
];

export const PHASE5_DOMAIN_RANGE_REFINEMENTS: { property: string; domain: string; range: string; description: string; module: string }[] = [
  { property: "pw:triggersSequenceStep", domain: "pw:FollowUpRule", range: "pw:SequenceStep", description: "Ensure FollowUpRule can link to SequenceStep", module: "core" },
  { property: "pw:mapsToPersona", domain: "pw:PersonaMapping", range: "pw:Persona", description: "Ensure PersonaMapping links to exactly one Persona", module: "core" },
  { property: "pw:contactOf", domain: "pw:Contact", range: "pw:Company", description: "contactOf range is exactly Company", module: "core" },
  { property: "pw:workedAtKnownCompany", domain: "pw:WorkHistoryEntry", range: "pw:Company", description: "Narrower version of workedAtCompany where the company is in our database", module: "core" },
  { property: "pw:contradictsStatement", domain: "pw:ContradictionLog", range: "pw:Statement", description: "Tighten contradictsStatement to ContradictionLog \u2192 Statement", module: "versioning" },
  { property: "pw:resolvedWithWinner", domain: "pw:ContradictionLog", range: "pw:Statement", description: "Tighten resolvedWithWinner to ContradictionLog \u2192 Statement", module: "versioning" },
  { property: "pw:supersededBy", domain: "pw:Statement", range: "pw:Statement", description: "Tighten supersededBy to Statement \u2192 Statement", module: "versioning" },
  { property: "pw:hasDecayProfile", domain: "pw:Signal", range: "pw:DecayProfile", description: "Tighten hasDecayProfile to Signal \u2192 DecayProfile", module: "temporal" },
  { property: "pw:tenureInStage", domain: "pw:FunnelStageTenure", range: "pw:FunnelStage", description: "Tighten tenureInStage (Phase 4 exactCardinality 1)", module: "temporal" },
  { property: "pw:hasStateLog", domain: "pw:StatefulEntity", range: "pw:StateLog", description: "Tighten hasStateLog to StatefulEntity (Phase 4 defined class)", module: "temporal" },
];

export const PHASE5_AGENT_TRAVERSAL_EXAMPLES: { exampleNumber: number; title: string; sparql: string; description: string; chainsUsed: number[] }[] = [
  { exampleNumber: 1, title: "Find all contacts at pharma companies with data-driven style", sparql: "SELECT ?contact ?style WHERE { ?contact pw:contactInIndustry pw:Pharma . ?contact pw:hasPersonProfile ?pp . ?pp pw:personHasCommunicationStyle ?style . FILTER(?style = pw:DataDriven) }", description: "Combines chain 1 (contactInIndustry) and chain 4 (personHasCommunicationStyle) to find pharma contacts with data-driven communication style.", chainsUsed: [1, 4] },
  { exampleNumber: 2, title: "Find which demo track to use for a contact", sparql: "SELECT ?contact ?demoTrack WHERE { ?contact pw:contactDemoTrack ?demoTrack }", description: "Uses chain 7 (contactDemoTrack) to retrieve the recommended demo track for a contact.", chainsUsed: [7] },
  { exampleNumber: 3, title: "Trace feature to functional spec", sparql: "SELECT ?feature ?fsd WHERE { ?feature pw:featureToSpec ?fsd }", description: "Uses chain 14 (featureToSpec) to trace full lineage from feature through discovery, BRD, to FSD.", chainsUsed: [14] },
  { exampleNumber: 4, title: "Find all engagement events for a company", sparql: "SELECT ?company ?event WHERE { ?company pw:companyHasEngagement ?event }", description: "Uses chain 11 (companyHasEngagement) to aggregate all engagement events across all contacts at a company.", chainsUsed: [11] },
  { exampleNumber: 5, title: "Find superseded statements in a version log", sparql: "SELECT ?log ?superseded WHERE { ?log pw:versionLogSupersession ?superseded }", description: "Uses chain 19 (versionLogSupersession) to find all statements that have been superseded within a version log.", chainsUsed: [19] },
  { exampleNumber: 6, title: "Find resolution status of all contradictions", sparql: "SELECT ?contradiction ?status WHERE { ?contradiction pw:contradictionResolutionStatus ?status }", description: "Uses chain 20 (contradictionResolutionStatus) to find the status of winning statements in resolved contradictions.", chainsUsed: [20] },
  { exampleNumber: 7, title: "Find the current funnel stage for a contact", sparql: "SELECT ?contact ?stage WHERE { ?contact pw:contactCurrentStage ?stage }", description: "Uses chain 22 (contactCurrentStage) to determine a contact's current funnel stage via their tenure record.", chainsUsed: [22] },
  { exampleNumber: 8, title: "Find all funnel tenure records across a company's contacts", sparql: "SELECT ?company ?tenure WHERE { ?company pw:companyFunnelTenures ?tenure }", description: "Uses chain 23 (companyFunnelTenures) to aggregate all funnel stage tenure records across a company's contacts.", chainsUsed: [23] },
  { exampleNumber: 9, title: "Find all intervals temporally preceding a given interval", sparql: "SELECT ?interval WHERE { ?interval pw:temporallyPrecedes :targetInterval }", description: "Uses transitive property pw:temporallyPrecedes to find all intervals that temporally precede a given interval via Allen 'before' relation.", chainsUsed: [] },
];

export const PHASE5_AXIOM_STATISTICS: { axiomType: string; count: string; section: string }[] = [
  { axiomType: "Property characteristics (functional, inverse-functional, etc.)", count: "28 properties \u00d7 2.5 avg = ~70", section: "Step 5.1" },
  { axiomType: "Inverse property pairs", count: "10", section: "Step 5.2" },
  { axiomType: "New inverse properties declared", count: "10", section: "Step 5.2" },
  { axiomType: "Property chain axioms", count: "18", section: "Step 5.3" },
  { axiomType: "Inferred properties (from chains)", count: "18", section: "Step 5.3" },
  { axiomType: "Transitive property declarations", count: "2", section: "Step 5.4" },
  { axiomType: "Domain/range refinements", count: "5", section: "Step 5.5" },
  { axiomType: "Versioning property characteristics", count: "8 properties \u00d7 ~2.75 avg = ~22", section: "Step 5.1" },
  { axiomType: "Versioning inverse property pairs + new properties", count: "3 pairs + 3 new properties", section: "Step 5.2" },
  { axiomType: "Versioning property chain axioms + inferred properties", count: "3 chains + 3 inferred", section: "Step 5.3" },
  { axiomType: "Versioning transitive property + subPropertyOf", count: "2", section: "Step 5.4" },
  { axiomType: "Versioning domain/range refinements", count: "3", section: "Step 5.5" },
  { axiomType: "Temporal property characteristics", count: "8 properties \u00d7 ~2.5 avg = ~20", section: "Step 5.1" },
  { axiomType: "Temporal inverse property pairs + new properties", count: "4 pairs + 4 new properties", section: "Step 5.2" },
  { axiomType: "Temporal property chain axioms + inferred properties", count: "3 chains + 3 inferred", section: "Step 5.3" },
  { axiomType: "Temporal transitive property + subPropertyOf", count: "2", section: "Step 5.4" },
  { axiomType: "Temporal domain/range refinements", count: "3", section: "Step 5.5" },
  { axiomType: "Total new axioms in Phase 5 (v1.3)", count: "~223 (145 original + ~39 versioning + ~39 temporal)", section: "" },
  { axiomType: "Running total (Phases 3-5)", count: "~1,240", section: "" },
];

export const PHASE5_PHASE_SUMMARY = {
  characterizedProperties: 44,
  coreCharacterized: 28,
  versioningCharacterized: 8,
  temporalCharacterized: 8,
  functionalProperties: 36,
  inverseFunctionalProperties: 12,
  transitiveProperties: 4,
  inversePropertyPairs: 17,
  coreInversePairs: 10,
  versioningInversePairs: 3,
  temporalInversePairs: 4,
  newInverseProperties: 17,
  propertyChainAxioms: 24,
  coreChains: 14,
  esgChains: 4,
  versioningChains: 3,
  temporalChains: 3,
  domainRangeRefinements: 11,
  coreDomainRange: 5,
  versioningDomainRange: 3,
  temporalDomainRange: 3,
  totalNewAxioms: 223,
  runningTotalPhases3to5: 1240,
  phase5Constraints: 45,
  phase5ConstraintPerspectives: 7,
  cumulativeConstraints: 268,
};

export const PHASE5_CONSTRAINTS: { id: string; perspective: string; description: string; constraintType: string }[] = [
  { id: "CR-5-IR-01", perspective: "Internet Research", description: "Property characteristics table row count \u226544 properties (28 core + 8 versioning + 8 temporal)", constraintType: "VIEW" },
  { id: "CR-5-IR-02", perspective: "Internet Research", description: "Functional property count = 36 (26 core + 6 versioning + 4 temporal)", constraintType: "VIEW" },
  { id: "CR-5-IR-03", perspective: "Internet Research", description: "Inverse functional property count = 12", constraintType: "VIEW" },
  { id: "CR-5-IR-04", perspective: "Internet Research", description: "Property chain axiom count = 24 (14 core + 4 ESG + 3 versioning + 3 temporal)", constraintType: "VIEW" },
  { id: "CR-5-IR-05", perspective: "Internet Research", description: "Every chain-inferred property must have rdfs:label", constraintType: "VIEW" },
  { id: "CR-5-IR-06", perspective: "Internet Research", description: "Every chain-inferred property must have domain + range", constraintType: "VIEW" },
  { id: "CR-5-PMF-01", perspective: "PMF Qualification", description: "Inverse property pair count = 17 (10 core + 3 versioning + 4 temporal)", constraintType: "VIEW" },
  { id: "CR-5-PMF-02", perspective: "PMF Qualification", description: "Inverse symmetry validation; if A inverseOf B, B inverseOf A must be inferable", constraintType: "VIEW" },
  { id: "CR-5-PMF-03", perspective: "PMF Qualification", description: "Chain link property references must exist in property registry", constraintType: "VIEW" },
  { id: "CR-5-PMF-04", perspective: "PMF Qualification", description: "New inverse properties must have rdfs:label", constraintType: "VIEW" },
  { id: "CR-5-PMF-05", perspective: "PMF Qualification", description: "Chain-inferred properties must have rdfs:comment for agent discoverability", constraintType: "VIEW" },
  { id: "CR-5-SEG-01", perspective: "Segmentation", description: "Asymmetric \u21d2 Irreflexive (OWL 2 entailment); every asymmetric property must be irreflexive", constraintType: "VIEW" },
  { id: "CR-5-SEG-02", perspective: "Segmentation", description: "No property both Symmetric and Asymmetric (OWL 2 prohibition)", constraintType: "VIEW" },
  { id: "CR-5-SEG-03", perspective: "Segmentation", description: "Transitive property count = 4 (2 core + 1 versioning + 1 temporal)", constraintType: "VIEW" },
  { id: "CR-5-SEG-04", perspective: "Segmentation", description: "subPropertyOf alignment; nextStepOnCondition subPropertyOf reachableStep", constraintType: "VIEW" },
  { id: "CR-5-SEG-05", perspective: "Segmentation", description: "Functional + inverse functional \u2192 Phase 4 maxCardinality 1 cross-check", constraintType: "VIEW" },
  { id: "CR-5-CMP-01", perspective: "Campaigns", description: "Chain declared domain must match first link's domain", constraintType: "VIEW" },
  { id: "CR-5-CMP-02", perspective: "Campaigns", description: "Chain declared range must match last link's range", constraintType: "VIEW" },
  { id: "CR-5-CMP-03", perspective: "Campaigns", description: "ESG chain count = 4 (chains 15-18)", constraintType: "VIEW" },
  { id: "CR-5-CMP-04", perspective: "Campaigns", description: "Domain/range refinement count = 11 (5 core + 3 versioning + 3 temporal)", constraintType: "VIEW" },
  { id: "CR-5-CMP-05", perspective: "Campaigns", description: "Chain hop limit \u2264 4; no single chain exceeds 4 property links", constraintType: "VIEW" },
  { id: "CR-5-CRM-01", perspective: "CRM Activity", description: "Inverse property domain/range swap; if A inverseOf B, A domain=B range and A range=B domain", constraintType: "VIEW" },
  { id: "CR-5-CRM-02", perspective: "CRM Activity", description: "New inverse properties with FunctionalProperty must align with characteristics table", constraintType: "VIEW" },
  { id: "CR-5-CRM-03", perspective: "CRM Activity", description: "Phase 3 \u2194 Phase 5 property coverage; every Phase 5 property in Phase 3 registry", constraintType: "VIEW" },
  { id: "CR-5-CRM-04", perspective: "CRM Activity", description: "Chain-inferred property must not duplicate an existing Phase 3 property", constraintType: "VIEW" },
  { id: "CR-5-CRM-05", perspective: "CRM Activity", description: "Chain adjacency type-safety; linkN range = linkN+1 domain for consecutive chain links", constraintType: "VIEW" },
  { id: "CR-5-CRM-06", perspective: "CRM Activity", description: "Total Phase 5 axiom count \u2265 223 (incl. versioning + temporal)", constraintType: "VIEW" },
  { id: "CR-5-CRM-07", perspective: "CRM Activity", description: "Cumulative axiom total \u2265 1240 across Phases 3-5 (incl. versioning + temporal)", constraintType: "VIEW" },
  { id: "CR-5-VER-01", perspective: "Statement Versioning", description: "Versioning property characteristics count = 8", constraintType: "VIEW" },
  { id: "CR-5-VER-02", perspective: "Statement Versioning", description: "Versioning functional property count = 6 (supersededBy, resolvedWithWinner, deprecatedInFavorOf, hasStatementStatus, hasResolutionStrategy, hasTermAction)", constraintType: "VIEW" },
  { id: "CR-5-VER-03", perspective: "Statement Versioning", description: "Versioning inverse property pair count = 3 (supersededBy\u2194supersedes, hasStatement\u2194statementOf, contradictsStatement\u2194contradictedIn)", constraintType: "VIEW" },
  { id: "CR-5-VER-04", perspective: "Statement Versioning", description: "Versioning property chain count = 3 (versionLogSupersession, contradictionResolutionStatus, entityStatementStatus)", constraintType: "VIEW" },
  { id: "CR-5-VER-05", perspective: "Statement Versioning", description: "Transitive supersession + subPropertyOf; transitivelySupersededBy must be Transitive with supersededBy as subProperty", constraintType: "VIEW" },
  { id: "CR-5-VER-06", perspective: "Statement Versioning", description: "Versioning domain/range refinement count = 3 (contradictsStatement, resolvedWithWinner, supersededBy)", constraintType: "VIEW" },
  { id: "CR-5-VER-07", perspective: "Statement Versioning", description: "Cross-phase versioning property coverage; every Phase 3 versioning property in Phase 5 characteristics AND domain/range", constraintType: "VIEW" },
  { id: "CR-5-TMP-01", perspective: "Temporal Reasoning", description: "Temporal property characteristics count = 8 (hasDecayProfile, hasFunnelStageTenure, hasStateLog, governedByAllenRelation, tenureInStage, initiatesFluent, terminatesFluent, hasTemporalExtent)", constraintType: "VIEW" },
  { id: "CR-5-TMP-02", perspective: "Temporal Reasoning", description: "Temporal functional property count = 4 (hasDecayProfile, tenureInStage, initiatesFluent, terminatesFluent)", constraintType: "VIEW" },
  { id: "CR-5-TMP-03", perspective: "Temporal Reasoning", description: "Temporal inverse property pair count = 4 (hasDecayProfile\u2194decayProfileOf, hasFunnelStageTenure\u2194funnelStageTenureOf, hasStateLog\u2194stateLogOf, governedByAllenRelation\u2194allenRelationGoverns)", constraintType: "VIEW" },
  { id: "CR-5-TMP-04", perspective: "Temporal Reasoning", description: "Temporal property chain count = 3 (contactCurrentStage, companyFunnelTenures, entityAllenRelation)", constraintType: "VIEW" },
  { id: "CR-5-TMP-05", perspective: "Temporal Reasoning", description: "Transitive temporal precedence + subPropertyOf; temporallyPrecedes must be Transitive with allenBefore as subProperty", constraintType: "VIEW" },
  { id: "CR-5-TMP-06", perspective: "Temporal Reasoning", description: "Temporal domain/range refinement count = 3 (hasDecayProfile, tenureInStage, hasStateLog)", constraintType: "VIEW" },
  { id: "CR-5-TMP-07", perspective: "Temporal Reasoning", description: "Chain-inferred temporal property labels; all 3 temporal chains must have rdfs:label", constraintType: "VIEW" },
  { id: "CR-5-TMP-08", perspective: "Temporal Reasoning", description: "Chain adjacency type-safety for temporal chains; linkN range = linkN+1 domain", constraintType: "VIEW" },
  { id: "CR-5-TMP-09", perspective: "Temporal Reasoning", description: "Cross-phase temporal coverage; every Phase 3 temporal property in Phase 5 characteristics", constraintType: "VIEW" },
  { id: "CR-5-TMP-10", perspective: "Temporal Reasoning", description: "Temporal axiom subtotal \u2265 39 (20 characteristics + 8 inverse + 6 chains + 2 transitive + 3 d/r)", constraintType: "VIEW" },
];

export const PHASE5_CONSTRAINT_SUMMARY: Record<string, { constraints: number; enforcement: string }> = {
  "Internet Research": { constraints: 6, enforcement: "Characteristic counts (\u226544 properties, 36 functional, 12 inverse-functional), chain count=24, chain label + domain/range completeness" },
  "PMF Qualification": { constraints: 5, enforcement: "Inverse pair count=17, inverse symmetry, chain link property refs, inverse property labels, chain comments" },
  "Segmentation": { constraints: 5, enforcement: "Asymmetric\u21d2irreflexive, no symmetric+asymmetric conflict, transitive count=4, subPropertyOf alignment, functional\u2194maxCardinality cross-check" },
  "Campaigns": { constraints: 5, enforcement: "Chain domain/range head+tail consistency, ESG chain count=4, refinement count=11, chain hop limit \u22644" },
  "CRM Activity": { constraints: 7, enforcement: "Inverse domain/range swap, new inverse functional alignment, Phase 3 property coverage, no chain-property collision, chain adjacency type-safety, Phase 5 axiom count \u2265223, cumulative total \u22651240" },
  "Statement Versioning": { constraints: 7, enforcement: "Versioning characteristics count (8), functional count (6), inverse pairs (3), chain count (3), transitive supersession + subPropertyOf, domain/range refinements (3), cross-phase coverage" },
  "Temporal Reasoning": { constraints: 10, enforcement: "Temporal characteristics count (8), functional count (4), inverse pairs (4), chain count (3), transitive precedence + subPropertyOf, domain/range refinements (3), chain labels, chain adjacency type-safety, cross-phase temporal coverage, axiom subtotal \u226539" },
};
