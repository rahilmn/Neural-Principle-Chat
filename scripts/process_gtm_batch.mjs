import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';

const API_BASE = 'http://localhost:5000';
const START = parseInt(process.argv[2] || '0');
const COUNT = parseInt(process.argv[3] || '10');

async function extractText() {
  const buffer = fs.readFileSync(
    path.resolve('attached_assets/aws_onesource_GTM_1770354669243.docx'),
  );
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function main() {
  const raw = await extractText();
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

  const MAX_CHARS = 6000;
  const MIN_CHARS = 400;
  const mergedChunks = [];
  let pending = null;

  for (const sec of sections) {
    if (sec.body.length > MAX_CHARS) {
      if (pending) { mergedChunks.push(pending); pending = null; }
      const paragraphs = sec.body.split('\n\n');
      let current = '';
      let partIdx = 1;
      for (const para of paragraphs) {
        if (current.length + para.length > MAX_CHARS && current.length > MIN_CHARS) {
          mergedChunks.push({ id: `${sec.id}_p${partIdx}`, title: `${sec.title} (Part ${partIdx})`, body: current.trim() });
          partIdx++;
          current = para + '\n\n';
        } else {
          current += para + '\n\n';
        }
      }
      if (current.trim().length > 100) {
        mergedChunks.push({ id: `${sec.id}_p${partIdx}`, title: `${sec.title} (Part ${partIdx})`, body: current.trim() });
      }
    } else if (sec.body.length < MIN_CHARS && pending) {
      pending.body += '\n\n' + sec.body;
      pending.title += ` + ${sec.id}`;
      if (pending.body.length > MAX_CHARS) { mergedChunks.push(pending); pending = null; }
    } else if (sec.body.length < MIN_CHARS) {
      pending = { ...sec };
    } else {
      if (pending) { mergedChunks.push(pending); pending = null; }
      mergedChunks.push(sec);
    }
  }
  if (pending) mergedChunks.push(pending);

  const end = Math.min(START + COUNT, mergedChunks.length);
  console.log(`Processing chunks ${START + 1} to ${end} of ${mergedChunks.length} total`);

  const batch = mergedChunks.slice(START, end);
  const results = [];

  for (let i = 0; i < batch.length; i++) {
    const chunk = batch[i];
    const globalIdx = START + i;
    const label = `GTM Doc - ${chunk.id}: ${chunk.title}`;
    console.log(`\n[${globalIdx + 1}/${mergedChunks.length}] ${label} (${chunk.body.length} chars)`);

    try {
      const res = await fetch(`${API_BASE}/api/graph/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunk.body, sourceLabel: label }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`  ERROR ${res.status}: ${errText.slice(0, 200)}`);
        results.push({ success: false });
      } else {
        const data = await res.json();
        console.log(`  +${data.createdNodes} nodes, +${data.createdEdges} edges`);
        results.push({ success: true, nodes: data.createdNodes, edges: data.createdEdges });
      }
    } catch (err) {
      console.error(`  FETCH ERROR: ${err.message}`);
      results.push({ success: false });
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  const ok = results.filter(r => r.success);
  const totalN = ok.reduce((s, r) => s + (r.nodes || 0), 0);
  const totalE = ok.reduce((s, r) => s + (r.edges || 0), 0);
  console.log(`\nBatch done: ${ok.length}/${results.length} succeeded, +${totalN} nodes, +${totalE} edges`);

  if (end < mergedChunks.length) {
    console.log(`\nNext batch: node scripts/process_gtm_batch.mjs ${end} ${COUNT}`);
  } else {
    console.log('\nAll chunks processed! Running verification...');
    const nodesRes = await fetch(`${API_BASE}/api/graph/nodes`);
    const nodes = await nodesRes.json();
    const edgesRes = await fetch(`${API_BASE}/api/graph/edges`);
    const edges = await edgesRes.json();
    console.log(`\nTotal: ${nodes.length} nodes, ${edges.length} edges`);
    const withSource = nodes.filter(n => n.data?.sourceChunk).length;
    const withAbstraction = nodes.filter(n => n.data?.abstractionLevel).length;
    const withRole = nodes.filter(n => n.data?.conceptualRole).length;
    console.log(`Traceability: ${withSource} sourceChunk, ${withAbstraction} abstractionLevel, ${withRole} conceptualRole`);

    const types = {};
    nodes.forEach(n => { types[n.type] = (types[n.type] || 0) + 1; });
    console.log('\nNode Type Distribution:');
    Object.entries(types).sort((a,b) => b[1]-a[1]).forEach(([t,c]) => console.log(`  ${t}: ${c}`));
  }
}

main().catch(console.error);
