import {
  NAMESPACES,
  ONTOLOGY_IRI,
  ONTOLOGY_VERSION,
  ONTOLOGY_VERSION_IRI,
  OWL_CLASS_DECLARATIONS,
  OBJECT_PROPERTY_DECLARATIONS,
  DATA_PROPERTY_DECLARATIONS,
  NAMED_INDIVIDUAL_DECLARATIONS,
  SNOWKAP_BRIDGE_MAPPINGS,
  SNOWKAP_PREDICATE_ALIGNMENTS,
  PHASE1_CONSTRAINTS,
} from "@shared/ontology";

function escapeString(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function renderPrefixes(): string {
  const lines: string[] = [];
  for (const [prefix, uri] of Object.entries(NAMESPACES)) {
    lines.push(`@prefix ${prefix}: <${uri}> .`);
  }
  return lines.join("\n");
}

function renderOntologyHeader(): string {
  return [
    `<${ONTOLOGY_IRI}> a owl:Ontology ;`,
    `    owl:versionIRI <${ONTOLOGY_VERSION_IRI}> ;`,
    `    owl:versionInfo "${ONTOLOGY_VERSION}" ;`,
    `    rdfs:label "Powerweave Unified Ontology"@en ;`,
    `    rdfs:comment "OWL 2 QL ontology for AI-assisted Product-Market Fit analysis with integrated CRM execution. Phases 0–3."@en ;`,
    `    dcterms:creator "Powerweave Engineering" ;`,
    `    dcterms:created "2025-06-01"^^xsd:date .`,
  ].join("\n");
}

function renderClassDeclarations(): string {
  const blocks: string[] = [];
  let currentLayer = "";

  for (const cls of OWL_CLASS_DECLARATIONS) {
    if (cls.layer !== currentLayer) {
      currentLayer = cls.layer;
      blocks.push(`\n### ============================================`);
      blocks.push(`### LAYER: ${currentLayer}`);
      blocks.push(`### ============================================`);
    }

    const parts: string[] = [];
    parts.push(`${cls.iri} a owl:Class`);

    if (cls.subClassOf) {
      parts.push(`    rdfs:subClassOf ${cls.subClassOf}`);
    }

    parts.push(`    rdfs:label "${escapeString(cls.label)}"@en`);

    if (cls.comment) {
      parts.push(`    rdfs:comment "${escapeString(cls.comment)}"@en`);
    }

    if (cls.equivalentClassOneOf && cls.equivalentClassOneOf.length > 0) {
      const individuals = cls.equivalentClassOneOf.join(" ");
      parts.push(`    owl:equivalentClass [\n        a owl:Class ;\n        owl:oneOf ( ${individuals} )\n    ]`);
    }

    blocks.push(parts.join(" ;\n") + " .");
  }

  return blocks.join("\n");
}

function renderObjectProperties(): string {
  const blocks: string[] = [];
  blocks.push(`\n### ============================================`);
  blocks.push(`### OBJECT PROPERTIES`);
  blocks.push(`### ============================================`);

  for (const prop of OBJECT_PROPERTY_DECLARATIONS) {
    const types: string[] = ["owl:ObjectProperty"];
    if (prop.functional) types.push("owl:FunctionalProperty");

    const parts: string[] = [];
    parts.push(`${prop.iri} a ${types.join(", ")}`);

    if (prop.domain.startsWith("owl:unionOf(")) {
      const members = prop.domain.replace("owl:unionOf(", "").replace(")", "").split(",").map(s => s.trim());
      parts.push(`    rdfs:domain [ a owl:Class ; owl:unionOf ( ${members.join(" ")} ) ]`);
    } else {
      parts.push(`    rdfs:domain ${prop.domain}`);
    }

    if (prop.range.startsWith("owl:unionOf(")) {
      const members = prop.range.replace("owl:unionOf(", "").replace(")", "").split(",").map(s => s.trim());
      parts.push(`    rdfs:range [ a owl:Class ; owl:unionOf ( ${members.join(" ")} ) ]`);
    } else {
      parts.push(`    rdfs:range ${prop.range}`);
    }

    if (prop.inverseOf) {
      parts.push(`    owl:inverseOf ${prop.inverseOf}`);
    }

    parts.push(`    rdfs:label "${escapeString(prop.label)}"@en`);

    if (prop.comment) {
      parts.push(`    rdfs:comment "${escapeString(prop.comment)}"@en`);
    }

    blocks.push(parts.join(" ;\n") + " .");
  }

  return blocks.join("\n");
}

function renderDataProperties(): string {
  const blocks: string[] = [];
  blocks.push(`\n### ============================================`);
  blocks.push(`### DATA PROPERTIES`);
  blocks.push(`### ============================================`);

  for (const prop of DATA_PROPERTY_DECLARATIONS) {
    const types: string[] = ["owl:DatatypeProperty"];
    if (prop.functional) types.push("owl:FunctionalProperty");

    const parts: string[] = [];
    parts.push(`${prop.iri} a ${types.join(", ")}`);

    if (prop.domain) {
      if (prop.domain.startsWith("owl:unionOf(")) {
        const members = prop.domain.replace("owl:unionOf(", "").replace(")", "").split(",").map(s => s.trim());
        parts.push(`    rdfs:domain [ a owl:Class ; owl:unionOf ( ${members.join(" ")} ) ]`);
      } else {
        parts.push(`    rdfs:domain ${prop.domain}`);
      }
    }

    parts.push(`    rdfs:range ${prop.range}`);
    parts.push(`    rdfs:label "${escapeString(prop.label)}"@en`);

    if (prop.comment) {
      parts.push(`    rdfs:comment "${escapeString(prop.comment)}"@en`);
    }

    blocks.push(parts.join(" ;\n") + " .");
  }

  return blocks.join("\n");
}

function renderNamedIndividuals(): string {
  const blocks: string[] = [];
  blocks.push(`\n### ============================================`);
  blocks.push(`### NAMED INDIVIDUALS`);
  blocks.push(`### ============================================`);

  for (const ind of NAMED_INDIVIDUAL_DECLARATIONS) {
    const parts: string[] = [];
    parts.push(`${ind.iri} a owl:NamedIndividual, ${ind.classIri}`);
    parts.push(`    rdfs:label "${escapeString(ind.label)}"@en`);

    if (ind.sameAs) {
      parts.push(`    owl:sameAs ${ind.sameAs}`);
    }

    blocks.push(parts.join(" ;\n") + " .");
  }

  return blocks.join("\n");
}

function renderSnowkapBridge(): string {
  const blocks: string[] = [];
  blocks.push(`\n### ============================================`);
  blocks.push(`### SNOWKAP BRIDGE MAPPINGS`);
  blocks.push(`### ============================================`);

  for (const mapping of SNOWKAP_BRIDGE_MAPPINGS) {
    if (mapping.pwType === "sameAs") {
      continue;
    }
    const parts: string[] = [];
    parts.push(`${mapping.snowkapIri} a ${mapping.pwType}`);
    if (mapping.pwRelation && mapping.pwTarget) {
      parts.push(`    ${mapping.pwRelation} ${mapping.pwTarget}`);
    }
    blocks.push(parts.join(" ;\n") + " .");
  }

  blocks.push("");
  blocks.push(`### Predicate Alignments`);
  for (const align of SNOWKAP_PREDICATE_ALIGNMENTS) {
    blocks.push(`${align.snowkap} rdfs:subPropertyOf ${align.pw} .`);
  }

  return blocks.join("\n");
}

export function generateTurtle(): string {
  const sections: string[] = [];

  sections.push(`### ==========================================================`);
  sections.push(`### Powerweave Unified Ontology — Phase 3: OWL/RDF Turtle`);
  sections.push(`### Version: ${ONTOLOGY_VERSION}`);
  sections.push(`### OWL 2 QL Profile`);
  sections.push(`### ==========================================================`);
  sections.push("");
  sections.push(renderPrefixes());
  sections.push("");
  sections.push(renderOntologyHeader());
  sections.push(renderClassDeclarations());
  sections.push(renderObjectProperties());
  sections.push(renderDataProperties());
  sections.push(renderNamedIndividuals());
  sections.push(renderSnowkapBridge());
  sections.push("");
  sections.push(`### === END OF ONTOLOGY ===`);

  return sections.join("\n");
}

export function getSerializationStats() {
  const classesWithSubClass = OWL_CLASS_DECLARATIONS.filter(c => c.subClassOf).length;
  const classesWithEquivalent = OWL_CLASS_DECLARATIONS.filter(c => c.equivalentClassOneOf).length;
  const functionalObjProps = OBJECT_PROPERTY_DECLARATIONS.filter(p => p.functional).length;
  const functionalDataProps = DATA_PROPERTY_DECLARATIONS.filter(p => p.functional).length;

  return {
    namespaces: Object.keys(NAMESPACES).length,
    classes: OWL_CLASS_DECLARATIONS.length,
    classesWithSubClassOf: classesWithSubClass,
    classesWithEquivalentClass: classesWithEquivalent,
    objectProperties: OBJECT_PROPERTY_DECLARATIONS.length,
    dataProperties: DATA_PROPERTY_DECLARATIONS.length,
    functionalObjectProperties: functionalObjProps,
    functionalDataProperties: functionalDataProps,
    namedIndividuals: NAMED_INDIVIDUAL_DECLARATIONS.length,
    snowkapBridgeMappings: SNOWKAP_BRIDGE_MAPPINGS.length,
    snowkapPredicateAlignments: SNOWKAP_PREDICATE_ALIGNMENTS.length,
    phase1Constraints: PHASE1_CONSTRAINTS.length,
    version: ONTOLOGY_VERSION,
  };
}
