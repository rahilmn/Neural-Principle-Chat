# Marketing Playbook (Onesource, Snowkap, Procure)

---

<aside>
⚡

**TL;DR:** Define the product and ICP per brand (including pricing), codify segmentation in a PMF matrix (master + multi-variant), size the reachable market (TAM/SAM/OSAM), maintain MECE-segmented company/contact databases with SQL-based inclusion/exclusion constraints, create messaging + AI agent guidelines (customization at the cohort level, personalization at the persona level), run thematic campaigns, track analytics, and continuously refine through a closed feedback loop. The ontological layer is the intelligence backbone and core differentiator. All inputs live in Notion, driving both the marketing AI and the product development AI simultaneously.

</aside>

---

## How to read this document

<aside>
📖

**The diagram below the purpose is the deliverable. The detail page at the bottom is the annexure.**

Most stakeholders will not read beyond the diagram. That is by design. The diagram must be refined until every stakeholder can read it, understand it, and act on it with precision. The detailed sections provide depth for those who need it — and for the AI agents that will execute against it.

**Every section serves two audiences simultaneously** (the dual-audience test):

- **Human reader →** understands what the playbook requires and what their role is.
- **AI agent reader →** can understand the process, upgrade it, transform it, and tailor it to the specific context.

**The document is organized in four parts:**

1. **Foundational Inputs** — Product, Market, PMF, and market sizing that define *what* and *who*
2. **Execution Engine** — Databases, segmentation, content, campaigns, analytics, and refinement that define *how*
3. **Intelligence Backbone** — The ontological layer that is our core differentiator
4. **Governance & Operating System** — RACI with AI workload, Notion as repository, and the project plan
</aside>

---

## Purpose of this document

<aside>
🎯

**Audience:** Business owners at Onesource, Snowkap, and Procure. POD leaders who own Product/Market/PMF truth. GTM teams (Marketing + Sales) who execute funnels. New joiners who need to ramp quickly.

**This playbook serves two critical purposes:**

**Purpose 1 — Human alignment.** When laid out in sufficient detail, this document becomes the basis for aligning, educating, and upgrading our key stakeholders on our marketing process. It is the basis for training new people. It is the basis for creating the processes that convert understanding into execution.

**Purpose 2 — AI agent input.** This document is the foundational layer for our AI agents. When you create your models, what you are saying is: *"This is our process. Convert this process into an executional workflow which is AI-enabled."* Every section below must be precise enough that an agent can read it, understand it, and execute it.

**The dual-audience test:** When a *human* reads a section, they should understand what the playbook requires and what their role is. When an *AI agent* reads it, it should be able to understand the document, upgrade it, transform it, and tailor it to the specific context.

**Principle:** Marketing scales when we ruthlessly remove bottlenecks and improve targeting and messaging through feedback loops.

**Vision:** To make Powerweave a marketing powerhouse in the next financial year. More than 250k companies should know about Powerweave by end of year.

</aside>

---

<aside>
⚠️

**This diagram is the primary communication vehicle.** Most teams will not have the bandwidth to absorb the full detail below. This summary must be refined until every stakeholder can read it, understand it, and act on it with precision. The detail sections below are the annexure — the diagram is what people walk away with.

</aside>

