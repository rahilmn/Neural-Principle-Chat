import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';

const API_BASE = 'http://localhost:5000';

async function extractText() {
  const buffer = fs.readFileSync(
    path.resolve('attached_assets/aws_onesource_GTM_1770354669243.docx'),
  );
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function main() {
  console.log('Extracting text from .docx file...');
  const raw = await extractText();
  console.log(`Extracted ${raw.length} characters of text`);

  const majorSectionPattern = /^(\d+\.\d+(?:\.\d+)?)\s+(.+)$/;

  const lines = raw.split('\n');
  const sections = [];
  let currentSection = null;

  for (const line of lines) {
    const match = line.match(majorSectionPattern);
    if (match) {
      if (currentSection && currentSection.body.trim().length > 50) {
        sections.push(currentSection);
      }
      currentSection = {
        id: match[1],
        title: match[2].trim(),
        body: line + '\n',
      };
    } else if (currentSection) {
      currentSection.body += line + '\n';
    }
  }
  if (currentSection && currentSection.body.trim().length > 50) {
    sections.push(currentSection);
  }

  console.log(`Found ${sections.length} document sections`);

  const MAX_CHARS = 6000;
  const MIN_CHARS = 400;

  const mergedChunks = [];
  let pending = null;

  for (const sec of sections) {
    if (sec.body.length > MAX_CHARS) {
      if (pending) {
        mergedChunks.push(pending);
        pending = null;
      }
      const paragraphs = sec.body.split('\n\n');
      let current = '';
      let partIdx = 1;
      for (const para of paragraphs) {
        if (current.length + para.length > MAX_CHARS && current.length > MIN_CHARS) {
          mergedChunks.push({
            id: `${sec.id}_p${partIdx}`,
            title: `${sec.title} (Part ${partIdx})`,
            body: current.trim(),
          });
          partIdx++;
          current = para + '\n\n';
        } else {
          current += para + '\n\n';
        }
      }
      if (current.trim().length > 100) {
        mergedChunks.push({
          id: `${sec.id}_p${partIdx}`,
          title: `${sec.title} (Part ${partIdx})`,
          body: current.trim(),
        });
      }
    } else if (sec.body.length < MIN_CHARS && pending) {
      pending.body += '\n\n' + sec.body;
      pending.title += ` + ${sec.id}`;
      if (pending.body.length > MAX_CHARS) {
        mergedChunks.push(pending);
        pending = null;
      }
    } else if (sec.body.length < MIN_CHARS) {
      pending = { ...sec };
    } else {
      if (pending) {
        mergedChunks.push(pending);
        pending = null;
      }
      mergedChunks.push(sec);
    }
  }
  if (pending) mergedChunks.push(pending);

  console.log(`Merged into ${mergedChunks.length} processing chunks:`);
  mergedChunks.forEach((c, i) =>
    console.log(`  [${i + 1}] ${c.id} ${c.title} (${c.body.length} chars)`),
  );

  async function sendChunk(chunk, index) {
    const label = `GTM Doc - ${chunk.id}: ${chunk.title}`;
    console.log(
      `\n[${index + 1}/${mergedChunks.length}] Processing: ${label} (${chunk.body.length} chars)`,
    );

    try {
      const res = await fetch(`${API_BASE}/api/graph/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chunk.body,
          sourceLabel: label,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`  ERROR ${res.status}: ${errText.slice(0, 300)}`);
        return { chunk: label, success: false, error: errText.slice(0, 200) };
      }

      const data = await res.json();
      console.log(
        `  Created ${data.createdNodes} nodes, ${data.createdEdges} edges`,
      );
      console.log(`  Summary: ${(data.summary || '').slice(0, 150)}...`);
      return { chunk: label, success: true, ...data };
    } catch (err) {
      console.error(`  FETCH ERROR: ${err.message}`);
      return { chunk: label, success: false, error: err.message };
    }
  }

  const results = [];
  for (let i = 0; i < mergedChunks.length; i++) {
    const result = await sendChunk(mergedChunks[i], i);
    results.push(result);
    await new Promise((r) => setTimeout(r, 300));
  }

  console.log('\n=== PROCESSING COMPLETE ===');
  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);
  const totalNodes = successful.reduce((s, r) => s + (r.createdNodes || 0), 0);
  const totalEdges = successful.reduce((s, r) => s + (r.createdEdges || 0), 0);

  console.log(`Successful: ${successful.length}/${results.length}`);
  console.log(`Failed: ${failed.length}`);
  console.log(`Total new nodes created: ${totalNodes}`);
  console.log(`Total new edges created: ${totalEdges}`);

  if (failed.length > 0) {
    console.log('\nFailed chunks:');
    failed.forEach((f) => console.log(`  - ${f.chunk}: ${f.error}`));
  }

  console.log('\n=== DATABASE VERIFICATION ===');
  const verifyNodes = await fetch(`${API_BASE}/api/graph/nodes`);
  const nodes = await verifyNodes.json();
  console.log(`Total nodes in database: ${nodes.length}`);

  const nodesWithSource = nodes.filter((n) => n.data && n.data.sourceChunk);
  console.log(`Nodes with sourceChunk traceability: ${nodesWithSource.length}`);

  const nodesWithAbstraction = nodes.filter(
    (n) => n.data && n.data.abstractionLevel,
  );
  console.log(`Nodes with abstractionLevel: ${nodesWithAbstraction.length}`);

  const nodesWithRole = nodes.filter((n) => n.data && n.data.conceptualRole);
  console.log(`Nodes with conceptualRole: ${nodesWithRole.length}`);

  if (nodesWithSource.length > 0) {
    console.log('\n=== SAMPLE NODES WITH FULL TRACEABILITY ===');
    nodesWithSource.slice(0, 8).forEach((n) => {
      console.log(`\n  Node: ${n.label} (${n.type})`);
      console.log(`  Abstraction: ${n.data.abstractionLevel}`);
      console.log(`  Conceptual Role: ${n.data.conceptualRole}`);
      console.log(
        `  Source Chunk: "${(n.data.sourceChunk || '').slice(0, 200)}..."`,
      );
    });
  }

  const verifyEdges = await fetch(`${API_BASE}/api/graph/edges`);
  const edges = await verifyEdges.json();
  console.log(`\nTotal edges in database: ${edges.length}`);

  const nodeTypes = {};
  nodes.forEach((n) => {
    nodeTypes[n.type] = (nodeTypes[n.type] || 0) + 1;
  });
  console.log('\n=== NODE TYPE DISTRIBUTION ===');
  Object.entries(nodeTypes)
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => console.log(`  ${type}: ${count}`));

  const absLevels = {};
  nodesWithAbstraction.forEach((n) => {
    const lvl = n.data.abstractionLevel;
    absLevels[lvl] = (absLevels[lvl] || 0) + 1;
  });
  console.log('\n=== ABSTRACTION LEVEL DISTRIBUTION ===');
  Object.entries(absLevels).forEach(([lvl, count]) =>
    console.log(`  ${lvl}: ${count}`),
  );

  const roles = {};
  nodesWithRole.forEach((n) => {
    const role = n.data.conceptualRole;
    roles[role] = (roles[role] || 0) + 1;
  });
  console.log('\n=== CONCEPTUAL ROLE DISTRIBUTION ===');
  Object.entries(roles)
    .sort((a, b) => b[1] - a[1])
    .forEach(([role, count]) => console.log(`  ${role}: ${count}`));
}

main().catch(console.error);
