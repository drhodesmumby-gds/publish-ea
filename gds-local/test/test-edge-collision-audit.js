import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { runMatrixLayout } from '../js/diagrams/matrix-layout.js';

// Load DM_DATA from dm-data.js to test on full production schema
const dmCode = fs.readFileSync('gds-local/js/diagrams/dm-data.js', 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dmCode, sandbox);
const dmData = sandbox.window.DM_DATA;
assert.ok(dmData, 'DM_DATA must exist');

if (!dmData.edges && dmData.relationships) {
  dmData.edges = dmData.relationships;
}
for (const comp of dmData.components) {
  if (!comp.containerId && comp.containers?.length > 0) {
    comp.containerId = comp.containers[0];
  }
}

// Build data4Layout for the full expanded diagram
const nodesObj = {};
for (const c of dmData.containers) {
  nodesObj[c.id] = { id: c.id, isGroup: true, role: c.role, label: c.label };
}

// Add components
for (const comp of dmData.components) {
  nodesObj[comp.id] = {
    id: comp.id,
    width: 140,
    height: comp.type === 'process' ? 48 : 44,
    type: comp.type,
    containerId: comp.containerId,
    parentId: `${comp.containerId}_${comp.type === 'process' ? 'PROC' : 'CAP'}`,
  };
}

const edgesList = dmData.edges.map(e => ({
  id: e.id,
  start: e.from,
  end: e.to,
  type: e.type,
}));

const layoutResult = runMatrixLayout({ nodes: nodesObj, edges: edgesList });
assert.ok(layoutResult, 'Master pipeline must succeed');

// Line segment vs Axis-Aligned Bounding Box (AABB) intersection
// Returns true if segment (p1, p2) pierces box [left, right, top, bottom]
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

// Ray-box intersection audit across all edges
const collisions = [];
const nonGroupNodes = Object.values(layoutResult.nodes).filter(n => n && !n.isGroup && Number.isFinite(n.x));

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
console.log(`✅ Ray-box collision audit passed! Verified ${layoutResult.edges.length} edges against ${nonGroupNodes.length} nodes with 0 collisions.`);