```mermaid
graph TD
    Questions["8 QUESTIONS FOR PRODUCT and MARKET<br>1. What core problem are we solving?<br>2. Who, precisely, are we solving it for?<br>3. Why must this problem be solved now?<br>4. What is the product in one clear definition?<br>5. How does it solve the problem end to end?<br>6. Why are we uniquely positioned to win?<br>7. Why can competitors not solve this better?<br>8. What outcomes does this create for the customer?"]

    Product["PRODUCT<br>Why: Discover purpose and need of the product<br>What: Need assessment, backlog prioritization, pricing models<br>How: Pain point ID, user journeys, competitor pricing<br>Outcome: Product backlog + pricing options<br>Owner: Head of Product for POD<br>R: Product and Tech Lead | A: Head of Business<br>C: Sales and Marketing | I: CEO<br>AI: Agent applies 8 questions per product, validates vs external signals<br>Revised: 2 weeks"]

    Market["MARKET<br>Why: Find buyers, understand who they are<br>What: Pain points, aspirations, perceptions, expectations, fears, pricing<br>How: Existing and emergent solutions, needs, narratives, competitor pricing<br>Outcome: Market and competitor research + pricing landscape<br>Owner: Head of Marketing/Sales<br>R: Marketing-Sales SPOC | A: Head of Business<br>C: Corp Marketing | I: CEO<br>AI: Agent enriches ICP signals, maps personas, discovers pricing models<br>Revised: 2 weeks"]

    PMF["PMF<br>Why: Right product x right market x right price<br>What: Master matrix + industry/persona variants<br>How: Match market pain to product pain by severity, impact, perception<br>Outcome: Prioritized who, how much, what to sell<br>Owner: Head of Business<br>R: Corp Marketing Team | A: CEO<br>C: Product, Sales, Marketing | I: Finance, HR<br>AI: Agent generates and tailors variants per industry and persona<br>Revised: Monthly<br>Double-click: TAM/SAM/OSAM"]

    Database["DATABASE<br>Why: Prospect list from PMF, stay updated on changes<br>What: Firmographics, demographics, psychographics, signals<br>How: Online DBs, LinkedIn, web, registries, ontological parsing<br>Outcome: MECE-segmented dashboards and datasets<br>Owner: DB Owner + AI Agent<br>R: Marketing Automation Designate | A: Head of Business<br>C: Marketing, Sales | I: Finance, Product<br>AI: ETL ingestion, enrichment, dedup, MECE enforcement<br>Revised: Daily"]

    Segmentation["SEGMENTATION<br>Why: Cluster similar buying intent for scale outreach<br>What: MECE groups by proximity and similarity<br>How: n-variate signal analysis, SQL inclusion/exclusion constraints<br>Outcome: Identifiable prospect groups and traits<br>Owner: Corporate Marketing<br>R: AI + Marketing Automation Designate | A: Corp Marketing<br>C: Head of Business | I: Marketing, Sales, Product<br>AI: Sub-cluster creation, constraint enforcement, drift detection<br>Revised: Monthly"]

    Content["CONTENT<br>Why: Make the market believe what we know<br>What: Customization at cohort level, personalization at persona level<br>How: Narratives, education, proofs, social signals, conversations<br>Outcome: Qtr calendar and collaterals<br>Owner: Corp Marketing<br>R: Content Manager | A: Marketing Manager<br>C: Business Head, CEO, Product | I: Sales<br>AI: Agent generates content variants per segment and persona<br>Revised: Quarterly"]

    Campaign["CAMPAIGN<br>Why: Reach segments on time, nudge through funnel<br>What: Marketing and ABM funnels<br>How: Account and personal personalization via engagement metrics<br>Outcome: Clear themes and qualification criteria<br>Owner: Marketing Manager of POD<br>R: Campaign Creator, Marketing | A: Head of Business<br>C: CEO | I: Sales, Product<br>AI: Agent orchestrates sends, enforces MECE exclusions<br>Revised: Monthly"]

    Analytics["ANALYTICS<br>Why: Stop scaling messages the market has rejected<br>What: Dashboards, qualification rules, iterations<br>How: Regressing engagement vs content and audience<br>Outcome: Informed iterations and decision making<br>Owner: Marketing Manager<br>R: AI Automation, Marketing | A: Marketing and Content Managers<br>C: Product, Sales, Business Head, Corp Marketing | I: CEO, Finance<br>AI: Regression analysis, anomaly detection, recommendation engine<br>Revised: Daily"]

    Refinement["REFINEMENT<br>Why: Continuous improvement, competitors are not resting<br>What: ReReACT loop<br>How: Performance signals feed back into every upstream stage<br>Owner: Corp Marketing<br>R: Marketing Automation and Marketing | A: Business Head<br>C: Product, Sales | I: CEO, Finance<br>AI: Feedback loop automation, signal propagation<br>Revised: Monthly"]

    Questions --> Product
    Questions --> Market
    Product --> PMF
    Market --> PMF
    PMF --> Database
    Database --> Segmentation
    Segmentation --> Content
    Content --> Campaign
    Campaign --> Analytics
    Analytics --> Refinement
    Refinement -.-> |Feedback Loop| Product
    Refinement -.-> |Feedback Loop| Market
```

