import assert from 'node:assert';
import fs from 'node:fs';
import { runMatrixLayout } from '../js/diagrams/matrix-layout.js';

// =========================================================================
// Load Full Production Diagram Schema from matrix-layout-preview.html (MMD)
// =========================================================================
const html = fs.readFileSync('gds-local/preview/matrix-layout-preview.html', 'utf8');
const mmdMatch = html.match(/const CMS_EXPANDED_MMD = `([\s\S]*?)`;/);
assert.ok(mmdMatch, 'MMD diagram must exist in preview HTML');
const mmd = mmdMatch[1];

const lines = mmd.split('\n');
const nodesObj = {};
const edgesList = [];
let currentContainer = null;
let currentSub = null;

const containers = ['PORTAL', 'CMS', 'CONSULT', 'ENFORCE', 'PUBREC'];
const coreContainers = new Set(['PORTAL', 'CMS', 'PUBREC']);

for (const line of lines) {
  const trimmed = line.trim();
  if (trimmed.startsWith('subgraph ')) {
    const match = trimmed.match(/subgraph\s+([A-Za-z0-9_]+)/);
    if (match) {
      const id = match[1];
      if (containers.includes(id)) {
        currentContainer = id;
        nodesObj[id] = { id, isGroup: true, role: coreContainers.has(id) ? 'core' : 'branch' };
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
    let src = parts[0].trim();
    let dst = parts[1].trim();
    if (dst.startsWith('|')) {
      const idx = dst.indexOf('|', 1);
      if (idx !== -1) dst = dst.slice(idx + 1).trim();
    }
    src = src.replace(/\[.*\]|\(.*\)/, '').trim();
    dst = dst.replace(/\[.*\]|\(.*\)/, '').trim();
    if (src && dst) {
      edgesList.push({ id: `e_${src}_${dst}`, start: src, end: dst, type: isDotted ? 'dotted' : 'normal' });
    }
  } else {
    const match = trimmed.match(/^([A-Za-z0-9_]+)(\(\[|\(|\{\{|\(\(|\"|\[)/);
    if (match) {
      const id = match[1];
      if (currentContainer) {
        const isProc = currentSub && currentSub.endsWith('_PROC');
        const isCapDom = currentSub && currentSub.endsWith('_DOMAIN');
        const isCapReuse = currentSub && currentSub.endsWith('_REUSE');
        let type = 'process';
        if (isCapDom) type = 'domain';
        else if (isCapReuse) type = 'reusable';
        nodesObj[id] = {
          id,
          width: 140,
          height: isProc ? 48 : 44,
          type,
          containerId: currentContainer,
          parentId: currentSub || currentContainer,
        };
      }
    }
  }
}

const layoutResult = runMatrixLayout({ nodes: nodesObj, edges: edgesList });
assert.ok(layoutResult, 'Master pipeline must succeed');

// =========================================================================
// Verification 1: Inter-Row Gutter & Workflow Engine Confluence
// =========================================================================
const wfEdges = [
  layoutResult.edges.find(e => e.start === 'cms_reg' && e.end === 'cms_workflow'),
  layoutResult.edges.find(e => e.start === 'cms_alloc' && e.end === 'cms_workflow'),
  layoutResult.edges.find(e => e.start === 'cms_determ' && e.end === 'cms_workflow'),
  layoutResult.edges.find(e => e.start === 'cms_conditions' && e.end === 'cms_workflow'),
];

assert.strictEqual(wfEdges.length, 4, 'All 4 edges to cms_workflow must exist');
for (const e of wfEdges) {
  assert.ok(e, 'Edge to workflow must be found');
  assert.ok(e.points && e.points.length >= 3, 'Edge must have waypoints');
  // Confirm none arch over the North Highway (y < 0)
  for (const pt of e.points) {
    assert.ok(pt.y > 0, `Workflow edge ${e.id} point y=${pt.y} must not use North Highway (y < 0)`);
  }
  // Confirm horizontal segment routes in Inter-Row gutter (between process bottom ~121px and capability top ~245px)
  const gutterY = e.points[1].y;
  assert.ok(gutterY >= 120 && gutterY <= 220, `Workflow edge ${e.id} gutterY=${gutterY} must route in Inter-Row gutter (120-220px)`);
  // Confirm confluent merge into destination x
  const lastPt = e.points[e.points.length - 1];
  assert.strictEqual(Math.round(lastPt.x), Math.round(layoutResult.nodes.cms_workflow.x), 'Workflow edge must enter cms_workflow anchor');
}

// Distinct gutter tracks for overlapping spans
const gutterYs = new Set(wfEdges.map(e => Math.round(e.points[1].y)));
assert.strictEqual(gutterYs.size, 4, 'All 4 workflow edges must receive distinct parallel tracks in the gutter');

// =========================================================================
// Verification 2: Balanced Capability Columns (Aspect Ratio)
// =========================================================================
// CMS Reusable has 8 nodes -> balanced cols = 4 (2 rows x 4 cols)
const cmsCapReuseBox = layoutResult.nodes.CMS_REUSE || layoutResult.nodes.CMS_CAP_REUSE;
assert.ok(cmsCapReuseBox, 'CMS reusable capabilities box must exist');
const cmsProcBox = layoutResult.nodes.CMS_PROC;
assert.ok(cmsProcBox, 'CMS_PROC box must exist');
// Combined capability width should closely match process row width
const cmsCapsBox = layoutResult.nodes.CMS_CAPS || layoutResult.nodes.CMS_CAP;
assert.ok(cmsCapsBox, 'CMS capabilities container box must exist');
const widthDiff = Math.abs(cmsCapsBox.width - cmsProcBox.width);
assert.ok(widthDiff <= 64, `Capability width (${cmsCapsBox.width}) must closely match process row width (${cmsProcBox.width}), diff=${widthDiff}`);

// =========================================================================
// Verification 3: Ray-Box Axis-Aligned Bounding Box (AABB) Collision Audit
// =========================================================================
function segmentIntersectsBox(p1, p2, box, margin = 4) {
  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);

  const bLeft = box.x - box.width / 2 + margin;
  const bRight = box.x + box.width / 2 - margin;
  const bTop = box.y - box.height / 2 + margin;
  const bBottom = box.y + box.height / 2 - margin;

  if (bLeft >= bRight || bTop >= bBottom) return false;

  // Check horizontal segment
  if (p1.y === p2.y) {
    const y = p1.y;
    if (y > bTop && y < bBottom) {
      if (Math.max(minX, bLeft) < Math.min(maxX, bRight)) return true;
    }
    return false;
  }

  // Check vertical segment
  if (p1.x === p2.x) {
    const x = p1.x;
    if (x > bLeft && x < bRight) {
      if (Math.max(minY, bTop) < Math.min(maxY, bBottom)) return true;
    }
    return false;
  }

  return false;
}

const nonGroupNodes = Object.values(layoutResult.nodes).filter(n => n && !n.isGroup && Number.isFinite(n.x) && Number.isFinite(n.y));
const collisions = [];

for (const edge of layoutResult.edges) {
  if (!edge.points || edge.points.length < 2) continue;
  const srcId = edge.start;
  const dstId = edge.end;

  for (let i = 0; i < edge.points.length - 1; i++) {
    const p1 = edge.points[i];
    const p2 = edge.points[i + 1];

    for (const node of nonGroupNodes) {
      if (node.id === srcId || node.id === dstId) continue; // Allow terminal connections

      if (segmentIntersectsBox(p1, p2, node)) {
        collisions.push({
          edgeId: edge.id,
          srcId,
          dstId,
          piercedNode: node.id,
          segment: [p1, p2],
        });
      }
    }
  }
}

if (collisions.length > 0) {
  console.error(`❌ Ray-box collision audit found ${collisions.length} invalid collisions:`);
  for (const c of collisions.slice(0, 10)) {
    console.error(`  - Edge ${c.edgeId} (${c.srcId} -> ${c.dstId}) pierces node ${c.piercedNode}`);
  }
}

assert.strictEqual(collisions.length, 0, `Zero edge-node collisions required! Found ${collisions.length}`);

// Verify orthogonal bridge hops generated across production edges
const edgesWithHops = layoutResult.edges.filter(e => e.d && (e.d.includes('A 5 5 0 0 1') || e.d.includes('A 5 5 0 0 0')));
assert.ok(edgesWithHops.length > 0, `Bridge hops must be generated on production model! Found ${edgesWithHops.length}`);
console.log(`✅ Orthogonal bridge hops verified! ${edgesWithHops.length} edges contain circular bridge hop arcs.`);
console.log(`✅ Ray-box collision audit passed! Verified ${layoutResult.edges.length} edges against ${nonGroupNodes.length} nodes with 0 collisions.`);
