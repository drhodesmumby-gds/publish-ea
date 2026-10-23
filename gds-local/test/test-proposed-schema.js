import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { runMatrixLayout, extractVerticalSegments, deduplicateTrunksAndTaps, expandArchetypeRelationships } from '../js/diagrams/matrix-layout.js';

// =========================================================================
// Load baseline dm-data-baseline.js and canonical dm-data.js
// =========================================================================
const baselineCode = fs.readFileSync('gds-local/js/diagrams/dm-data-baseline.js', 'utf8');
const proposedCode = fs.readFileSync('gds-local/js/diagrams/dm-data.js', 'utf8');

const sandbox = { window: {}, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(baselineCode, sandbox);
const dmBaseline = sandbox.window.DM_DATA_BASELINE || sandbox.window.DM_DATA;
vm.runInContext(proposedCode, sandbox);
const dmProposed = sandbox.window.DM_DATA;

assert.ok(dmBaseline, 'Baseline DM_DATA must be defined');
assert.ok(dmProposed, 'Proposed DM_DATA_PROPOSED must be defined');

console.log('=== Suite 1: Schema Invariant & Flat Edge Deprecation ===');
// 1. Verify 0 flat edges in proposed
for (let i = 0; i < dmProposed.relationships.length; i++) {
  const rel = dmProposed.relationships[i];
  assert.ok(rel.source, `Relationship [${i}] must have source property (found: ${JSON.stringify(rel)})`);
  assert.strictEqual(rel.from, undefined, `Relationship [${i}] must not have deprecated flat from property`);
}
console.log(`✅ 100% of proposed relationships (${dmProposed.relationships.length} blocks) are Source-Centric Archetype Blocks!`);
console.log(`✅ Deprecated flat { from, to } relationships: 0 (was ${dmBaseline.relationships.filter(r => r.from && !r.source).length} in baseline).`);

console.log('=== Suite 2: Expansion & Edge Type Breakdown ===');
const allEntities = [...dmProposed.components, ...dmProposed.actors, ...dmProposed.external];
const expandedProposed = expandArchetypeRelationships(dmProposed.relationships, allEntities);
assert.strictEqual(expandedProposed.length, 66, 'Proposed schema must expand to exactly 66 concrete edges');

const typeCounts = { primary: 0, external: 0, uses: 0, data: 0 };
for (const e of expandedProposed) {
  typeCounts[e.type] = (typeCounts[e.type] || 0) + 1;
}
assert.strictEqual(typeCounts.primary, 19, 'Must have 19 primary edges');
assert.strictEqual(typeCounts.external, 10, 'Must have 10 external edges');
assert.strictEqual(typeCounts.uses, 37, 'Must have 37 uses edges');
assert.strictEqual(typeCounts.data, 0, 'Must have 0 data edges (data edge type retired)');
console.log('✅ Proposed expansion verified (clean 3-type taxonomy):', typeCounts);

console.log('=== Suite 3: Workflow Sequence 1-15 & Governance Invariants ===');
const primarySteps = expandedProposed
  .filter(e => e.type === 'primary' && typeof e.processOrder === 'number')
  .sort((a, b) => a.processOrder - b.processOrder);

const orderMap = new Map();
for (const s of primarySteps) {
  if (!orderMap.has(s.processOrder)) orderMap.set(s.processOrder, []);
  orderMap.get(s.processOrder).push(`${s.from} -> ${s.to} (${s.label || ''})`);
}

for (let step = 1; step <= 15; step++) {
  assert.ok(orderMap.has(step), `Missing processOrder step ${step}`);
  console.log(`  Step ${step}: ${orderMap.get(step).join(' | ')}`);
}

// Statutory Egress & Casework Invariants
assert.ok(expandedProposed.some(e => e.from === 'cms_determ' && e.to === 'EGRESS_REF_applicant' && e.processOrder === 11),
  'Step 11 must be cms_determ -> EGRESS_REF_applicant (statutory Decision Notice dispatch)');
assert.ok(!expandedProposed.some(e => e.from === 'pubrec_register' && (e.to === 'applicant' || e.to === 'EGRESS_REF_applicant')),
  'pubrec_register must NOT connect to applicant (statutory separation of legal service and public register)');
assert.ok(!expandedProposed.some(e => e.from === 'pubrec_register' && e.to === 'opendata'),
  'pubrec_register must NOT connect to opendata (deduplicated to pubrec_data)');
assert.ok(expandedProposed.some(e => e.from === 'pubrec_data' && e.to === 'opendata' && e.type === 'external'),
  'pubrec_data must connect to opendata via external edge');

// Reporting & BI Relocation Invariants
const pubrecC = dmProposed.containers.find(c => c.id === 'PUBREC');
const cmsC = dmProposed.containers.find(c => c.id === 'CMS');
assert.ok(pubrecC && pubrecC.componentIds.includes('pubrec_reporting'), 'pubrec_reporting must be in PUBREC container');
assert.ok(pubrecC && pubrecC.componentIds.includes('bi_reporting'), 'bi_reporting must be in PUBREC container');
assert.ok(cmsC && !cmsC.componentIds.includes('cms_reporting'), 'cms_reporting must be removed from CMS container');
assert.ok(cmsC && !cmsC.componentIds.includes('bi_reporting'), 'bi_reporting must be removed from CMS container');
assert.ok(!expandedProposed.some(e => e.from === 'pubrec_reporting' && typeof e.processOrder === 'number'),
  'pubrec_reporting must not be a sequential per-application process step');
assert.ok(expandedProposed.some(e => e.from === 'pubrec_reporting' && e.to === 'bi_reporting' && e.type === 'uses'),
  'pubrec_reporting must use bi_reporting in PUBREC');

// Consultation Symmetry Invariants
assert.ok(expandedProposed.some(e => e.from === 'consultees' && e.to === 'consult_statutory' && e.type === 'external'),
  'consultees -> consult_statutory must be an external edge');
assert.ok(expandedProposed.some(e => e.from === 'consult_statutory' && e.to === 'consultees' && e.type === 'external'),
  'consult_statutory -> consultees must be an external dispatch edge');
assert.ok(expandedProposed.some(e => e.from === 'consult_public' && (e.to === 'public' || e.to === 'CONSULT_REF_public') && e.type === 'external'),
  'consult_public -> public must be an external notification edge');

// Persona Relabeling
const applicantActor = dmProposed.actors.find(a => a.id === 'applicant');
assert.ok(applicantActor && applicantActor.label === 'Applicant / Agent', 'Applicant actor must be relabeled to Applicant / Agent');

console.log('✅ All 15 workflow steps and governance invariants successfully validated!');

console.log('=== Suite 4: Mermaid Generation & Full Layout Ray-Box Collision Audit ===');
// Load DiagramRenderer
const rendererCode = fs.readFileSync('gds-local/js/diagram-renderer.js', 'utf8');
vm.runInContext(rendererCode, sandbox);
const DiagramRenderer = sandbox.DiagramRenderer;

const renderer = new DiagramRenderer({
  data: dmProposed,
  containers: dmProposed.containers.map(c => c.id)
});

const mmd = renderer.generateMermaid(dmProposed, 'container', {
  PORTAL: 'expanded',
  CMS: 'expanded',
  CONSULT: 'expanded',
  ENFORCE: 'expanded',
  PUBREC: 'expanded',
  INGRESS_REF: 'expanded',
  CONSULT_REF: 'expanded',
  EGRESS_REF: 'expanded'
});

// Parse nodes and edges from generated Mermaid
const lines = mmd.split('\n');
const nodesObj = {};
const edgesList = [];
let currentContainer = null;
let currentSub = null;

const containers = ['PORTAL', 'CMS', 'CONSULT', 'ENFORCE', 'PUBREC'];
const coreContainers = new Set(['PORTAL', 'CMS', 'PUBREC']);
const perimeterContainers = new Set(['INGRESS_REF', 'CONSULT_REF', 'EGRESS_REF']);

for (const line of lines) {
  const trimmed = line.trim();
  if (trimmed.startsWith('subgraph ')) {
    const match = trimmed.match(/subgraph\s+([A-Za-z0-9_]+)/);
    if (match) {
      const id = match[1];
      if (id === 'SYSTEM') {
        nodesObj[id] = { id, isGroup: true };
      } else if (containers.includes(id)) {
        currentContainer = id;
        nodesObj[id] = { id, isGroup: true, role: coreContainers.has(id) ? 'core' : 'branch', parentId: 'SYSTEM' };
      } else if (perimeterContainers.has(id)) {
        currentContainer = id;
        nodesObj[id] = {
          id,
          isGroup: true,
          role: 'perimeter',
          position: id === 'INGRESS_REF' ? 'west' : (id === 'EGRESS_REF' ? 'east' : 'north'),
        };
      } else if (id.endsWith('_ACTORS') || id.endsWith('_EXT')) {
        nodesObj[id] = { id, isGroup: true, parentId: currentContainer };
        currentSub = id;
      } else if (id.endsWith('_PROC') || id.endsWith('_CAPS') || id.endsWith('_DOMAIN') || id.endsWith('_REUSE')) {
        nodesObj[id] = { id, isGroup: true, parentId: currentContainer };
        if (id.endsWith('_PROC') || id.endsWith('_DOMAIN') || id.endsWith('_REUSE')) {
          currentSub = id;
        }
      }
    }
  } else if (trimmed === 'end') {
    if (currentSub) currentSub = null;
    else if (currentContainer) currentContainer = null;
  } else if (trimmed.includes('-->') || trimmed.includes('-.->') || trimmed.includes('-.-')) {
    const isDotted = trimmed.includes('-.->') || trimmed.includes('-.-');
    const sep = trimmed.includes('-.->') ? '-.->' : (trimmed.includes('-.-') ? '-.-' : '-->');
    const parts = trimmed.split(sep);
    if (parts.length === 2) {
      const rawStart = parts[0].trim();
      let rawEnd = parts[1].trim();
      let label = '';
      if (rawEnd.startsWith('|')) {
        const pipeEnd = rawEnd.indexOf('|', 1);
        if (pipeEnd !== -1) {
          label = rawEnd.substring(1, pipeEnd).replace(/^"|"$/g, '');
          rawEnd = rawEnd.substring(pipeEnd + 1).trim();
        }
      }
      const startMatch = rawStart.match(/^([A-Za-z0-9_]+)/);
      const endMatch = rawEnd.match(/^([A-Za-z0-9_]+)/);
      if (startMatch && endMatch) {
        const isNonDirectional = trimmed.includes('-.-') && !trimmed.includes('-.->');
        const edge = {
          id: `e_${startMatch[1]}_${endMatch[1]}`,
          start: startMatch[1],
          end: endMatch[1],
          type: isNonDirectional ? 'capability_use' : (isDotted ? 'external' : 'intra_process'),
          isNonDirectional,
          label,
        };
        edgesList.push(edge);
      }
    }
  } else {
    const nodeMatch = trimmed.match(/^([A-Za-z0-9_]+)\s*(\(\[|\[\(\[|\["|\(\("|\(\["|\(")([\s\S]*?)(\)\]|\]\)|"\]|"\)\)|"\)|"\))/);
    if (nodeMatch) {
      const id = nodeMatch[1];
      const label = nodeMatch[3].replace(/#91;.*?#93;/g, '').trim();
      nodesObj[id] = {
        id,
        label,
        width: 140,
        height: 48,
        parentId: currentSub || currentContainer,
      };
    }
  }
}

const layoutResult = runMatrixLayout({ nodes: nodesObj, edges: edgesList });
assert.ok(layoutResult, 'runMatrixLayout must return result');

// Collision detection helper: segment vs Axis-Aligned Bounding Box (AABB)
function segmentIntersectsBox(p1, p2, box, margin = 2) {
  const minX = box.x - box.width / 2 + margin;
  const maxX = box.x + box.width / 2 - margin;
  const minY = box.y - box.height / 2 + margin;
  const maxY = box.y + box.height / 2 - margin;

  if (Math.abs(p1.y - p2.y) < 1e-4) {
    const y = p1.y;
    if (y < minY || y > maxY) return false;
    const segMinX = Math.min(p1.x, p2.x);
    const segMaxX = Math.max(p1.x, p2.x);
    return Math.max(segMinX, minX) < Math.min(segMaxX, maxX);
  }

  if (Math.abs(p1.x - p2.x) < 1e-4) {
    const x = p1.x;
    if (x < minX || x > maxX) return false;
    const segMinY = Math.min(p1.y, p2.y);
    const segMaxY = Math.max(p1.y, p2.y);
    return Math.max(segMinY, minY) < Math.min(segMaxY, maxY);
  }

  return false;
}

const obstacleBoxes = [];
for (const [nId, node] of Object.entries(layoutResult.nodes)) {
  if (node.isGroup) continue;
  if (typeof node.x !== 'number' || typeof node.y !== 'number') continue;
  obstacleBoxes.push({
    id: nId,
    x: node.x,
    y: node.y,
    width: node.width || 140,
    height: node.height || 48,
  });
}

const collisions = [];
for (const edge of layoutResult.edges) {
  const points = edge.points;
  if (!Array.isArray(points) || points.length < 2) continue;

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];

    for (const box of obstacleBoxes) {
      if (box.id === edge.start || box.id === edge.end) continue;
      if (segmentIntersectsBox(p1, p2, box)) {
        collisions.push({
          edgeId: edge.id,
          start: edge.start,
          end: edge.end,
          segment: [p1, p2],
          collidedWith: box.id,
        });
      }
    }
  }
}

assert.strictEqual(collisions.length, 0, `Expected 0 collisions, found ${collisions.length}: ${JSON.stringify(collisions)}`);

// Audit collinear segment overlaps & border overlaps
const segments = [];
for (const edge of layoutResult.edges) {
  const pts = edge.points || [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const isH = Math.abs(dy) < 1;
    const isV = Math.abs(dx) < 1;
    segments.push({
      edgeId: edge.id,
      start: edge.start,
      end: edge.end,
      type: edge.type,
      isNonDirectional: !!edge.isNonDirectional,
      p1,
      p2,
      isH,
      isV,
      dir: isH ? (dx > 0 ? 'E' : 'W') : (isV ? (dy > 0 ? 'S' : 'N') : 'DIAG'),
    });
  }
}

const oppOverlaps = [];
const unrelatedOverlaps = [];
for (let i = 0; i < segments.length; i++) {
  for (let j = i + 1; j < segments.length; j++) {
    const s1 = segments[i];
    const s2 = segments[j];
    if (s1.edgeId === s2.edgeId) continue;
    if (s1.isH && s2.isH && Math.abs(s1.p1.y - s2.p1.y) < 3) {
      const min1 = Math.min(s1.p1.x, s1.p2.x);
      const max1 = Math.max(s1.p1.x, s1.p2.x);
      const min2 = Math.min(s2.p1.x, s2.p2.x);
      const max2 = Math.max(s2.p1.x, s2.p2.x);
      const ov = Math.min(max1, max2) - Math.max(min1, min2);
      if (ov > 4) {
        const shareSrc = s1.start === s2.start;
        const shareDst = s1.end === s2.end;
        const opp = s1.dir !== s2.dir && !s1.isNonDirectional && !s2.isNonDirectional;
        if (opp) oppOverlaps.push({ e1: s1.edgeId, e2: s2.edgeId, y: s1.p1.y, ov });
        else if (!shareSrc && !shareDst) unrelatedOverlaps.push({ e1: s1.edgeId, e2: s2.edgeId, y: s1.p1.y, ov });
      }
    }
    if (s1.isV && s2.isV && Math.abs(s1.p1.x - s2.p1.x) < 3) {
      const min1 = Math.min(s1.p1.y, s1.p2.y);
      const max1 = Math.max(s1.p1.y, s1.p2.y);
      const min2 = Math.min(s2.p1.y, s2.p2.y);
      const max2 = Math.max(s2.p1.y, s2.p2.y);
      const ov = Math.min(max1, max2) - Math.max(min1, min2);
      if (ov > 4) {
        const shareSrc = s1.start === s2.start;
        const shareDst = s1.end === s2.end;
        const opp = s1.dir !== s2.dir && !s1.isNonDirectional && !s2.isNonDirectional;
        if (opp) oppOverlaps.push({ e1: s1.edgeId, e2: s2.edgeId, x: s1.p1.x, ov });
        else if (!shareSrc && !shareDst) unrelatedOverlaps.push({ e1: s1.edgeId, e2: s2.edgeId, x: s1.p1.x, ov });
      }
    }
  }
}

const borderOverlaps = [];
for (const [id, node] of Object.entries(layoutResult.nodes)) {
  if (!node.isGroup || typeof node.x !== 'number') continue;
  const left = node.x - node.width / 2;
  const right = node.x + node.width / 2;
  const top = node.y - node.height / 2;
  const bottom = node.y + node.height / 2;
  for (const s of segments) {
    if (s.isH) {
      const minX = Math.min(s.p1.x, s.p2.x);
      const maxX = Math.max(s.p1.x, s.p2.x);
      const ov = Math.min(maxX, right) - Math.max(minX, left);
      if (ov > 10 && (Math.abs(s.p1.y - top) < 4 || Math.abs(s.p1.y - bottom) < 4)) {
        borderOverlaps.push({ edge: s.edgeId, group: id, y: s.p1.y, top, bottom, ov });
      }
    }
    if (s.isV) {
      const minY = Math.min(s.p1.y, s.p2.y);
      const maxY = Math.max(s.p1.y, s.p2.y);
      const ov = Math.min(maxY, bottom) - Math.max(minY, top);
      if (ov > 10 && (Math.abs(s.p1.x - left) < 4 || Math.abs(s.p1.x - right) < 4)) {
        borderOverlaps.push({ edge: s.edgeId, group: id, x: s.p1.x, left, right, ov });
      }
    }
  }
}

assert.strictEqual(oppOverlaps.length, 0, `Expected 0 opposite-direction overlaps, found: ${JSON.stringify(oppOverlaps)}`);
assert.strictEqual(unrelatedOverlaps.length, 0, `Expected 0 unrelated segment overlaps, found: ${JSON.stringify(unrelatedOverlaps)}`);
assert.strictEqual(borderOverlaps.length, 0, `Expected 0 container border overlaps, found: ${JSON.stringify(borderOverlaps)}`);

console.log(`✅ Ray-box, segment-overlap, and border-overlap audit passed for Proposed schema! Verified ${layoutResult.edges.length} edges against ${obstacleBoxes.length} nodes with 0 collisions, 0 opposite overlaps, 0 unrelated overlaps, and 0 border overlaps.`);

