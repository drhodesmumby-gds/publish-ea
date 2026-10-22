import assert from 'node:assert';
import fs from 'node:fs';
import { runMatrixLayout, extractVerticalSegments, deduplicateTrunksAndTaps } from '../js/diagrams/matrix-layout.js';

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
      } else if (id === 'EXT') {
        currentContainer = 'EXT';
        nodesObj[id] = { id, isGroup: true };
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
      if (currentContainer && perimeterContainers.has(currentContainer)) {
        const isActor = (currentSub && currentSub.endsWith('_ACTORS')) || id.includes('applicant') || id.includes('public') || id.includes('consultees');
        nodesObj[id] = {
          id,
          width: 140,
          height: isActor ? 44 : 48,
          type: isActor ? 'actor' : 'external',
          containerId: currentContainer,
          parentId: currentSub || currentContainer,
        };
      } else if (currentContainer === 'EXT') {
        nodesObj[id] = {
          id,
          width: 140,
          height: 48,
          type: 'external',
          parentId: 'EXT',
        };
      } else if (currentContainer) {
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
      } else {
        nodesObj[id] = {
          id,
          width: 120,
          height: 44,
          type: 'actor',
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
  // Confirm horizontal segment routes in Inter-Row gutter (between process bottom and capability top)
  const cmsProc = layoutResult.nodes.CMS_PROC;
  const cmsCaps = layoutResult.nodes.CMS_CAPS || layoutResult.nodes.CMS_CAP;
  const isCore = layoutResult.nodes.CMS?.role === 'core';
  const gutterMin = isCore ? (cmsCaps.y + cmsCaps.height / 2 - 4) : (cmsProc.y + cmsProc.height / 2 - 4);
  const gutterMax = isCore ? (cmsProc.y - cmsProc.height / 2 + 4) : (cmsCaps.y - cmsCaps.height / 2 + 4);
  const gutterY = e.points[1].y;
  assert.ok(gutterY >= gutterMin && gutterY <= gutterMax, `Workflow edge ${e.id} gutterY=${gutterY} must route in Inter-Row gutter (${gutterMin}-${gutterMax}px)`);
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
      // Do not blind-skip terminal connections: segmentIntersectsBox has a 4px interior margin
      // so valid border contacts pass, while interior penetration of src/dst is caught.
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

// =========================================================================
// Verification 4: Subgraph Header Label Clearance
// =========================================================================
const capSubgraphs = Object.values(layoutResult.nodes).filter(
  n => n && n.isGroup && (n.id.endsWith('_DOMAIN') || n.id.endsWith('_REUSE'))
);
const headerCollisions = [];

for (const sub of capSubgraphs) {
  const subTop = sub.y - sub.height / 2;
  const headerBottom = subTop + 32;
  const headerMinX = sub.x - 70;
  const headerMaxX = sub.x + 70;

  for (const edge of layoutResult.edges) {
    if (!edge.points || edge.points.length < 2) continue;
    for (let i = 0; i < edge.points.length - 1; i++) {
      const p1 = edge.points[i];
      const p2 = edge.points[i + 1];

      // Check if vertical segment intersects header zone
      if (Math.abs(p1.x - p2.x) < 0.5) {
        const x = p1.x;
        const minY = Math.min(p1.y, p2.y);
        const maxY = Math.max(p1.y, p2.y);
        if (x > headerMinX && x < headerMaxX) {
          if (Math.max(minY, subTop) < Math.min(maxY, headerBottom)) {
            headerCollisions.push({
              subgraphId: sub.id,
              edgeId: edge.id,
              x,
              segment: [p1, p2],
            });
          }
        }
      }
    }
  }
}

if (headerCollisions.length > 0) {
  console.error(`❌ Found ${headerCollisions.length} edges piercing subgraph header labels:`);
  for (const hc of headerCollisions) {
    console.error(`  - Edge ${hc.edgeId} pierces ${hc.subgraphId} header at x=${hc.x}`);
  }
}
assert.strictEqual(headerCollisions.length, 0, `Zero subgraph header label collisions required! Found ${headerCollisions.length}`);
console.log(`✅ Subgraph header clearance verified! All ${capSubgraphs.length} capability subgraphs have 0 header label collisions.`);

// =========================================================================
// Verification 5: Zero Phantom Bridge Hops Fidelity Audit
// =========================================================================
const dedupRenderPoints = deduplicateTrunksAndTaps(layoutResult.edges);
const dedupEdges = layoutResult.edges.map(e => {
  const edgeKey = e.id || `${e.start}->${e.end}`;
  const pts = dedupRenderPoints.get(e.id) || dedupRenderPoints.get(edgeKey) || e.points;
  return { id: e.id, start: e.start, end: e.end, points: pts };
});
const activeVerticalSegments = extractVerticalSegments(dedupEdges);

const phantomHops = [];
for (const edge of layoutResult.edges) {
  if (!edge.d) continue;
  // Match hop arcs: L (xc - R) y A R R 0 0 (1|0) (xc + R) y
  const hopMatches = edge.d.matchAll(/L\s+([\d.-]+)\s+([\d.-]+)\s+A\s+5\s+5\s+0\s+0\s+[01]\s+([\d.-]+)\s+([\d.-]+)/g);
  for (const m of hopMatches) {
    const xA = parseFloat(m[1]);
    const yA = parseFloat(m[2]);
    const xB = parseFloat(m[3]);
    const yB = parseFloat(m[4]);
    const xc = (xA + xB) / 2;
    const y = (yA + yB) / 2;

    const hasCrossingConductor = activeVerticalSegments.some(vs => {
      const edgeKey = edge.id || `${edge.start}->${edge.end}`;
      if (vs.edgeId === edgeKey) return false;
      return Math.abs(vs.x - xc) <= 1 && y > vs.minY - 1 && y < vs.maxY + 1;
    });

    if (!hasCrossingConductor) {
      phantomHops.push({
        edgeId: edge.id,
        hopX: xc,
        hopY: y,
      });
    }
  }
}

if (phantomHops.length > 0) {
  console.error(`❌ Found ${phantomHops.length} phantom bridge hops without underlying vertical conductor:`);
  for (const ph of phantomHops) {
    console.error(`  - Edge ${ph.edgeId} has phantom hop at (${ph.hopX}, ${ph.hopY})`);
  }
}
assert.strictEqual(phantomHops.length, 0, `Zero phantom bridge hops required! Found ${phantomHops.length}`);
console.log(`✅ Bridge hop fidelity verified! All ${edgesWithHops.length} edges with hops cross active vertical conductors (0 phantom hops).`);

// =========================================================================
// Verification 6: Perimeter Containers Daylight & Inter-Node Clearance
// =========================================================================
assert.ok(layoutResult.nodes.SYSTEM, 'SYSTEM bounding box must be computed');
const sysLeft = layoutResult.nodes.SYSTEM.x - layoutResult.nodes.SYSTEM.width / 2;
const sysRight = layoutResult.nodes.SYSTEM.x + layoutResult.nodes.SYSTEM.width / 2;
const sysTop = layoutResult.nodes.SYSTEM.y - layoutResult.nodes.SYSTEM.height / 2;

// Perimeter containers daylight clearance to SYSTEM is >= 48px
const ingressClearance = sysLeft - (layoutResult.nodes.INGRESS_REF.x + layoutResult.nodes.INGRESS_REF.width / 2);
assert.ok(ingressClearance >= 48, `INGRESS_REF daylight clearance to SYSTEM left (${ingressClearance}px) must be >= 48px`);

const egressClearance = (layoutResult.nodes.EGRESS_REF.x - layoutResult.nodes.EGRESS_REF.width / 2) - sysRight;
assert.ok(egressClearance >= 48, `EGRESS_REF daylight clearance to SYSTEM right (${egressClearance}px) must be >= 48px`);

const consultClearance = sysTop - (layoutResult.nodes.CONSULT_REF.y + layoutResult.nodes.CONSULT_REF.height / 2);
assert.ok(consultClearance >= 48, `CONSULT_REF daylight clearance above SYSTEM top (${consultClearance}px) must be >= 48px`);

// Inter-node clearance within perimeter containers is >= 32px
// INGRESS_REF vertical inter-node clearance
const ingressNodeGap = (layoutResult.nodes.natportal.y - layoutResult.nodes.natportal.height / 2) -
  (layoutResult.nodes.INGRESS_REF_applicant.y + layoutResult.nodes.INGRESS_REF_applicant.height / 2);
assert.ok(ingressNodeGap >= 32, `INGRESS_REF inter-node gap (${ingressNodeGap}px) must be >= 32px`);

// EGRESS_REF vertical inter-node clearance
const egressActorGap = (layoutResult.nodes.EGRESS_REF_public.y - layoutResult.nodes.EGRESS_REF_public.height / 2) -
  (layoutResult.nodes.EGRESS_REF_applicant.y + layoutResult.nodes.EGRESS_REF_applicant.height / 2);
assert.ok(egressActorGap >= 32, `EGRESS_REF actor inter-node gap (${egressActorGap}px) must be >= 32px`);

const egressExtGap = (layoutResult.nodes.opendata.y - layoutResult.nodes.opendata.height / 2) -
  (layoutResult.nodes.EGRESS_REF_public.y + layoutResult.nodes.EGRESS_REF_public.height / 2);
assert.ok(egressExtGap >= 32, `EGRESS_REF actor-to-ext gap (${egressExtGap}px) must be >= 32px`);

// CONSULT_REF horizontal inter-node clearance
const consultActorGap = (layoutResult.nodes.consultees.x - layoutResult.nodes.consultees.width / 2) -
  (layoutResult.nodes.CONSULT_REF_public.x + layoutResult.nodes.CONSULT_REF_public.width / 2);
assert.ok(consultActorGap >= 24, `CONSULT_REF actor horizontal gap (${consultActorGap}px) must be >= 24px`);

const consultExtGap = (layoutResult.nodes.titlereg.x - layoutResult.nodes.titlereg.width / 2) -
  (layoutResult.nodes.mapping.x + layoutResult.nodes.mapping.width / 2);
assert.ok(consultExtGap >= 24, `CONSULT_REF external horizontal gap (${consultExtGap}px) must be >= 24px`);

console.log(`✅ Perimeter envelope daylight clearance (>=48px) and inter-node clearance (>=32px / >=24px) verified!`);