## Operating philosophy

- **Repeatability:** A consistent outreach and qualification model across Onesource, Snowkap, and Procure.
- **Precision:** Better segmentation means fewer wasted touches and fewer false positives/negatives.
- **Compounding learning:** Every engagement improves the next iteration of GTM and eventually informs product positioning.
- **Scale:** Build toward broad awareness (hundreds of thousands of companies), recognizing that meaningful revenue comes from multi-touch journeys over time.
- **Hyper-pragmatism:** The summary diagram above is what teams will actually use. Most stakeholders will not read the detail. Refine the diagram until it communicates with precision. Detail lives in the sections below — but the diagram is what people walk away understanding.
- **AI-first execution:** Every stage of this playbook has a human component and an AI component. The RACI matrix must show both. Over time, the human time investment declines (e.g., 10 hours in March → 5 in April → 2 in BAU). The system must make this visible.

---

<aside>
🧩

**The 8 questions for Product & Market**

These questions are the starting point for both Product and Market definition. The AI agent takes these 8 questions, applies them to a specific product (e.g., Snowkap), references uploaded product documents, backlogs, website data, and other data points, and generates structured answers. It then validates and challenges what we assume against **external signals** — voice of customer, regulatory pressures, competitive tailwinds/headwinds — to determine whether the product is a high-priority opportunity.

1) **What core problem are we solving?**

We need to scale credible, personalized outbound without losing accuracy as product and market definitions keep changing.

Today, teams waste effort on inconsistent messaging, stale lists, and unexplainable targeting.

2) **Who, precisely, are we solving it for?**

Primary users are POD leaders (who own Product/Market/PMF truth) and GTM teams (Marketing + Sales) who execute the funnels.

Secondarily, it benefits prospects in late funnel via faster, clearer deal coordination.

3) **Why must this problem be solved now?**

Because outbound volume is increasing and stale data + generic messaging will compound deliverability risk and wasted touches.

The earlier we lock the Product/Market/PMF backbone, the faster learnings compound and conversion improves.

4) **What is the product — in one clear definition?**

An AI-enabled B2B GTM system that turns product + market knowledge into targeted outreach and measurable pipeline.

It combines a living source of truth, an intelligence layer, and automated execution workflows.

5) **How does it solve the problem end to end?**

It codifies Product, Market, and PMF matrix inputs, ingests them into vectors, enriches accounts, and generates first-touch + campaigns.

It then routes leads through qualification, calling, discovery, demo, and deal stages with tracking and analytics.

6) **Why are we uniquely positioned to win?**

We unify truth → intelligence → execution across brands, with explainable targeting and load-as-developed updates.

Most teams can buy tools, but cannot operationalize the Product/Market/PMF knowledge layer that makes automation reliable.

7) **Why can competitors not solve this better?**

CRMs optimize record-keeping and late-stage tracking, not dynamic product/market truth, deliverability, and explainable segmentation.

Without our PMF-driven intelligence layer, competitors scale activity but struggle to scale relevance.

8) **What outcomes does this create for the customer?**

More relevant outreach, fewer wasted touches, and a measurable path from awareness to qualified meetings and revenue.

Faster response cycles, clearer decision-unit alignment, and improved trust through proof-point-driven communication.

</aside>

---

## Part I — Foundational Inputs

*What feeds the machine: product definition, market understanding, product-market fit, and market sizing. Each section follows: Goal → What humans see → What the AI agent does → Key objectives → Outputs — serving both audiences with precision.*

---

### 1) Product (what we sell)

**Goal:** Establish a clear, shared definition of each business's product offering — including pricing — that both humans and AI agents can use.

- What humans see
    - The product scope for their brand, what it does, who it helps, and what proof points make outreach credible.
    - Potential pricing models linked to features, capabilities, adoption pathways, and outcomes.
