import assert from 'node:assert';
import { routeMatrixEdges, createDiagramCorridors, extractVerticalSegments, buildOrthogonalPathWithHops, applyOrthogonalHops, deduplicateTrunksAndTaps, collapseCollinearPoints, CorridorLaneManager } from '../js/diagrams/matrix-layout.js';

// =========================================================================
// Suite 1: Core Plan Tests (Collinear intra-process & confluent capability)
// =========================================================================
const mockNodes = {
  // Row 1 Process Steps
  cms_reg: { id: 'cms_reg', x: 100, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
  cms_alloc: { id: 'cms_alloc', x: 260, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
  cms_assess: { id: 'cms_assess', x: 420, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
  // Row 2 Capabilities
  cms_workflow: { id: 'cms_workflow', x: 100, y: 300, width: 120, height: 44, containerId: 'CMS', type: 'capability' },
  notify_dispatch: { id: 'notify_dispatch', x: 300, y: 300, width: 120, height: 44, containerId: 'CMS', type: 'capability' },
};

const mockPorts = {
  cms_workflow: { x: 100, y: 240, nodeId: 'cms_workflow' },
  notify_dispatch: { x: 300, y: 240, nodeId: 'notify_dispatch' },
};

const mockEdges = [
  // Class 1: Intra-Process (Collinear)
  { id: 'e1', start: 'cms_reg', end: 'cms_alloc', type: 'intra_process' },
  // Class 2: Out-Degree Fork (cms_alloc uses both workflow and notify)
  { id: 'e2', start: 'cms_alloc', end: 'cms_workflow', type: 'capability_use' },
  { id: 'e3', start: 'cms_alloc', end: 'notify_dispatch', type: 'capability_use' },
  // Class 2: In-Degree Merge (both alloc and assess use notify)
  { id: 'e4', start: 'cms_assess', end: 'notify_dispatch', type: 'capability_use' },
];

const routed = routeMatrixEdges(mockEdges, mockNodes, mockPorts);

// 1. Intra-process edge must be direct horizontal line
const e1Points = routed.find(e => e.id === 'e1').points;
assert.strictEqual(e1Points.length, 2, 'Collinear process edge should have exactly 2 points');
assert.strictEqual(e1Points[0].y, e1Points[1].y, 'Collinear process edge must be strictly horizontal');
assert.strictEqual(e1Points[0].x, 100 + 120 / 2, 'Collinear start X should be source East anchor');
assert.strictEqual(e1Points[1].x, 260 - 120 / 2, 'Collinear end X should be destination West anchor');

// 2. Capability edges must be non-directional (indicated by style or metadata)
const capEdges = routed.filter(e => e.type === 'capability_use');
assert.ok(capEdges.every(e => e.isNonDirectional === true), 'Capability use edges must be flagged as non-directional');

// 3. Out-degree fork: e2 and e3 share the source stem leaving cms_alloc
const e2Points = routed.find(e => e.id === 'e2').points;
const e3Points = routed.find(e => e.id === 'e3').points;
assert.strictEqual(e2Points[0].x, e3Points[0].x, 'e2 and e3 must share source X stem');
assert.strictEqual(e2Points[1].x, e3Points[1].x, 'e2 and e3 must descend together from source');

// 4. In-degree merge: e3 and e4 enter notify_dispatch via the same boundary port
const e4Points = routed.find(e => e.id === 'e4').points;
const lastE3Point = e3Points[e3Points.length - 1];
const lastE4Point = e4Points[e4Points.length - 1];
assert.strictEqual(lastE3Point.x, lastE4Point.x, 'e3 and e4 must merge into the same destination port X');
assert.strictEqual(e3Points[3].x, mockPorts.notify_dispatch.x, 'e3 point 3 must transit through boundary port X');
assert.strictEqual(e4Points[3].x, mockPorts.notify_dispatch.x, 'e4 point 3 must transit through boundary port X');

// 5. Orthogonality check: every segment in routed capability edges must be orthogonal
for (const e of capEdges) {
  for (let i = 0; i < e.points.length - 1; i++) {
    const pA = e.points[i];
    const pB = e.points[i + 1];
    const isOrthogonal = (pA.x === pB.x) || (pA.y === pB.y);
    assert.ok(isOrthogonal, `Segment ${i}->${i + 1} of ${e.id} must be orthogonal (horizontal or vertical)`);
  }
}

// =========================================================================
// Suite 2: Inter-Container Orthogonal Edges & Direction Awareness
// =========================================================================
const interContainerNodes = {
  cms_determ: { id: 'cms_determ', x: 500, y: 100, width: 140, height: 48, containerId: 'CMS', type: 'process' },
  pubrec_reg: { id: 'pubrec_reg', x: 800, y: 350, width: 140, height: 48, containerId: 'PUBREC', type: 'process' },
  consult_feedback: { id: 'consult_feedback', x: 800, y: 350, width: 140, height: 48, containerId: 'CONSULT', type: 'process' },
  cms_assess: { id: 'cms_assess', x: 420, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
  tier0_a: { id: 'tier0_a', x: 200, y: 100, width: 100, height: 40, containerId: 'A' },
  tier0_b: { id: 'tier0_b', x: 600, y: 100, width: 100, height: 40, containerId: 'B' },
};

const interContainerEdges = [
  // Forward explicit
  { id: 'inter1', start: 'cms_determ', end: 'pubrec_reg', type: 'inter_container' },
  // Forward implicit
  { id: 'inter2', start: 'cms_determ', end: 'pubrec_reg' },
  // Reverse (Right-to-Left: src.x > dst.x)
  { id: 'inter_rev', start: 'consult_feedback', end: 'cms_assess', type: 'inter_container' },
  // Same-tier collinear (startY === endY)
  { id: 'inter_same_tier', start: 'tier0_a', end: 'tier0_b', type: 'inter_container' },
];

const routedInter = routeMatrixEdges(interContainerEdges, interContainerNodes, {});

// Forward edges check
for (const id of ['inter1', 'inter2']) {
  const edge = routedInter.find(e => e.id === id);
  assert.strictEqual(edge.points.length, 4, `Inter-container edge ${edge.id} must have 4 orthogonal step points`);
  const [p0, p1, p2, p3] = edge.points;

  assert.strictEqual(p0.x, 500 + 140 / 2, 'p0.x should be East anchor of source');
  assert.strictEqual(p0.y, 100, 'p0.y should be Y center of source');
  assert.strictEqual(p3.x, 800 - 140 / 2, 'p3.x should be West anchor of destination');
  assert.strictEqual(p3.y, 350, 'p3.y should be Y center of destination');

  const expectedMidX = (p0.x + p3.x) / 2;
  assert.strictEqual(p1.x, expectedMidX, 'p1.x should be midX');
  assert.strictEqual(p1.y, p0.y, 'p1.y should match p0.y (horizontal step)');
  assert.strictEqual(p2.x, expectedMidX, 'p2.x should be midX');
  assert.strictEqual(p2.y, p3.y, 'p2.y should match p3.y (vertical step)');
}

// Reverse (right-to-left) check: exits West, enters East
const revEdge = routedInter.find(e => e.id === 'inter_rev');
assert.strictEqual(revEdge.points.length, 4, 'Reverse inter-container edge has 4 points');
assert.strictEqual(revEdge.points[0].x, 800 - 140 / 2, 'Reverse edge must exit West anchor of source');
assert.strictEqual(revEdge.points[0].y, 350);
assert.strictEqual(revEdge.points[3].x, 420 + 120 / 2, 'Reverse edge must enter East anchor of destination');
assert.strictEqual(revEdge.points[3].y, 100);

// Same-tier check: direct collinear 2 points without redundant midpoints
const sameTierEdge = routedInter.find(e => e.id === 'inter_same_tier');
assert.strictEqual(sameTierEdge.points.length, 2, 'Same-tier inter-container edge must be direct collinear 2 points');
assert.strictEqual(sameTierEdge.points[0].x, 200 + 100 / 2, 'Exits East anchor');
assert.strictEqual(sameTierEdge.points[0].y, 100);
assert.strictEqual(sameTierEdge.points[1].x, 600 - 100 / 2, 'Enters West anchor');
assert.strictEqual(sameTierEdge.points[1].y, 100);

// =========================================================================
// Suite 3: Polymorphic Map Lookup (ES6 Map support)
// =========================================================================
const es6NodeMap = new Map(Object.entries(mockNodes));
const es6PortMap = new Map(Object.entries(mockPorts));
const routedES6 = routeMatrixEdges(mockEdges, es6NodeMap, es6PortMap);
assert.strictEqual(routedES6.length, mockEdges.length, 'routeMatrixEdges must support ES6 Map for nodeMap & portMap');
const es6E1 = routedES6.find(e => e.id === 'e1');
assert.strictEqual(es6E1.points.length, 2);
assert.strictEqual(es6E1.points[0].x, e1Points[0].x);
assert.strictEqual(es6E1.points[1].x, e1Points[1].x);

const es6E3 = routedES6.find(e => e.id === 'e3');
assert.strictEqual(es6E3.points.length, 5);
assert.strictEqual(es6E3.points[3].x, mockPorts.notify_dispatch.x);

// =========================================================================
// Suite 4: Degraded & Missing Nodes
// =========================================================================
const degradedEdges = [
  { id: 'deg1', start: 'missing_source', end: 'cms_reg' },
  { id: 'deg2', start: 'cms_reg', end: 'missing_dest' },
  { id: 'deg3', start: 'unknown_src', end: 'unknown_dst' },
  { id: 'deg4', start: 'node_no_coords', end: 'cms_reg' },
  { id: 'deg5', start: 'node_nan_coords', end: 'cms_reg' },
];

const nodesWithMissingCoords = {
  ...mockNodes,
  node_no_coords: { id: 'node_no_coords' }, // x and y undefined
  node_nan_coords: { id: 'node_nan_coords', x: NaN, y: 100 },
};

const routedDegraded = routeMatrixEdges(degradedEdges, nodesWithMissingCoords, mockPorts);
assert.strictEqual(routedDegraded.length, degradedEdges.length, 'All degraded edges must be returned');
for (const e of routedDegraded) {
  assert.deepStrictEqual(e.points, [], `Degraded edge ${e.id} must gracefully have empty points array`);
}

// Default parameters and edge cases without errors
assert.deepStrictEqual(routeMatrixEdges(), [], 'Default call should return empty array');
assert.deepStrictEqual(routeMatrixEdges(null), [], 'Null edges should return empty array');
assert.deepStrictEqual(routeMatrixEdges([]), [], 'Empty edges should return empty array');
assert.deepStrictEqual(routeMatrixEdges([{ id: 'x', start: 'a', end: 'b' }]), [{ id: 'x', start: 'a', end: 'b', points: [] }], 'Missing nodeMap/portMap handled cleanly');
assert.deepStrictEqual(routeMatrixEdges([null, undefined, 123]), [], 'Non-object edge items safely skipped');

// =========================================================================
// Suite 5: Non-Standard & Incomplete Ports Fallback
// =========================================================================
const fallbackEdges = [
  { id: 'fb1', start: 'cms_alloc', end: 'notify_dispatch', type: 'capability_use' },
];

const dstNode = mockNodes.notify_dispatch;
const expectedFallbackPortY = dstNode.y - dstNode.height / 2 - 16;

// 1. Empty port map -> should calculate fallback boundary port
const routedFallback = routeMatrixEdges(fallbackEdges, mockNodes, {});
assert.strictEqual(routedFallback.length, 1);
const fbEdge = routedFallback[0];
assert.strictEqual(fbEdge.points.length, 5, 'Fallback routing should still produce 5 points');
assert.strictEqual(fbEdge.points[3].x, dstNode.x, 'Fallback port X must align with destination X');
assert.strictEqual(fbEdge.points[3].y, expectedFallbackPortY, 'Fallback port Y must sit 16px above destination top');
assert.strictEqual(fbEdge.points[4].y, dstNode.y - dstNode.height / 2, 'Final point connects to capability top');

// 2. Incomplete port map object (e.g. { nodeId: 'notify_dispatch' } with no x/y or NaN)
const incompletePortMap = {
  notify_dispatch: { nodeId: 'notify_dispatch' }, // Missing x and y
};
const routedIncompletePort = routeMatrixEdges(fallbackEdges, mockNodes, incompletePortMap);
assert.strictEqual(routedIncompletePort.length, 1);
const incEdge = routedIncompletePort[0];
assert.strictEqual(incEdge.points.length, 5);
assert.ok(Number.isFinite(incEdge.points[3].x), 'Port X must be a finite number, never NaN');
assert.ok(Number.isFinite(incEdge.points[3].y), 'Port Y must be a finite number, never NaN');
assert.strictEqual(incEdge.points[3].x, dstNode.x);
assert.strictEqual(incEdge.points[3].y, expectedFallbackPortY);

// =========================================================================
// Suite 6: Inferred Edge Types (auto-classification)
// =========================================================================
const untypedEdges = [
  // Same container, both process -> intra_process
  { id: 'untyped_proc', start: 'cms_reg', end: 'cms_alloc' },
  // Target is capability -> capability_use
  { id: 'untyped_cap', start: 'cms_alloc', end: 'cms_workflow' },
];

const routedUntyped = routeMatrixEdges(untypedEdges, mockNodes, mockPorts);
const procRouted = routedUntyped.find(e => e.id === 'untyped_proc');
const capRouted = routedUntyped.find(e => e.id === 'untyped_cap');

assert.strictEqual(procRouted.points.length, 2, 'Untyped process edge inferred as collinear intra-process');
assert.strictEqual(procRouted.points[0].y, procRouted.points[1].y, 'Untyped process edge is horizontal');
assert.strictEqual(capRouted.isNonDirectional, true, 'Untyped capability edge inferred as capability_use (non-directional)');
assert.strictEqual(capRouted.points.length, 5, 'Untyped capability edge has 5 confluent routing points');

// =========================================================================
// Suite 7: Spatial Corridor Lane Independence
// =========================================================================
{
  const parallelEdges = [
    { id: 'edge_bypass_1', start: 'cms_reg', end: 'pubrec_reg', type: 'inter_container' },
    { id: 'edge_bypass_2', start: 'cms_alloc', end: 'pubrec_reg', type: 'inter_container' },
  ];
  const testNodes = {
    cms_reg: { id: 'cms_reg', x: 200, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    cms_alloc: { id: 'cms_alloc', x: 360, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    pubrec_reg: { id: 'pubrec_reg', x: 800, y: 100, width: 120, height: 48, containerId: 'PUBREC', type: 'process' },
    // Intermediate obstacle node to force bypass through highway
    cms_determ: { id: 'cms_determ', x: 550, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    CMS: { id: 'CMS', isGroup: true, x: 375, y: 200, width: 600, height: 350, role: 'core', tier: 0 },
    PUBREC: { id: 'PUBREC', isGroup: true, x: 800, y: 200, width: 300, height: 350, role: 'core', tier: 0 },
    CONSULT: { id: 'CONSULT', isGroup: true, x: 500, y: 600, width: 300, height: 250, role: 'branch', tier: 1 },
  };

  const routedParallel = routeMatrixEdges(parallelEdges, testNodes, {});
  assert.strictEqual(routedParallel.length, 2);
  const p1 = routedParallel.find(e => e.id === 'edge_bypass_1').points;
  const p2 = routedParallel.find(e => e.id === 'edge_bypass_2').points;

  // Both should be routed via NorthHighway (points have 4 waypoints)
  assert.ok(p1.length >= 4, 'Bypass 1 must use highway');
  assert.ok(p2.length >= 4, 'Bypass 2 must use highway');
  // Their horizontal highway Y segments must NOT be identical!
  const highwayY1 = p1[1].y;
  const highwayY2 = p2[1].y;
  assert.notStrictEqual(highwayY1, highwayY2, 'Parallel highway edges must be assigned distinct parallel tracks, not stacked');
  assert.ok(Math.abs(highwayY1 - highwayY2) >= 14, 'Highway lanes must have at least 14px daylight spacing');

  // Also verify that parallel edges missing explicit 'id' synthesize keys and allocate distinct lanes
  const unkeyedEdges = [
    { start: 'cms_reg', end: 'pubrec_reg', type: 'inter_container' },
    { start: 'cms_alloc', end: 'pubrec_reg', type: 'inter_container' },
  ];
  const routedUnkeyed = routeMatrixEdges(unkeyedEdges, testNodes, {});
  assert.strictEqual(routedUnkeyed.length, 2);
  const up1 = routedUnkeyed[0].points;
  const up2 = routedUnkeyed[1].points;
  assert.notStrictEqual(up1[1].y, up2[1].y, 'Unkeyed parallel edges must also receive distinct parallel tracks');
}

// =========================================================================
// Suite 8: createDiagramCorridors Defensive Inputs & Robustness
// =========================================================================
{
  // 1. Empty and null container calls
  const emptyC = createDiagramCorridors();
  assert.ok(emptyC, 'createDiagramCorridors() should return object');
  assert.strictEqual(emptyC.hasTiers, false);
  assert.ok(Number.isFinite(emptyC.northHighwayCenterY));

  // 2. Contains null/falsy/non-object items
  const dirtyC = createDiagramCorridors([null, undefined, { id: 'CMS', tier: 0, x: 200, y: 100, width: 200, height: 100 }]);
  assert.ok(Number.isFinite(dirtyC.tier0Top));
  assert.ok(Number.isFinite(dirtyC.northHighwayCenterY));

  // 3. Unpositioned containers with NaN
  const nanC = createDiagramCorridors([
    { id: 'CMS', tier: 0, x: NaN, y: 100 },
    { id: 'PUBREC', tier: 0, x: 500, y: 100, width: 200, height: 100 },
  ]);
  assert.ok(Number.isFinite(nanC.minContainerX), 'minContainerX must be finite even when some containers have NaN');
  assert.ok(Number.isFinite(nanC.westGutterCenterX));
}

// =========================================================================
// Suite 9: Capability Uses InterRow & Central Aisle Routing
// =========================================================================
{
  const capNodes = {
    // Process steps
    cms_alloc: { id: 'cms_alloc', x: 260, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    cms_assess: { id: 'cms_assess', x: 420, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    // Row 0 Capability
    cms_wf: { id: 'cms_wf', x: 200, y: 300, width: 120, height: 44, containerId: 'CMS', type: 'capability', row: 0, col: 0 },
    // Row 1 Capability (sitting underneath cms_wf!)
    cms_rules: { id: 'cms_rules', x: 200, y: 360, width: 120, height: 44, containerId: 'CMS', type: 'capability', row: 1, col: 0 },
    // Container and Subgraph
    CMS: { id: 'CMS', isGroup: true, x: 350, y: 250, width: 500, height: 400, role: 'core', tier: 0 },
    CMS_PROC: { id: 'CMS_PROC', isGroup: true, x: 350, y: 100, width: 450, height: 60 },
    CMS_CAP: { id: 'CMS_CAP', isGroup: true, x: 350, y: 330, width: 450, height: 180 },
    CMS_CAP_DOM: { id: 'CMS_CAP_DOM', isGroup: true, x: 220, y: 330, width: 200, height: 180 },
  };

  const capPorts = {
    cms_wf: { x: 200, y: 250, nodeId: 'cms_wf', entryType: 'top' },
    cms_rules: { x: 200, y: 250, nodeId: 'cms_rules', entryType: 'aisle', aisleX: 280, targetX: 260, subgraphId: 'CMS_CAP_DOM' },
  };

  const capEdges = [
    { id: 'c_edge1', start: 'cms_alloc', end: 'cms_wf', type: 'capability_use' },
    { id: 'c_edge2', start: 'cms_alloc', end: 'cms_rules', type: 'capability_use' },
    { id: 'c_edge3', start: 'cms_assess', end: 'cms_wf', type: 'capability_use' },
  ];

  const routed = routeMatrixEdges(capEdges, capNodes, capPorts);

  // 1. Shared out-degree departure stem for cms_alloc
  const e1 = routed.find(e => e.id === 'c_edge1');
  const e2 = routed.find(e => e.id === 'c_edge2');
  assert.strictEqual(e1.points[0].x, e2.points[0].x, 'e1 and e2 must share source departure stem');
  assert.strictEqual(e1.points[1].x, e2.points[1].x);
  assert.strictEqual(e1.points[1].y, e2.points[1].y, 'Forking edges e1 and e2 must share the same InterRow Y track');

  // 2. Shared in-degree destination merge for cms_wf (e1 and e3)
  const e3 = routed.find(e => e.id === 'c_edge3');
  const lastE1 = e1.points[e1.points.length - 1];
  const lastE3 = e3.points[e3.points.length - 1];
  assert.strictEqual(lastE1.x, lastE3.x, 'e1 and e3 must enter same destination anchor');

  // 3. Central aisle routing for row 1+ capability node (e2)
  // Must route through aisleX = 280, not through the center of cms_wf (x = 200)
  const aislePoint = e2.points.find(p => p.x === 280);
  assert.ok(aislePoint, 'e2 must transit through central aisle (aisleX = 280) to avoid piercing Row 0 node');

  // 4. InterRow lane assignment: e1 and e3 have distinct sources, so if their spans overlap they must have distinct Y tracks
  // e1 start: 260, end: 200 (span [200, 260])
  // e3 start: 420, end: 200 (span [200, 420]) -> Overlaps [200, 260]!
  assert.notStrictEqual(e1.points[1].y, e3.points[1].y, 'e1 and e3 must receive distinct InterRow Y tracks');
  assert.strictEqual(Math.abs(e1.points[1].y - e3.points[1].y), 16, 'InterRow tracks must maintain 16px pitch spacing');
  assert.strictEqual(e1.isNonDirectional, true);
  assert.strictEqual(e2.isNonDirectional, true);
  assert.strictEqual(e3.isNonDirectional, true);
}

// =========================================================================
// Suite 10: Cross-Tier & External Flows via Elastic Gutters
// =========================================================================
{
  const testNodes = {
    // External actors
    ext_public: { id: 'ext_public', x: 50, y: 100, width: 80, height: 40, type: 'actor' },
    ext_consultees: { id: 'ext_consultees', x: 50, y: 200, width: 80, height: 40, type: 'actor' },
    // Tier 0 Core CMS
    cms_alloc: { id: 'cms_alloc', x: 400, y: 150, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    cms_assess: { id: 'cms_assess', x: 560, y: 150, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    // Tier 1 Branches
    consult_public: { id: 'consult_public', x: 380, y: 550, width: 120, height: 48, containerId: 'CONSULT', type: 'process' },
    consult_statutory: { id: 'consult_statutory', x: 540, y: 550, width: 120, height: 48, containerId: 'CONSULT', type: 'process' },
    // Containers
    PORTAL: { id: 'PORTAL', isGroup: true, x: 200, y: 200, width: 200, height: 300, role: 'core', tier: 0 },
    CMS: { id: 'CMS', isGroup: true, x: 500, y: 200, width: 350, height: 300, role: 'core', tier: 0 },
    CONSULT: { id: 'CONSULT', isGroup: true, x: 460, y: 550, width: 350, height: 250, role: 'branch', tier: 1 },
  };

  const crossTierEdges = [
    // External -> Tier 1
    { id: 'ext_e1', start: 'ext_public', end: 'consult_public', type: 'inter_container' },
    { id: 'ext_e2', start: 'ext_consultees', end: 'consult_statutory', type: 'inter_container' },
    // Tier 1 -> Tier 0 (consultations return to cms_assess)
    { id: 'ret_e1', start: 'consult_public', end: 'cms_assess', type: 'inter_container' },
    { id: 'ret_e2', start: 'consult_statutory', end: 'cms_assess', type: 'inter_container' },
  ];

  const routed = routeMatrixEdges(crossTierEdges, testNodes, {});

  // 1. External edges must use WestGutter down to InterTier highway
  const ee1 = routed.find(e => e.id === 'ext_e1');
  const ee2 = routed.find(e => e.id === 'ext_e2');
  assert.ok(ee1.points.length >= 4, 'ext_e1 has at least 4 waypoints');
  assert.ok(ee2.points.length >= 4, 'ext_e2 has at least 4 waypoints');

  // Parallel segments in WestGutter must have distinct X coordinates (or share track if disjoint)
  const ee1GutterX = ee1.points[1].x;
  const ee2GutterX = ee2.points[1].x;
  assert.notStrictEqual(ee1GutterX, ee2GutterX, 'External flows sharing WestGutter longitudinally must be on parallel tracks');
  assert.ok(Math.abs(ee1GutterX - ee2GutterX) >= 14, 'WestGutter lanes must have >= 14px pitch');

  // 2. Consultation return edges entering cms_assess share destination merge track!
  const re1 = routed.find(e => e.id === 'ret_e1');
  const re2 = routed.find(e => e.id === 'ret_e2');
  assert.strictEqual(re1.points[1].y, re2.points[1].y, 'Consultation return edges must share the exact same InterTier highway Y track');
  const lastRe1 = re1.points[re1.points.length - 1];
  const lastRe2 = re2.points[re2.points.length - 1];
  assert.strictEqual(lastRe1.x, lastRe2.x, 'Consultation return edges must merge into same destination anchor on cms_assess');
}

// =========================================================================
// Suite 11: Orthogonal Bridge Hops & SVG Path Generation
// =========================================================================
{
  // 1. Forward horizontal edge crossing two vertical edges
  const edgeForward = {
    id: 'e_fwd',
    start: 'n1',
    end: 'n2',
    points: [{ x: 50, y: 100 }, { x: 250, y: 100 }, { x: 250, y: 200 }],
  };
  const otherEdges = [
    { id: 'v1', points: [{ x: 100, y: 50 }, { x: 100, y: 150 }] },
    { id: 'v2', points: [{ x: 180, y: 60 }, { x: 180, y: 140 }] },
  ];

  const vertSegs = extractVerticalSegments(otherEdges);
  assert.strictEqual(vertSegs.length, 2, 'Must extract 2 vertical segments');
  assert.strictEqual(vertSegs[0].x, 100);
  assert.strictEqual(vertSegs[1].x, 180);

  const pathFwd = buildOrthogonalPathWithHops(edgeForward, vertSegs, { hopRadius: 5 });
  // Must contain two clockwise arc hops (sweep 1)
  assert.ok(pathFwd.includes('L 95 100 A 5 5 0 0 1 105 100'), 'Must contain forward arc hop over x=100');
  assert.ok(pathFwd.includes('L 175 100 A 5 5 0 0 1 185 100'), 'Must contain forward arc hop over x=180');
  assert.ok(pathFwd.endsWith('L 250 100 L 250 200'), 'Must terminate with orthogonal lines');

  // 2. Reverse horizontal edge crossing a vertical edge
  const edgeRev = {
    id: 'e_rev',
    start: 'n3',
    end: 'n4',
    points: [{ x: 250, y: 100 }, { x: 50, y: 100 }],
  };
  const pathRev = buildOrthogonalPathWithHops(edgeRev, vertSegs, { hopRadius: 5 });
  // Must contain counter-clockwise arc hops (sweep 0) traveling right to left
  assert.ok(pathRev.includes('L 185 100 A 5 5 0 0 0 175 100'), 'Must contain reverse arc hop over x=180');
  assert.ok(pathRev.includes('L 105 100 A 5 5 0 0 0 95 100'), 'Must contain reverse arc hop over x=100');

  // 3. No spurious hops when crossing is outside interior range (within endMargin of 8px)
  const edgeNearEnd = {
    id: 'e_near',
    points: [{ x: 96, y: 100 }, { x: 200, y: 100 }],
  };
  const pathNear = buildOrthogonalPathWithHops(edgeNearEnd, vertSegs, { hopRadius: 5, endMargin: 8 });
  // x=100 is at 100 - 96 = 4px from start, so < 8px endMargin -> should NOT hop over x=100!
  assert.ok(!pathNear.includes('A 5 5 0 0 1 105 100'), 'Must not hop when crossing is too close to start/end point');

  // 4. Mock SVG DOM element updating via applyOrthogonalHops
  const mockPathElem = {
    id: 'svg-L_n1_n2_0',
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
  };
  const mockSvg = {
    querySelectorAll(selector) {
      if (selector.includes('path')) return [mockPathElem];
      return [];
    },
    querySelector(selector) {
      if (selector === 'path#e_fwd') return mockPathElem;
      return null;
    },
  };
  const mockLayout = {
    edges: [edgeForward, ...otherEdges],
  };
  const hopResult = applyOrthogonalHops(mockSvg, mockLayout);
  assert.strictEqual(hopResult.updatedCount, 1, 'Must update 1 mock SVG path');
  assert.strictEqual(mockPathElem.attributes['d'], pathFwd, 'SVG path d attribute must match computed orthogonal hop path');
  assert.strictEqual(mockPathElem.attributes['stroke-linejoin'], 'round');
}

// =========================================================================
// Suite 11: Multi-Row Top Entry, Trunk Deduplication, and Arrow Stripping
// =========================================================================
{
  // 1. Multi-Row Capability North Top Entry
  const testCapNodes = {
    proc_alloc: { id: 'proc_alloc', x: 300, y: 100, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    cap_row0: { id: 'cap_row0', x: 200, y: 300, width: 120, height: 44, containerId: 'CMS', type: 'capability', row: 0, col: 0 },
    cap_row1: { id: 'cap_row1', x: 200, y: 380, width: 120, height: 44, containerId: 'CMS', type: 'capability', row: 1, col: 0 },
    CMS: { id: 'CMS', isGroup: true, x: 300, y: 250, width: 400, height: 400, role: 'core', tier: 0 },
  };
  const testCapPorts = {
    cap_row0: { x: 200, y: 250, nodeId: 'cap_row0', entryType: 'top', targetX: 200 },
    cap_row1: { x: 200, y: 250, nodeId: 'cap_row1', entryType: 'aisle', aisleX: 280, targetX: 200, intraRowGapY: 340, subgraphId: 'CMS_CAP_DOM' },
  };
  const capEdges = [
    { id: 'edge_to_row1', start: 'proc_alloc', end: 'cap_row1', type: 'capability_use' },
  ];
  const routed = routeMatrixEdges(capEdges, testCapNodes, testCapPorts);
  assert.strictEqual(routed.length, 1);
  const rPts = routed[0].points;
  const lastPt = rPts[rPts.length - 1];
  const prevPt = rPts[rPts.length - 2];

  // Must enter North top center: x = dst.x (200), y = dst.y - dstH/2 (380 - 22 = 358)
  assert.strictEqual(lastPt.x, 200, 'Destination point X must align with card horizontal center');
  assert.strictEqual(lastPt.y, 358, 'Destination point Y must be top edge of row 1 card');
  assert.strictEqual(prevPt.x, 200, 'Preceding point must align horizontally with card center');
  assert.strictEqual(prevPt.y, 340, 'Preceding point must be at intra-row gap Y');

  // 2. Trunk & Tap Deduplication
  const branchEdges = [
    {
      id: 'branch1',
      start: 'node_src',
      end: 'node_dst1',
      points: [{ x: 500, y: 100 }, { x: 500, y: 200 }, { x: 600, y: 200 }, { x: 600, y: 300 }],
    },
    {
      id: 'branch2',
      start: 'node_src',
      end: 'node_dst2',
      points: [{ x: 500, y: 100 }, { x: 500, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 300 }],
    },
  ];
  const dedupMap = deduplicateTrunksAndTaps(branchEdges);
  const pts1 = dedupMap.get('branch1');
  const pts2 = dedupMap.get('branch2');
  assert.ok(pts1 && pts2);

  // Exactly one edge draws the stem from (500, 100) to (500, 200); the other starts at (500, 200)
  const startsAtTop = (pts1[0].y === 100 ? 1 : 0) + (pts2[0].y === 100 ? 1 : 0);
  const startsAtTap = (pts1[0].y === 200 ? 1 : 0) + (pts2[0].y === 200 ? 1 : 0);
  assert.strictEqual(startsAtTop, 1, 'Exactly one edge must carry the vertical stem from top pin');
  assert.strictEqual(startsAtTap, 1, 'The other edge must tap off at the corridor Y');

  // 3. Arrow Marker Stripping for capability uses
  const mockCapPath = {
    id: 'svg_cap_use',
    attributes: { 'marker-end': 'url(#flowchart-pointEnd)', 'marker-start': 'url(#flowchart-pointStart)' },
    parentElement: {
      attributes: { 'marker-end': 'url(#flowchart-pointEnd)' },
      removeAttribute(k) { delete this.attributes[k]; },
    },
    closest() { return this.parentElement; },
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this.attributes[k]; },
  };
  const mockCapSvg = {
    querySelectorAll() { return [mockCapPath]; },
    querySelector() { return mockCapPath; },
  };
  const mockCapLayout = {
    edges: [{ id: 'svg_cap_use', start: 'p1', end: 'c1', type: 'capability_use', isNonDirectional: true, points: [{ x: 10, y: 10 }, { x: 20, y: 20 }] }],
  };
  applyOrthogonalHops(mockCapSvg, mockCapLayout);
  assert.strictEqual(mockCapPath.attributes['marker-end'], undefined, 'marker-end must be stripped for capability edges');
  assert.strictEqual(mockCapPath.attributes['marker-start'], undefined, 'marker-start must be stripped for capability edges');
  assert.strictEqual(mockCapPath.parentElement.attributes['marker-end'], undefined, 'Parent group marker-end must be stripped');

  // 4. Departure Arrowhead Twin Cloning and Mid-Corridor Tap Exclusion
  const mockDefs = {
    children: [],
    querySelector(sel) {
      if (sel.includes('pointEnd-margin')) {
        return this.children.find(c => c.id.includes('pointEnd-margin')) || null;
      }
      const matchId = sel.replace(/^#/, '');
      return this.children.find(c => c.id === matchId || (c.getAttribute && c.getAttribute('id') === matchId)) || null;
    },
    appendChild(node) { this.children.push(node); node.parentElement = this; },
  };
  const mockArrivalMarker = {
    id: 'test_diag_flowchart-v2-pointEnd-margin',
    attributes: {
      id: 'test_diag_flowchart-v2-pointEnd-margin',
      refX: '11.5',
      refY: '7',
      markerWidth: '10.5',
      markerHeight: '14',
    },
    getAttribute(k) { return this.attributes[k]; },
    setAttribute(k, v) { this.attributes[k] = v; },
    cloneNode(deep) {
      return {
        id: this.id,
        attributes: { ...this.attributes },
        getAttribute(k) { return this.attributes[k]; },
        setAttribute(k, v) { this.attributes[k] = v; },
      };
    },
  };
  mockDefs.appendChild(mockArrivalMarker);

  const mockCarrierPath = {
    id: 'svg_carrier',
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this.attributes[k]; },
  };
  const mockTapPath = {
    id: 'svg_tap',
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this.attributes[k]; },
  };

  const mockWorkflowSvg = {
    querySelector(sel) {
      if (sel === 'defs') return mockDefs;
      if (sel.includes('pointEnd')) return mockArrivalMarker;
      if (sel === 'path#e_carrier') return mockCarrierPath;
      if (sel === 'path#e_tap') return mockTapPath;
      return null;
    },
    querySelectorAll(sel) {
      if (sel.includes('path')) return [mockCarrierPath, mockTapPath];
      return [];
    },
  };

  const mockWorkflowLayout = {
    edges: [
      {
        id: 'e_carrier',
        start: 'node_src',
        end: 'node_dst1',
        type: 'primary',
        points: [{ x: 500, y: 100 }, { x: 500, y: 200 }, { x: 600, y: 200 }, { x: 600, y: 300 }],
      },
      {
        id: 'e_tap',
        start: 'node_src',
        end: 'node_dst2',
        type: 'primary',
        points: [{ x: 500, y: 100 }, { x: 500, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 300 }],
      },
    ],
  };

  applyOrthogonalHops(mockWorkflowSvg, mockWorkflowLayout);

  const clonedMarker = mockDefs.querySelector('#test_diag_departure_arrow_exact');
  assert.ok(clonedMarker, 'Departure marker must be cloned into defs');
  assert.strictEqual(clonedMarker.getAttribute('refX'), '0', 'Departure marker must have refX="0"');
  assert.ok(mockCarrierPath.attributes['marker-start'], 'Carrier path must have marker-start');
  assert.strictEqual(mockCarrierPath.attributes['marker-start'], 'url(#test_diag_departure_arrow_exact)');
  assert.strictEqual(mockTapPath.attributes['marker-start'], undefined, 'Tap path starting mid-corridor must NOT have marker-start');
}

// =========================================================================
// Suite 12: Facing Process Row Inter-Tier Workflow Routing
// =========================================================================
{
  const testNodes = {
    // Core CMS: process step at bottom of Tier 0 (y = 350)
    cms_alloc: { id: 'cms_alloc', x: 400, y: 350, width: 120, height: 48, containerId: 'CMS', type: 'process' },
    CMS: { id: 'CMS', isGroup: true, x: 500, y: 200, width: 350, height: 400, role: 'core', tier: 0 },
    // Branch CONSULT: process step at top of Tier 1 (y = 550)
    consult_statutory: { id: 'consult_statutory', x: 450, y: 550, width: 120, height: 48, containerId: 'CONSULT', type: 'process' },
    CONSULT: { id: 'CONSULT', isGroup: true, x: 450, y: 650, width: 350, height: 300, role: 'branch', tier: 1 },
  };
  const edges = [
    { id: 'cross_tier_flow', start: 'cms_alloc', end: 'consult_statutory', type: 'inter_container' },
  ];

  const routed = routeMatrixEdges(edges, testNodes, {});
  const e = routed.find(e => e.id === 'cross_tier_flow');
  assert.ok(e, 'Edge must be routed');
  // Must route directly through InterTier highway (y between 374 and 526) with vertical drop
  const pStart = e.points[0];
  const pEnd = e.points[e.points.length - 1];
  assert.strictEqual(pStart.y, 350 + 24, 'Exits South of cms_alloc directly into InterTier gutter');
  assert.strictEqual(pEnd.y, 550 - 24, 'Enters North of consult_statutory directly from InterTier gutter');
  // Must have no side-gutter points (x coordinates remain between 390 and 460)
  for (const pt of e.points) {
    assert.ok(pt.x >= 390 && pt.x <= 460, `Edge must not detour through lateral container gutters: pt.x=${pt.x}`);
  }
}

// =========================================================================
// Suite 13: Directional Curved Sweeps & Dual-Coded Accessibility
// =========================================================================
{
  // 1. Orthogonal Path with Directional Quadratic Fillets
  const edgeTurn = {
    id: 'e_turn',
    points: [{ x: 50, y: 100 }, { x: 250, y: 100 }, { x: 250, y: 200 }],
  };
  const vertSegs = [{ x: 150, minY: 50, maxY: 150, edgeId: 'v1' }];

  // Call with cornerFillet: 10
  const pathFillet = buildOrthogonalPathWithHops(edgeTurn, vertSegs, { hopRadius: 5, cornerFillet: 10 });

  // Must contain bridge hop on straight segment over x=150
  assert.ok(pathFillet.includes('L 145 100 A 5 5 0 0 1 155 100'), 'Must contain bridge hop on straight horizontal segment');

  // Must contain directional quadratic fillet at the turn (250, 100)
  // Departing from (240, 100) around corner (250, 100) to (250, 110)
  assert.ok(pathFillet.includes('L 240 100 Q 250 100 250 110 L 250 200'), 'Must contain directional quadratic fillet at 90-degree turn');

  // 2. Backward compatibility with sharp corners when cornerFillet is 0
  const pathSharp = buildOrthogonalPathWithHops(edgeTurn, vertSegs, { hopRadius: 5, cornerFillet: 0 });
  assert.ok(!pathSharp.includes('Q'), 'Sharp corners must not contain quadratic bezier curves');
  assert.ok(pathSharp.includes('L 250 100 L 250 200'), 'Must retain pure orthogonal sharp corner');

  // 3. Dual-Coded Styling in applyOrthogonalHops
  const mockPathWorkflow = {
    id: 'svg-L_cms_alloc_cms_assess_0',
    attributes: {},
    style: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k]; },
    removeAttribute(k) { delete this.attributes[k]; },
  };
  const mockPathCapUse = {
    id: 'svg-L_cms_alloc_cms_wf_0',
    attributes: {},
    style: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k]; },
    removeAttribute(k) { delete this.attributes[k]; },
  };
  const mockSvg = {
    querySelectorAll(selector) {
      if (selector.includes('path')) return [mockPathWorkflow, mockPathCapUse];
      return [];
    },
    querySelector(selector) {
      if (selector === 'path#e_wf') return mockPathWorkflow;
      if (selector === 'path#e_cap') return mockPathCapUse;
      return null;
    },
  };
  const mockLayout = {
    edges: [
      { id: 'e_wf', start: 'cms_alloc', end: 'cms_assess', type: 'intra_process', points: [{ x: 100, y: 100 }, { x: 200, y: 100 }] },
      { id: 'e_cap', start: 'cms_alloc', end: 'cms_wf', type: 'capability_use', isNonDirectional: true, points: [{ x: 100, y: 100 }, { x: 100, y: 200 }] },
    ],
  };

  const styleResult = applyOrthogonalHops(mockSvg, mockLayout, { cornerFillet: 10 });
  assert.strictEqual(styleResult.updatedCount, 2);

  // Workflow edge must be 2px thick, solid, #0b0c0c (GDS Black)
  assert.strictEqual(mockPathWorkflow.style.strokeWidth, '2px', 'Workflow edge must have 2px stroke width');
  assert.strictEqual(mockPathWorkflow.style.stroke, '#0b0c0c', 'Workflow edge must have #0b0c0c stroke');
  assert.strictEqual(mockPathWorkflow.style.strokeDasharray, 'none', 'Workflow edge must be solid');

  // Capability use edge must be 1.5px thick, dashed '4 3', #505a5f
  assert.strictEqual(mockPathCapUse.style.strokeWidth, '1.5px', 'Capability edge must have 1.5px stroke width');
  assert.strictEqual(mockPathCapUse.style.stroke, '#505a5f', 'Capability edge must have #505a5f stroke');
  assert.strictEqual(mockPathCapUse.style.strokeDasharray, '4 3', 'Capability edge must be dashed');

  // 4. Ban cross-type confluence
  const laneMgr = new CorridorLaneManager({ direction: 'horizontal' });
  laneMgr.registerSegment({ id: 'seg_wf', start: 100, end: 200, srcId: 'nodeX', isFork: true, edgeType: 'intra_process' });
  laneMgr.registerSegment({ id: 'seg_cap', start: 100, end: 250, srcId: 'nodeX', isFork: true, edgeType: 'capability_use' });
  laneMgr.solveTracks();
  assert.strictEqual(laneMgr.getTrackCount(), 2, 'Temporal edge and capability use edge must NEVER share a confluence track');
  assert.notStrictEqual(laneMgr.getTrackIndex('seg_wf'), laneMgr.getTrackIndex('seg_cap'));
}

// =========================================================================
// Suite 14: Perimeter Envelope Edge Routing
// =========================================================================
{
  const testNodes = {
    // West perimeter
    INGRESS_REF_applicant: { id: 'INGRESS_REF_applicant', x: 100, y: 150, width: 140, height: 44, containerId: 'INGRESS_REF' },
    // Core Tier 0
    portal_intake: { id: 'portal_intake', x: 300, y: 150, width: 140, height: 48, containerId: 'PORTAL', type: 'process' },
    CMS_gis: { id: 'CMS_gis', x: 700, y: 220, width: 140, height: 44, containerId: 'CMS', type: 'capability' },
    cms_assess: { id: 'cms_assess', x: 700, y: 150, width: 140, height: 48, containerId: 'CMS', type: 'process' },
    // North perimeter
    CONSULT_REF_public: { id: 'CONSULT_REF_public', x: 600, y: -260, width: 140, height: 44, containerId: 'CONSULT_REF' },
    mapping: { id: 'mapping', x: 700, y: -260, width: 140, height: 44, containerId: 'CONSULT_REF' },
    consultees: { id: 'consultees', x: 650, y: -260, width: 140, height: 44, containerId: 'CONSULT_REF' },
    // Branch Tier 1
    consult_public: { id: 'consult_public', x: 550, y: 600, width: 140, height: 48, containerId: 'CONSULT', type: 'process' },
    consult_statutory: { id: 'consult_statutory', x: 650, y: 600, width: 140, height: 48, containerId: 'CONSULT', type: 'process' },
    // Core Tier 0 (PUBREC)
    pubrec_register: { id: 'pubrec_register', x: 1200, y: 150, width: 140, height: 48, containerId: 'PUBREC', type: 'process' },
    pubrec_data: { id: 'pubrec_data', x: 1200, y: 220, width: 140, height: 44, containerId: 'PUBREC' },
    // East perimeter
    EGRESS_REF_applicant: { id: 'EGRESS_REF_applicant', x: 1400, y: 150, width: 140, height: 44, containerId: 'EGRESS_REF' },
    opendata: { id: 'opendata', x: 1400, y: 220, width: 140, height: 44, containerId: 'EGRESS_REF' },

    // Containers
    PORTAL: { id: 'PORTAL', isGroup: true, x: 350, y: 185, width: 300, height: 250, role: 'core', tier: 0 },
    CMS: { id: 'CMS', isGroup: true, x: 750, y: 185, width: 400, height: 250, role: 'core', tier: 0 },
    PUBREC: { id: 'PUBREC', isGroup: true, x: 1200, y: 185, width: 300, height: 250, role: 'core', tier: 0 },
    CONSULT: { id: 'CONSULT', isGroup: true, x: 600, y: 600, width: 350, height: 250, role: 'branch', tier: 1 },
    INGRESS_REF: { id: 'INGRESS_REF', isGroup: true, x: 100, y: 185, width: 200, height: 250, role: 'perimeter', position: 'west' },
    CONSULT_REF: { id: 'CONSULT_REF', isGroup: true, x: 750, y: -260, width: 400, height: 140, role: 'perimeter', position: 'north' },
    EGRESS_REF: { id: 'EGRESS_REF', isGroup: true, x: 1400, y: 185, width: 200, height: 250, role: 'perimeter', position: 'east' },
  };

  const edges = [
    { id: 'e_ing', start: 'INGRESS_REF_applicant', end: 'portal_intake', type: 'primary' },
    { id: 'e_egr1', start: 'pubrec_register', end: 'EGRESS_REF_applicant', type: 'primary' },
    { id: 'e_egr2', start: 'pubrec_data', end: 'opendata', type: 'external' },
    { id: 'e_north_ref', start: 'mapping', end: 'CMS_gis', type: 'external' },
    { id: 'e_north_cons', start: 'CONSULT_REF_public', end: 'consult_public', type: 'primary' },
    { id: 'e_north_cons2', start: 'consultees', end: 'consult_statutory', type: 'primary' },
  ];

  const routed = routeMatrixEdges(edges, testNodes, {});

  // 1. Ingress edge: stub length <= 60px between bounds
  const eIng = routed.find(e => e.id === 'e_ing');
  assert.ok(eIng, 'e_ing must be routed');
  const p0_ing = eIng.points[0];
  const pN_ing = eIng.points[eIng.points.length - 1];
  assert.strictEqual(p0_ing.x, 100 + 140 / 2, 'e_ing starts at East anchor of INGRESS_REF_applicant');
  assert.strictEqual(pN_ing.x, 300 - 140 / 2, 'e_ing ends at West anchor of portal_intake');
  const stubLength_ing = Math.abs(pN_ing.x - p0_ing.x);
  assert.ok(stubLength_ing <= 60, `e_ing stub length must be <= 60px between bounds, got ${stubLength_ing}px`);

  // 2. Egress edges: stub length <= 60px between bounds
  const eEgr1 = routed.find(e => e.id === 'e_egr1');
  const eEgr2 = routed.find(e => e.id === 'e_egr2');
  assert.ok(eEgr1 && eEgr2, 'e_egr1 and e_egr2 must be routed');
  const stubLength_egr1 = Math.abs(eEgr1.points[eEgr1.points.length - 1].x - eEgr1.points[0].x);
  const stubLength_egr2 = Math.abs(eEgr2.points[eEgr2.points.length - 1].x - eEgr2.points[0].x);
  assert.ok(stubLength_egr1 <= 60, `e_egr1 stub length must be <= 60px between bounds, got ${stubLength_egr1}px`);
  assert.ok(stubLength_egr2 <= 60, `e_egr2 stub length must be <= 60px between bounds, got ${stubLength_egr2}px`);
  assert.strictEqual(eEgr1.points[0].x, 1200 + 140 / 2);
  assert.strictEqual(eEgr1.points[eEgr1.points.length - 1].x, 1400 - 140 / 2);
  assert.strictEqual(eEgr2.points[0].x, 1200 + 140 / 2);
  assert.strictEqual(eEgr2.points[eEgr2.points.length - 1].x, 1400 - 140 / 2);

  // 3. North reference edge: direct vertical drop with 0 horizontal detour (p0.x === p1.x)
  const eNorthRef = routed.find(e => e.id === 'e_north_ref');
  assert.ok(eNorthRef, 'e_north_ref must be routed');
  assert.strictEqual(eNorthRef.points.length, 2, 'e_north_ref must be direct 2-point vertical drop');
  assert.strictEqual(eNorthRef.points[0].x, eNorthRef.points[1].x, 'e_north_ref p0.x === p1.x (0 horizontal detour)');
  assert.strictEqual(eNorthRef.points[0].x, 700);
  assert.strictEqual(eNorthRef.points[0].y, -260 + 44 / 2, 'mapping bottom anchor');
  assert.strictEqual(eNorthRef.points[1].y, 220 - 44 / 2, 'CMS_gis top anchor');

  // 4. North consultation edge: drops vertically through gutter between PORTAL and CMS
  const eNorthCons = routed.find(e => e.id === 'e_north_cons');
  const eNorthCons2 = routed.find(e => e.id === 'e_north_cons2');
  assert.ok(eNorthCons && eNorthCons2, 'e_north_cons and e_north_cons2 must be routed');
  const pStartCons = eNorthCons.points[0];
  const pEndCons = eNorthCons.points[eNorthCons.points.length - 1];
  assert.strictEqual(pStartCons.y, -260 + 44 / 2, 'Depart bottom of CONSULT_REF_public');
  assert.strictEqual(pEndCons.x, 550, 'Enter consult_public horizontal center');
  assert.strictEqual(pEndCons.y, 600 - 48 / 2, 'Enter consult_public North port');

  let foundGutterSegment = false;
  let consGutterX = null;
  for (let i = 0; i < eNorthCons.points.length - 1; i++) {
    const pA = eNorthCons.points[i];
    const pB = eNorthCons.points[i + 1];
    if (pA.x === pB.x && pA.x >= 500 && pA.x <= 550) {
      const minY = Math.min(pA.y, pB.y);
      const maxY = Math.max(pA.y, pB.y);
      if (minY <= 60 && maxY >= 310) {
        foundGutterSegment = true;
        consGutterX = pA.x;
        break;
      }
    }
  }
  assert.ok(foundGutterSegment, 'e_north_cons must drop vertically through gutter between PORTAL and CMS (x in [500, 550] across Tier 0)');

  // Parallel consultation flows must maintain >= 14px pitch in the gutter
  let cons2GutterX = null;
  for (let i = 0; i < eNorthCons2.points.length - 1; i++) {
    const pA = eNorthCons2.points[i];
    const pB = eNorthCons2.points[i + 1];
    if (pA.x === pB.x && pA.x >= 500 && pA.x <= 550) {
      const minY = Math.min(pA.y, pB.y);
      const maxY = Math.max(pA.y, pB.y);
      if (minY <= 60 && maxY >= 310) {
        cons2GutterX = pA.x;
        break;
      }
    }
  }
  assert.ok(cons2GutterX !== null, 'e_north_cons2 must also drop vertically through gutter between PORTAL and CMS');
  assert.ok(Math.abs(consGutterX - cons2GutterX) >= 14, `Parallel consultation flows must maintain >= 14px pitch spacing, got ${Math.abs(consGutterX - cons2GutterX)}px`);

  // 5. Inter-Tier Highway (between Tier 0 and Tier 1): contains zero external edge segments
  // Tier 0 bottom = 185 + 250/2 = 310, Tier 1 top = 600 - 250/2 = 475.
  for (const e of routed) {
    for (let i = 0; i < e.points.length - 1; i++) {
      const p1 = e.points[i];
      const p2 = e.points[i + 1];
      if (p1.y === p2.y && p1.x !== p2.x) {
        assert.ok(
          p1.y <= 310 || p1.y >= 475,
          `Edge ${e.id} must not have horizontal segment in Inter-Tier Highway (310-475), found at y=${p1.y}`
        );
      }
    }
  }
  if (routed.corridors?.interTierHighway) {
    assert.strictEqual(routed.corridors.interTierHighway.segments.size, 0, 'interTierHighway must contain zero segments for perimeter edges');
  }
}

// =========================================================================
// Suite 15: Collapsed Branch Container Perimeter Routing & Port Separation
// =========================================================================
{
  const testNodes = {
    // North perimeter
    consultees: { id: 'consultees', x: 508, y: -260, width: 140, height: 44, containerId: 'CONSULT_REF' },
    CONSULT_REF: { id: 'CONSULT_REF', isGroup: true, x: 508, y: -260, width: 300, height: 140, role: 'perimeter', position: 'north' },

    // Core Tier 0
    PORTAL: { id: 'PORTAL', isGroup: true, x: 80, y: 300, width: 160, height: 80, role: 'core', tier: 0, isCollapsed: true },
    CMS: { id: 'CMS', isGroup: true, x: 600, y: 300, width: 600, height: 400, role: 'core', tier: 0 },
    cms_delegation_scheme: { id: 'cms_delegation_scheme', x: 603, y: 200, width: 140, height: 44, containerId: 'CMS', type: 'domain' },
    cms_alloc: { id: 'cms_alloc', x: 530, y: 350, width: 140, height: 48, containerId: 'CMS', type: 'process' },
    cms_assess: { id: 'cms_assess', x: 680, y: 350, width: 140, height: 48, containerId: 'CMS', type: 'process' },

    // Branch Tier 1 (Collapsed)
    CONSULT: { id: 'CONSULT', isGroup: true, x: 640, y: 650, width: 160, height: 80, role: 'branch', tier: 1, isCollapsed: true },
  };

  const edges = [
    { id: 'e_in', start: 'consultees', end: 'CONSULT', type: 'external' },
    { id: 'e_out', start: 'CONSULT', end: 'consultees', type: 'external' },
    { id: 'e_core_in', start: 'cms_alloc', end: 'CONSULT', type: 'primary' },
    { id: 'e_core_out', start: 'CONSULT', end: 'cms_assess', type: 'primary' },
  ];

  const routed = routeMatrixEdges(edges, testNodes, {});
  const eIn = routed.find(e => e.id === 'e_in');
  const eOut = routed.find(e => e.id === 'e_out');
  const eCoreIn = routed.find(e => e.id === 'e_core_in');
  const eCoreOut = routed.find(e => e.id === 'e_core_out');

  assert.ok(eIn && eOut && eCoreIn && eCoreOut, 'All 4 edges must be routed');

  // 1. Gutter routing: vertical drop must use Gutter_PORTAL_CMS (X < CMS.x - CMS.width/2 = 300)
  const cmsLeft = 600 - 600 / 2; // 300
  const inGutterX = eIn.points.find((p, idx) => idx > 0 && p.x === eIn.points[idx - 1].x && Math.min(p.y, eIn.points[idx - 1].y) < 0 && Math.max(p.y, eIn.points[idx - 1].y) > 400)?.x;
  const outGutterX = eOut.points.find((p, idx) => idx > 0 && p.x === eOut.points[idx - 1].x && Math.min(p.y, eOut.points[idx - 1].y) < 0 && Math.max(p.y, eOut.points[idx - 1].y) > 400)?.x;
  assert.ok(inGutterX && inGutterX < cmsLeft, `Inbound consultation must route through west gutter (X < ${cmsLeft}), got ${inGutterX}`);
  assert.ok(outGutterX && outGutterX < cmsLeft, `Outbound consultation must route through west gutter (X < ${cmsLeft}), got ${outGutterX}`);

  // 2. No node piercing: ensure no segment passes through cms_delegation_scheme box
  const delBox = { left: 603 - 70, right: 603 + 70, top: 200 - 22, bottom: 200 + 22 };
  for (const e of [eIn, eOut]) {
    for (let i = 0; i < e.points.length - 1; i++) {
      const p1 = e.points[i];
      const p2 = e.points[i + 1];
      if (p1.x === p2.x) {
        const x = p1.x;
        const yMin = Math.min(p1.y, p2.y);
        const yMax = Math.max(p1.y, p2.y);
        const piercesX = x > delBox.left && x < delBox.right;
        const piercesY = yMin < delBox.bottom && yMax > delBox.top;
        assert.ok(!(piercesX && piercesY), `Edge ${e.id} must not pierce cms_delegation_scheme at X=${x}, Y=${yMin}..${yMax}`);
      }
    }
  }

  // 3. Turn above CONSULT: horizontal turn must be strictly above CONSULT top (650 - 40 = 610)
  const consultTop = 650 - 40; // 610
  const inTurnY = eIn.points[eIn.points.length - 2].y;
  const outTurnY = eOut.points[1].y;
  assert.ok(inTurnY < consultTop, `Inbound turn Y must be above CONSULT top (${consultTop}), got ${inTurnY}`);
  assert.ok(outTurnY < consultTop, `Outbound turn Y must be above CONSULT top (${consultTop}), got ${outTurnY}`);

  // 4. Port separation on consultees:
  const pIn_consultee = eIn.points[0];
  const pOut_consultee = eOut.points[eOut.points.length - 1];
  assert.ok(Math.abs(pIn_consultee.x - pOut_consultee.x) >= 14, `Ports on consultees must be separated by >= 14px, got ${Math.abs(pIn_consultee.x - pOut_consultee.x)}px`);

  // 5. Port separation on CONSULT:
  const consultPorts = [
    { id: 'in', x: eIn.points[eIn.points.length - 1].x },
    { id: 'out', x: eOut.points[0].x },
    { id: 'core_in', x: eCoreIn.points[eCoreIn.points.length - 1].x },
    { id: 'core_out', x: eCoreOut.points[0].x },
  ];
  for (let i = 0; i < consultPorts.length; i++) {
    for (let j = i + 1; j < consultPorts.length; j++) {
      const diff = Math.abs(consultPorts[i].x - consultPorts[j].x);
      assert.ok(diff >= 12, `Ports ${consultPorts[i].id} and ${consultPorts[j].id} on CONSULT must have >= 12px clearance, got ${diff}px`);
    }
  }
}

console.log('✅ Task 4 edge routing test passed (all suites, including quality review suites)!');