- What the AI agent does
    - Takes the **8 strategic questions** and applies them to a specific product (e.g., Snowkap).
    - References uploaded product documents, backlogs, website data, and other data points to generate structured answers.
    - Validates and challenges internal assumptions against **external signals**: voice of customer, regulatory pressures, competitive tailwinds/headwinds.
    - Determines whether the product is a high-priority opportunity based on signal strength.
- Key objectives
    - Define the *product scope* for each brand (Onesource, Snowkap, Procure) — product lines, modules, bundles.
    - Capture *features and modules* in plain language and link them to:
        - the pain points they solve,
        - the business outcomes they enable,
        - the value the customer will recognize quickly.
    - Map *user stories and journeys* that reflect how customers discover, evaluate, adopt, and expand usage.
    - Identify *proof points* that make outreach credible (benchmarking, insights, advisory angles) and that can be reused across funnels.
    - Define **potential pricing models** linked to product features, product capabilities, adoption pathways, and outcomes. Pricing is both a product facet and a market facet — the product side must articulate *what pricing models are possible* given the offering. The world of AI has already reached outcome-based and adoption-linked pricing — we must be there too.
- Outputs
    - A product narrative and module map per brand.
    - A feature-to-value inventory that can be used for targeting and messaging.
    - Pricing model options per product, linked to feature capabilities and adoption outcomes.
    - Uploaded product documents, backlogs, and data points in Notion for agent consumption.

---

### 2) Market (who we sell to)

**Goal:** Define who we are targeting, why they should care, who inside those companies we must influence, and how the market prices similar solutions.

- What humans see
    - Who the ideal customer is, what personas matter inside those companies, and what the competitive pricing landscape looks like.
- What the AI agent does
    - Enriches ICP definitions with firmographic and operational signals.
    - Maps personas and their intent triggers.
    - Discovers competitor and market pricing structures to complete the pricing picture.
- Key objectives
    - Define the *Ideal Customer Profile (ICP)* for each brand's B2B offering — firmographics and operational signals that indicate fit.
    - Describe the *value proposition* for each ICP segment in outcome language.
    - Define *personas* inside ICP companies:
        - economic buyer,
        - champion,
        - end user,
        - procurement / risk / IT stakeholders (as applicable).
    - Specify persona intent triggers and objections to anticipate in conversations.
    - Discover **competitor and market pricing models** — what are the typical pricing structures, and how do competitors price similar solutions? This is the market-side complement to the product pricing definition above.
- Outputs
    - ICP definitions and segment hypotheses per brand.
    - Persona definitions and decision-unit map.
    - Competitor pricing landscape per brand.

---

### 3) Product–Market Fit (PMF) matrix (segmentation DNA)

**Goal:** Create the single source of truth that determines what the automation should target and why. The PMF is a very critical piece — both its output format and its input structure must be precise.

- What humans see
    - The PMF documentation tells them what product-market fit looks like, what variants exist, and how targeting decisions are made.
    - When they see this section, they should see *exactly* what PMF documentation is required.
- What the AI agent does
    - Reads the PMF master, understands the structure, and generates **industry/persona-specific variants** tailored to each context.
    - A Snowkap PMF for a finance company is fundamentally different from a Snowkap PMF for an automotive supplier. The agent must understand this and tailor accordingly.
    - Within each industry variant, the agent must further tailor to **persona-level nuances** — a CFO within a supplier company and a CIO within the same company have fundamentally different product-market fit drivers.
- Key objectives
    - Build a matrix that drills down from:
        - brand → product → module/feature → value claim
        - mapped to ICP segments → sub-segments → personas.
    - Maintain a **PMF master format** and generate **multi-variant outputs:**
        - **Variants are at the industry/segment level** (e.g., "automotive supplier," "finance company").
        - **Within each variant, persona-level nuances must be captured.** The CFO and the CIO within the same supplier company get very different PMF articulations. The variant document must provide this linkage explicitly.
        - Each variant validates assumptions against external signals including voice of customer and regulatory pressures.
    - Prioritize matrix cells using measurable signals derived from enrichment and engagement (to reduce false positives/negatives).
    - Ensure the matrix is specific enough that outreach is relevant, and flexible enough to adapt as learnings compound.
- Outputs
    - A prioritized PMF master per brand.
    - Industry-specific PMF variants with persona-level tailoring.
    - Targeting rules that are explainable (so we can debug and iterate).

---

### 4) TAM, SAM, OSAM (realistic sales target)

**Goal:** Establish a grounded view of market potential and the reachable opportunity that the system can operationalize.

- Key objectives
    - Estimate **TAM** as the total addressable company universe aligned to the broad ICP.
    - Define **SAM** as the portion of TAM realistically serviceable by the current offering and go-to-market constraints.
    - Define **OSAM** as the portion of SAM that is operationally reachable through the system's channels and current segmentation precision.
    - Translate OSAM into a realistic near-term sales target and learning goals.
- Outputs
    - TAM/SAM/OSAM ranges with assumptions.
    - A target model that sets expectations for volume, conversion, and learning velocity.

---

## Part II — The Execution Engine

*The operational machinery that converts foundational inputs into targeted outreach, measurement, and continuous improvement.*

---

### 5) Databases (companies and contacts)

**Goal:** Maintain structured databases of companies and contacts that allow systematic targeting and measurement, with MECE discipline enforced at every level.

- What humans see
    - Clean, structured company and contact databases per brand. Clear validation cadence. Confidence that records are fresh and usable.
- What the AI agent does
    - ETL ingestion, enrichment, deduplication.
    - Enforces MECE segmentation constraints so no prospect falls into overlapping campaign targets.
    - Runs SQL-based queries for both **inclusion and exclusion**: *Company X, Persona Y → send Campaign C* and *within Campaign A, exclude Personas X, Y, Z.*
    - There is an entire automation layer at the database level (ETL ingestion, ontological parsing, enrichment) detailed in the annexure.
- Key objectives
    - Maintain structured databases of companies and contacts per brand.
    - Keep records clean, deduplicated, and consistently enriched.
    - **MECE segmentation discipline:** Database design must enforce **mutually exclusive, collectively exhaustive (MECE)** segmentation sets. Buying intent may be the same across groups, but the base must be n-variate analysis producing MECE sets. Sub-clusters are created by size, job group, and other dimensions while maintaining mutual exclusivity.
        - This prevents the situation where we have to choose whether to send Campaign A or Campaign B to one person because they overlap.
        - SQL-based constraints must support both **inclusion** (Company X, Persona Y → send Campaign C) and **exclusion** (within Campaign A, exclude X, Y, Z).
    - **Database sanity + freshness:** define and run a validation cadence:
        - **Weekly:** dedupe + hard-bounce cleanup + missing critical fields check (email, company domain, designation) + suppression list sync.
        - **Monthly:** enrichment refresh (firmographics, role/title changes) + segment drift review (ICP + persona coverage).
        - **Quarterly:** relevance pruning (inactive/outdated accounts), schema review, and PMF alignment check (do we still have the right segments + signals?).
    - Ensure the database schema supports targeting, personalization, and measurement.
- Outputs
    - Company and contact universes per brand.
    - A scalable operating layer for targeting and reporting.
    - A repeatable data quality routine that prevents stale targeting and improves conversion over time.
    - SQL-queryable constraint logic for campaign orchestration.

---

### 6) Segmentation (ICP + personas)

**Goal:** Ensure every company and contact can be consistently categorized into ICP segments and persona types, with MECE enforcement, and improve accuracy over time.

- Key objectives
    - Categorize every company/contact into ICP segments and persona types (as defined by the PMF matrix).
    - Create sub-clusters by size, job group, and other n-variate dimensions — always maintaining mutual exclusivity.
    - Improve segmentation quality over time using signals from enrichment and performance patterns learned by the intelligence layer (vector-based analysis).
- Outputs
    - Segmented company and contact universes per brand.
    - A living segmentation system that improves with data.
    - Constraint-ready segment definitions that campaigns can target without overlap.

---

### 7) Content, messaging, and AI agent guidelines

**Goal:** Enable consistent, high-quality communication at scale. Content must serve two levels — and this distinction is non-negotiable.

- The critical distinction
    - **Customization** operates at the *cohort/segment level* — adapting themes, angles, and value narratives for groups of similar buyers. This is about what a segment cares about.
    - **Personalization** operates at the *persona and individual level* — tailoring specific language, proof points, and engagement triggers to a named person or role. This is about what *this person* in *this role* at *this company* cares about.
- What humans see
    - Messaging pillars per brand. Content primitives they can use and adapt. Clear guidelines on tone, style, and brand voice per persona.
- What the AI agent does
    - Generates content variants per segment (customization) and per persona (personalization).
    - Writes first-touch outreach, responds to engagement, and stays aligned with the brand voice and the PMF matrix.
    - Adapts messaging based on engagement signals and analytics feedback.
- Key objectives
    - Define messaging pillars per brand and per top priority segment.
    - Create reusable content primitives:
        - value narratives,
        - proof points,
        - objections and rebuttals,
        - tone and style guidance by persona.
    - Provide templated guidelines that enable AI agents to:
        - write first-touch outreach,
        - respond to engagement,
        - stay aligned with the brand voice and the PMF matrix.
- Outputs
    - Segment-wise messaging playbooks (customization layer).
    - Persona-specific content variants (personalization layer).
    - AI agent writing and response guidelines.

---

### 8) Thematic campaigns

**Goal:** Run targeted campaign themes aligned to segment priorities and credibility-building narratives.

- Key objectives
    - Define campaign themes aligned to:
        - segment priorities,
        - value narratives,
        - "advisory-first" credibility building.
    - Campaigns must respect MECE segmentation constraints — no prospect should receive conflicting or overlapping campaign themes.
- Outputs
    - A repeatable campaign program.
    - Campaign-segment mapping with SQL-enforced inclusion/exclusion.

---

### 9) Analytics

**Goal:** Track the engagement metrics that matter for progression through the funnel. Stop scaling messages the market has rejected.

- Key objectives
    - Track engagement metrics by segment, theme, and funnel stage.
    - Regress engagement against content and audience to identify what is working and what is not.
    - Generate qualification rules and iteration recommendations.
- Outputs
    - Dashboards showing performance by segment, theme, and funnel stage.
    - Qualification rules that evolve with data.
    - Iteration recommendations fed back into the refinement loop.

---

### 10) Refinements (ReReACT loop)

**Goal:** Use performance signals to continuously improve GTM precision. Competitors are not resting.

- Key objectives
    - Use performance signals to refine:
        - targeting rules,
        - messaging and content,
        - persona definitions,
        - product narratives,
        - and even pricing models.
    - Feed learnings back into Product and Market definitions (the feedback loop in the diagram above).
- Outputs
    - A closed feedback loop that continuously improves every upstream stage.
    - Documented iteration history so we can trace what changed and why.

---

## Part III — Intelligence Backbone (Core Differentiator)

*The ontological layer is what separates this system from off-the-shelf CRM tools. This is our fundamental differentiation — everyone on the team must understand it deeply, not peripherally.*

---

### 11) Ontology development

**Goal:** Build the ontological layer that powers explainable targeting, enrichment, and cross-system intelligence.

<aside>
🔥

**The ontology is viscerally the core of our differentiation and success.** Without it, we are just another tool stack. Everyone on the team must understand this — not peripherally, but deeply. This is what makes our system fundamentally different from buying CRM tools off the shelf.

</aside>

- What has been done
    - A deterministic ontology has been developed for the marketing process after comparing the structures of HubSpot, Salesforce, and other CRMs.
    - This ontology is being developed into code.
    - There has been a breakthrough on the ontological layer — the team has had a eureka moment. Not fully there yet, but getting there.
- What must be done — three critical ontologies, mighty fast
    1. **Ontology of the promotional merchandising business** — the domain model for the core industry.
    2. **Ontology of the Promo Stack** — the product/technology ontology mapping Powerweave's offering.
    3. **Ontology of Impact** — financial and non-financial outcome taxonomy, because we want to move our entire company in the direction of impact-driven measurement.
- Key principles
    - **You don't have to invent it, you have to create it.** The team has made an attempt to start. Now they will see the sophistication of the tools available to accelerate this work.
    - The ontology underpins the complete CRM map: classification, database ingestion, retrieval, multi-database communication, and the full AI agent serialization layer.
    - Leverage learnings from comparing HubSpot, Salesforce, and other CRM structures to build something that is structurally differentiated.
- Outputs
    - Three working ontologies (OWL/RDF-based) integrated into the intelligence layer.
    - Ontology-driven enrichment and targeting rules.
    - Ontology converted to working code powering the deterministic layer of the CRM and marketing automation stack.

---

## Part IV — Governance & Operating System

*Accountability, visibility, and centralization. The RACI matrix makes human-vs-AI workload explicit so leaders see declining effort, not a consulting engagement. Notion centralizes all inputs. The project plan creates sanctity.*

---

### 12) RACI matrix + AI workload integration

**Goal:** Make the human-vs-AI division of labor explicit at every stage. Without this, the playbook looks like a long-window consulting engagement — and leaders like VT and Rahul will collapse when they see it.

The net message must be: *In order to execute this, there are two things you have to do. In March, you may need to spend 10 hours. In April, that comes down to 5. BAU is 2 hours. The rest is happening through AI.*

- What humans see
    - A clear RACI matrix showing who is Responsible, Accountable, Supportive, and Informed at each stage — **including what the AI does.**
    - A declining human time investment curve: how many hours per month at each stage, trending down over time as the system matures.
- What the AI agent does
    - A complete map of all AI agents exists covering the entire CRM and marketing automation stack — from raw term inventories and normalized term lists, to classification, database ingestion, retrieval, multi-database communication. This is the complete CRM, serialized for AI agents.
    - The B2B marketing coverage vs. gap analysis feeds this map.
- Key objectives
    - Expand the current RACI matrix to include an **AI workload column** showing what AI agents do, when they act, and what human oversight is required at each stage.
    - Quantify the **time investment trajectory** for humans: monthly hours per stage, declining over time (e.g., 10 hours in March → 5 in April → 2 in BAU).
    - Map AI agents to the complete CRM and marketing automation stack so every workflow has a clear human-AI handoff.
    - Make this visibility available to all stakeholders — this is what converts skepticism into buy-in.
- Outputs
    - An updated RACI matrix with AI responsibilities, triggers, and human time commitments per stage.
    - A declining effort curve that demonstrates ROI of automation over time.
    - A complete AI agent map covering the entire CRM and marketing automation stack.

---

### 13)  central repository + project plan

**Goal:** Ensure all inputs are centralized and the initiative is governed by a detailed, accountable project plan.

<aside>
📌

**Mother statement:** *All inputs are uploaded in the following manner on.*

This one-line statement, if agreed and executed, solves everything. becomes the single repository for all content — and the same documents drive both the marketing AI and the product development AI simultaneously.

</aside>

- What gets uploaded
    - Product documents, backlogs, website data.
    - Meeting notes with customers.
    - Recordings of customer meetings.
    - Market research, competitor analysis.
    - All content inputs across all brands.
- The dual-output flywheel
    
    When a team member (Varshan, Hitesh, Alpa, or anyone) has a meeting with a customer and uploads the notes or recording to :
    
    - **Output 1 — Marketing AI:** Generates content, targeting insights, campaign inputs, and messaging variants.
    - **Output 2 — Product Development AI:** Generates requirements, feature inputs, and product backlog items.
    
    The same input feeds two systems. This is the vision.
    
- The project plan (non-negotiable)

<aside>
⚠️

**Without a detailed project plan, this initiative has no sanctity.** 

The plan must show:

- **Phases and modules** for the build.
- **User stories and deliverables** per phase.
- **Input-output granularity** — who is doing what, what is the input, what is the output.
- **Where documents will be uploaded** — down to that level of specificity.
- **Target: all deliverables mapped through March 31.**
- **Due: by the next meeting.**
</aside>

- Outputs
    - Notion as the single source of truth for all playbook inputs.
    - A published project plan with owners, timelines, and deliverable specs.
    - A clear upload protocol so every team member knows where and how to contribute inputs.
    - The dual-output flywheel operational and visible.

---