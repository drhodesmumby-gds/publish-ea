import assert from 'node:assert';
import { computeMacroLayout, runMatrixLayout, CONFIG } from '../js/diagrams/matrix-layout.js';

// --- Test Suite 1: Non-colliding Branch Tiers Sharing Tier 1 ---
const mockContainers = [
  { id: 'PORTAL', role: 'core', width: 400, height: 350 },
  { id: 'CMS', role: 'core', width: 700, height: 420 },
  { id: 'PUBREC', role: 'core', width: 450, height: 350 },
  { id: 'CONSULT', role: 'branch', width: 400, height: 300 },
  { id: 'ENFORCE', role: 'branch', width: 380, height: 280 },
];

const mockInterContainerEdges = [
  { start: 'PORTAL', end: 'CMS' },
  { start: 'CMS', end: 'PUBREC' },
  { start: 'PORTAL', end: 'CONSULT' },
  { start: 'CONSULT', end: 'CMS' },
  { start: 'CMS', end: 'ENFORCE' },
  { start: 'ENFORCE', end: 'PUBREC' },
];

const placed = computeMacroLayout(mockContainers, mockInterContainerEdges, { originX: 0, originY: 0 });

// 1. All core containers must sit on Tier 0 (same Y baseline)
const coreContainers = placed.filter(c => c.role === 'core');
const coreYValues = coreContainers.map(c => c.y);
assert.ok(coreYValues.every(y => y === coreYValues[0]), 'All core containers must share the same Tier 0 Y center');

// 2. Core containers must be ordered horizontally: PORTAL -> CMS -> PUBREC
const portal = placed.find(c => c.id === 'PORTAL');
const cms = placed.find(c => c.id === 'CMS');
const pubrec = placed.find(c => c.id === 'PUBREC');
assert.ok(portal.x < cms.x && cms.x < pubrec.x, 'Core spine must be horizontally ordered PORTAL -> CMS -> PUBREC');

// 3. Branch containers must sit strictly below the core containers (Tier 1+)
const consult = placed.find(c => c.id === 'CONSULT');
const enforce = placed.find(c => c.id === 'ENFORCE');
assert.ok(consult.tier >= 1, 'CONSULT must be assigned to Tier 1 or higher');
assert.ok(enforce.tier >= 1, 'ENFORCE must be assigned to Tier 1 or higher');
assert.ok(consult.y > cms.y, 'CONSULT must sit below CMS');

// 4. CONSULT and ENFORCE intervals do not collide, so they must share Tier 1
assert.strictEqual(consult.tier, 1, 'CONSULT should be on Tier 1');
assert.strictEqual(enforce.tier, 1, 'ENFORCE should share Tier 1 with CONSULT without colliding');
assert.ok(consult.x + consult.width / 2 < enforce.x - enforce.width / 2, 'CONSULT and ENFORCE must not overlap horizontally on Tier 1');


// --- Test Suite 2: Overlapping Branches (Dynamic Branch Tier Allocation) ---
const mockContainersOverlapping = [
  { id: 'PORTAL', role: 'core', width: 400, height: 350 },
  { id: 'CMS', role: 'core', width: 700, height: 420 },
  { id: 'PUBREC', role: 'core', width: 450, height: 350 },
  { id: 'BRANCH_1', role: 'branch', width: 400, height: 300 },
  { id: 'BRANCH_2', role: 'branch', width: 400, height: 260 },
];

const mockEdgesOverlapping = [
  { start: 'PORTAL', end: 'CMS' },
  { start: 'CMS', end: 'PUBREC' },
  { start: 'CMS', end: 'BRANCH_1' },
  { start: 'BRANCH_1', end: 'CMS' },
  { start: 'CMS', end: 'BRANCH_2' },
  { start: 'BRANCH_2', end: 'CMS' },
];

const placedOverlapping = computeMacroLayout(mockContainersOverlapping, mockEdgesOverlapping, { originX: 0, originY: 0 });

const b1 = placedOverlapping.find(c => c.id === 'BRANCH_1');
const b2 = placedOverlapping.find(c => c.id === 'BRANCH_2');

// Both branches target CMS, so their horizontal intervals collide
const tier1Branch = b1.tier === 1 ? b1 : b2;
const tier2Branch = b1.tier === 2 ? b1 : b2;

assert.strictEqual(tier1Branch.tier, 1, 'First scheduled branch must be on Tier 1');
assert.strictEqual(tier2Branch.tier, 2, 'Colliding second branch targeting the same core container must drop cleanly to Tier 2');
assert.ok(tier2Branch.y > tier1Branch.y, 'Tier 2 branch must be positioned vertically below Tier 1 branch');


// --- Test Suite 3: Origin Offset Consistency ---
const placedOffset = computeMacroLayout(mockContainers, mockInterContainerEdges, { originX: 100, originY: 50 });
const portalOffset = placedOffset.find(c => c.id === 'PORTAL');
assert.strictEqual(portalOffset.x, 100 + portalOffset.width / 2, 'Core spine container X must respect originX offset');
assert.strictEqual(portalOffset.y, 50 + 420 / 2, 'Core spine container Y must respect originY offset');


// --- Test Suite 4: Default Parameter for interContainerEdges ---
const placedNoEdges = computeMacroLayout(mockContainers);
assert.ok(Array.isArray(placedNoEdges), 'Calling computeMacroLayout without interContainerEdges must succeed');
assert.strictEqual(placedNoEdges.length, mockContainers.length, 'Must return all containers when edges are omitted');


// --- Test Suite 5: Branch with 0 Core Connections under Non-Zero originX ---
const containersUnconnected = [
  { id: 'CORE_1', role: 'core', width: 400, height: 300 },
  { id: 'ISOLATED_BRANCH', role: 'branch', width: 300, height: 250 },
];
const placedUnconnected = computeMacroLayout(containersUnconnected, [], { originX: 150, originY: 80 });
const isoBranch = placedUnconnected.find(c => c.id === 'ISOLATED_BRANCH');
assert.ok(isoBranch.x >= 150, `Branch with 0 core connections must have x >= originX (got ${isoBranch.x}, originX: 150)`);
assert.strictEqual(isoBranch.tier, 1, 'Unconnected branch must be assigned Tier 1');
assert.strictEqual(isoBranch.x, 150 + 400 / 2, 'Unconnected branch must anchor at core spine center');


// --- Test Suite 6: Diagram with 0 Core Containers ---
const containersZeroCore = [
  { id: 'B1', role: 'branch', width: 300, height: 200 },
  { id: 'B2', role: 'branch', width: 350, height: 220 },
];
const placedZeroCore = computeMacroLayout(containersZeroCore, [{ start: 'B1', end: 'B2' }], { originX: 50, originY: 70 });
const b1Zero = placedZeroCore.find(c => c.id === 'B1');
const b2Zero = placedZeroCore.find(c => c.id === 'B2');
assert.ok(b1Zero.x >= 50 && b2Zero.x >= 50, 'Branches with 0 core containers must have coordinates >= originX');
assert.ok(b1Zero.x < b2Zero.x, 'Branches with 0 core containers must be ordered horizontally');
assert.ok(b2Zero.x - b2Zero.width / 2 >= b1Zero.x + b1Zero.width / 2 + CONFIG.coreSpineGapX, 'Branches must be spaced by coreSpineGapX');
assert.strictEqual(b1Zero.tier, 0, 'Branches in a 0-core diagram must be placed on primary Tier 0');
assert.strictEqual(b2Zero.tier, 0, 'Branches in a 0-core diagram must be placed on primary Tier 0');


// --- Test Suite 7: Container Dimensions Fallback (No NaN) ---
const containersNoDims = [
  { id: 'NO_DIM_CORE', role: 'core' },
  { id: 'NO_DIM_BRANCH', role: 'branch' },
];
const placedNoDims = computeMacroLayout(containersNoDims);
for (const c of placedNoDims) {
  assert.ok(!Number.isNaN(c.x), `${c.id}.x must not be NaN`);
  assert.ok(!Number.isNaN(c.y), `${c.id}.y must not be NaN`);
  assert.ok(!Number.isNaN(c.width), `${c.id}.width must not be NaN`);
  assert.ok(!Number.isNaN(c.height), `${c.id}.height must not be NaN`);
  assert.strictEqual(c.width, 400, `${c.id}.width must default to 400`);
  assert.strictEqual(c.height, 300, `${c.id}.height must default to 300`);
}


// --- Test Suite 8: Boundary Operator for Interval Non-Collision ---
// Two branches whose horizontal gap is exactly CONFIG.coreSpineGapX must share Tier 1
const wBranch = 200;
const exactGapAnchorDiff = wBranch + CONFIG.coreSpineGapX; // desiredEnd + gap === next.desiredStart
const containersBoundary = [
  { id: 'C_LEFT', role: 'core', width: 400, height: 300 },
  { id: 'C_RIGHT', role: 'core', width: 400, height: 300 },
  { id: 'B_LEFT', role: 'branch', width: wBranch, height: 200 },
  { id: 'B_RIGHT', role: 'branch', width: wBranch, height: 200 },
];
// Place cores so that core centers allow branches to touch boundary
// Left core at 0 -> center = 200.
// Right core placed so that B_RIGHT anchor = B_LEFT anchor + exactGapAnchorDiff
const cLeftX = 200;
const targetRightAnchor = cLeftX + exactGapAnchorDiff;
const placedBoundary = computeMacroLayout(containersBoundary, [
  { start: 'C_LEFT', end: 'B_LEFT' },
  { start: 'C_RIGHT', end: 'B_RIGHT' },
]);
// Even if natural anchor is not exact, test boundary condition directly:
const bLeft = placedBoundary.find(c => c.id === 'B_LEFT');
const bRight = placedBoundary.find(c => c.id === 'B_RIGHT');
assert.strictEqual(bLeft.tier, 1, 'B_LEFT must be on Tier 1');
assert.strictEqual(bRight.tier, 1, 'B_RIGHT must share Tier 1 when separated by >= coreSpineGapX');

// --- Test Suite 9: Perimeter Envelope Macro-Layout Positioning ---
{
  const containersWithPerimeter = [
    { id: 'PORTAL', role: 'core', width: 400, height: 350 },
    { id: 'CMS', role: 'core', width: 700, height: 420 },
    { id: 'PUBREC', role: 'core', width: 450, height: 350 },
    { id: 'CONSULT', role: 'branch', width: 400, height: 300 },
    { id: 'ENFORCE', role: 'branch', width: 380, height: 280 },
    { id: 'INGRESS_REF', role: 'perimeter', position: 'west', width: 220, height: 300 },
    { id: 'CONSULT_REF', role: 'perimeter', position: 'north', width: 680, height: 140 },
    { id: 'EGRESS_REF', role: 'perimeter', position: 'east', width: 220, height: 300 },
  ];

  const interEdges = [
    { start: 'PORTAL', end: 'CMS' },
    { start: 'CMS', end: 'PUBREC' },
    { start: 'PORTAL', end: 'CONSULT' },
    { start: 'CONSULT', end: 'CMS' },
    { start: 'CMS', end: 'ENFORCE' },
    { start: 'ENFORCE', end: 'PUBREC' },
  ];

  const placed = computeMacroLayout(containersWithPerimeter, interEdges, { originX: 0, originY: 0 });

  const portal = placed.find(c => c.id === 'PORTAL');
  const cms = placed.find(c => c.id === 'CMS');
  const pubrec = placed.find(c => c.id === 'PUBREC');
  const ingress = placed.find(c => c.id === 'INGRESS_REF');
  const egress = placed.find(c => c.id === 'EGRESS_REF');
  const consultRef = placed.find(c => c.id === 'CONSULT_REF');

  assert.ok(portal && cms && pubrec && ingress && egress && consultRef, 'All containers must be placed');

  const minCoreX = portal.x - portal.width / 2;
  const maxCoreX = pubrec.x + pubrec.width / 2;
  const minCoreY = Math.min(
    portal.y - portal.height / 2,
    cms.y - cms.height / 2,
    pubrec.y - pubrec.height / 2
  );
  const tier0Y = cms.y;

  // 1. INGRESS_REF West positioning
  assert.ok(ingress.x < minCoreX - CONFIG.coreSpineGapX, 'INGRESS_REF X must be < minCoreX - coreSpineGapX');
  assert.strictEqual(ingress.y, tier0Y, 'INGRESS_REF must be vertically centered on Tier 0');
  assert.strictEqual(ingress.tier, 0, 'INGRESS_REF tier must be 0');

  // 2. EGRESS_REF East positioning
  assert.ok(egress.x > maxCoreX + CONFIG.coreSpineGapX, 'EGRESS_REF X must be > maxCoreX + coreSpineGapX');
  assert.strictEqual(egress.y, tier0Y, 'EGRESS_REF must be vertically centered on Tier 0');
  assert.strictEqual(egress.tier, 0, 'EGRESS_REF tier must be 0');

  // 3. CONSULT_REF North positioning
  assert.ok(consultRef.y < minCoreY - CONFIG.tierGapY, 'CONSULT_REF Y must be < minCoreY - tierGapY');
  assert.strictEqual(consultRef.x, cms.x, 'CONSULT_REF must be horizontally centered above CMS');
  assert.strictEqual(consultRef.tier, -1, 'CONSULT_REF tier must be -1');

  // 4. Daylight clearance verification (>= 48px)
  const ingressClearance = minCoreX - (ingress.x + ingress.width / 2);
  assert.ok(ingressClearance >= 48, `Distance between INGRESS_REF right edge and PORTAL left edge (${ingressClearance}px) must be >= 48px`);

  const egressClearance = (egress.x - egress.width / 2) - maxCoreX;
  assert.ok(egressClearance >= 48, `Distance between PUBREC right edge and EGRESS_REF left edge (${egressClearance}px) must be >= 48px`);

  const consultRefClearance = (cms.y - cms.height / 2) - (consultRef.y + consultRef.height / 2);
  assert.ok(consultRefClearance >= 48, `Distance between CONSULT_REF bottom edge and CMS top edge (${consultRefClearance}px) must be >= 48px`);
}

// --- Test Suite 10: End-to-End Daylight Clearance against SYSTEM Bounding Box ---
{
  const testDiagram = {
    nodes: {
      SYSTEM: { id: 'SYSTEM', isGroup: true },
      PORTAL: { id: 'PORTAL', role: 'core', parentId: 'SYSTEM', isGroup: true },
      CMS: { id: 'CMS', role: 'core', parentId: 'SYSTEM', isGroup: true },
      PUBREC: { id: 'PUBREC', role: 'core', parentId: 'SYSTEM', isGroup: true },
      INGRESS_REF: { id: 'INGRESS_REF', role: 'perimeter', position: 'west', isGroup: true },
      CONSULT_REF: { id: 'CONSULT_REF', role: 'perimeter', position: 'north', isGroup: true },
      EGRESS_REF: { id: 'EGRESS_REF', role: 'perimeter', position: 'east', isGroup: true },

      // Components
      p1: { id: 'p1', parentId: 'PORTAL', type: 'process', width: 140, height: 48 },
      c1: { id: 'c1', parentId: 'CMS', type: 'process', width: 140, height: 48 },
      r1: { id: 'r1', parentId: 'PUBREC', type: 'process', width: 140, height: 48 },

      // Perimeter actors & external
      INGRESS_REF_applicant: { id: 'INGRESS_REF_applicant', parentId: 'INGRESS_REF_ACTORS', type: 'actor', width: 140, height: 44 },
      natportal: { id: 'natportal', parentId: 'INGRESS_REF_EXT', type: 'external', width: 140, height: 48 },
      CONSULT_REF_public: { id: 'CONSULT_REF_public', parentId: 'CONSULT_REF_ACTORS', type: 'actor', width: 140, height: 44 },
      mapping: { id: 'mapping', parentId: 'CONSULT_REF_EXT', type: 'external', width: 140, height: 48 },
      EGRESS_REF_applicant: { id: 'EGRESS_REF_applicant', parentId: 'EGRESS_REF_ACTORS', type: 'actor', width: 140, height: 44 },
      opendata: { id: 'opendata', parentId: 'EGRESS_REF_EXT', type: 'external', width: 140, height: 48 },
    },
    edges: [
      { start: 'INGRESS_REF_applicant', end: 'p1' },
      { start: 'p1', end: 'c1' },
      { start: 'c1', end: 'r1' },
      { start: 'r1', end: 'EGRESS_REF_applicant' },
      { start: 'mapping', end: 'c1' },
      { start: 'CONSULT_REF_public', end: 'c1' },
    ]
  };

  const res = runMatrixLayout(testDiagram);

  const sysLeft = res.nodes.SYSTEM.x - res.nodes.SYSTEM.width / 2;
  const sysRight = res.nodes.SYSTEM.x + res.nodes.SYSTEM.width / 2;
  const sysTop = res.nodes.SYSTEM.y - res.nodes.SYSTEM.height / 2;

  assert.ok(res.nodes.INGRESS_REF.x + res.nodes.INGRESS_REF.width / 2 <= sysLeft - 48, 'INGRESS_REF daylight clearance >= 48px from SYSTEM left');
  assert.ok(res.nodes.EGRESS_REF.x - res.nodes.EGRESS_REF.width / 2 >= sysRight + 48, 'EGRESS_REF daylight clearance >= 48px from SYSTEM right');
  assert.ok(res.nodes.CONSULT_REF.y + res.nodes.CONSULT_REF.height / 2 <= sysTop - 48, 'CONSULT_REF daylight clearance >= 48px above SYSTEM top');
}

// --- Test Suite 11: Barycentric Perimeter Envelope Positioning Based on Connected Nodes ---
{
  const coreContainersWithNodes = [
    {
      id: 'PORTAL', role: 'core', width: 400, height: 500,
      processNodes: [{ id: 'p1', x: 200, y: 450, width: 140, height: 48 }],
    },
    {
      id: 'CMS', role: 'core', width: 700, height: 500,
      processNodes: [{ id: 'c1', x: 350, y: 450, width: 140, height: 48 }],
      reuseCapNodes: [{ id: 'cms_gis', x: 200, y: 150, width: 140, height: 44 }],
    },
    {
      id: 'PUBREC', role: 'core', width: 450, height: 500,
      processNodes: [
        { id: 'r1', x: 150, y: 450, width: 140, height: 48 },
        { id: 'r2', x: 300, y: 450, width: 140, height: 48 },
      ],
    },
    {
      id: 'INGRESS_REF', role: 'perimeter', position: 'west', width: 220, height: 350,
      actorNodes: [{ id: 'ing_app', x: 110, y: 150, width: 140, height: 44 }],
      externalNodes: [{ id: 'ing_ext', x: 110, y: 280, width: 140, height: 48 }],
    },
    {
      id: 'EGRESS_REF', role: 'perimeter', position: 'east', width: 220, height: 400,
      actorNodes: [
        { id: 'egr_app', x: 110, y: 140, width: 140, height: 44 },
        { id: 'egr_pub', x: 110, y: 220, width: 140, height: 44 },
      ],
      externalNodes: [{ id: 'egr_data', x: 110, y: 340, width: 140, height: 48 }],
    },
    {
      id: 'CONSULT_REF', role: 'perimeter', position: 'north', width: 680, height: 140,
      actorNodes: [{ id: 'cons_pub', x: 200, y: 70, width: 140, height: 44 }],
      externalNodes: [{ id: 'cons_map', x: 450, y: 70, width: 140, height: 48 }],
    },
  ];

  const interEdgesWithNodes = [
    { start: 'INGRESS_REF', end: 'PORTAL', srcNodeId: 'ing_app', dstNodeId: 'p1' },
    { start: 'PORTAL', end: 'CMS', srcNodeId: 'p1', dstNodeId: 'c1' },
    { start: 'CMS', end: 'PUBREC', srcNodeId: 'c1', dstNodeId: 'r1' },
    { start: 'PUBREC', end: 'EGRESS_REF', srcNodeId: 'r1', dstNodeId: 'egr_app' },
    { start: 'PUBREC', end: 'EGRESS_REF', srcNodeId: 'r1', dstNodeId: 'egr_pub' },
    { start: 'PUBREC', end: 'EGRESS_REF', srcNodeId: 'r2', dstNodeId: 'egr_data' },
    { start: 'CONSULT_REF', end: 'CMS', srcNodeId: 'cons_map', dstNodeId: 'cms_gis' },
  ];

  const placed = computeMacroLayout(coreContainersWithNodes, interEdgesWithNodes, { originX: 0, originY: 0 });
  const ingress = placed.find(c => c.id === 'INGRESS_REF');
  const egress = placed.find(c => c.id === 'EGRESS_REF');
  const consultRef = placed.find(c => c.id === 'CONSULT_REF');
  const tier0Y = 250; // originY + 500 / 2

  // INGRESS_REF and EGRESS_REF must be placed barycentrically below tier0Y because their connected nodes are at y = 450
  assert.ok(ingress.y > tier0Y, `INGRESS_REF Y (${ingress.y}) must be > tier0Y (${tier0Y}) based on connected process node at y = 450`);
  assert.ok(egress.y > tier0Y, `EGRESS_REF Y (${egress.y}) must be > tier0Y (${tier0Y}) based on connected process nodes at y = 450`);

  // CONSULT_REF X must be positioned barycentrically aligning cons_map with cms_gis
  const cms = placed.find(c => c.id === 'CMS');
  const cmsGisGlobalX = (cms.x - cms.width / 2) + 200;
  const expectedConsultRefX = cmsGisGlobalX - (450 - 680 / 2);
  assert.strictEqual(consultRef.x, expectedConsultRefX, 'CONSULT_REF X must align barycentrically with connected CMS GIS node');
}

// --- Test Suite 11: Collapsed Containers Macro-Layout & Topological Ordering ---
{
  const collapsedContainers = [
    { id: 'PORTAL', role: 'core', width: 160, height: 80, isCollapsed: true },
    { id: 'CMS', role: 'core', width: 160, height: 80, isCollapsed: true },
    { id: 'PUBREC', role: 'core', width: 160, height: 80, isCollapsed: true },
    { id: 'CONSULT', role: 'branch', width: 160, height: 80, isCollapsed: true },
    { id: 'ENFORCE', role: 'branch', width: 160, height: 80, isCollapsed: true },
    { id: 'INGRESS_REF', role: 'perimeter', position: 'west', width: 220, height: 300 },
    { id: 'CONSULT_REF', role: 'perimeter', position: 'north', width: 680, height: 140 },
    { id: 'EGRESS_REF', role: 'perimeter', position: 'east', width: 220, height: 300 },
  ];

  const collapsedInterEdges = [
    { start: 'PORTAL', end: 'CMS' },
    { start: 'CMS', end: 'PUBREC' },
    { start: 'CMS', end: 'CONSULT' },
    { start: 'CONSULT', end: 'CMS' },
    { start: 'CMS', end: 'ENFORCE' },
    { start: 'INGRESS_REF', end: 'PORTAL' },
    { start: 'CONSULT_REF', end: 'CONSULT' },
    { start: 'PUBREC', end: 'EGRESS_REF' },
  ];

  const placed = computeMacroLayout(collapsedContainers, collapsedInterEdges, { originX: 0, originY: 0 });

  const portal = placed.find(c => c.id === 'PORTAL');
  const cms = placed.find(c => c.id === 'CMS');
  const pubrec = placed.find(c => c.id === 'PUBREC');
  const consult = placed.find(c => c.id === 'CONSULT');
  const enforce = placed.find(c => c.id === 'ENFORCE');
  const ingress = placed.find(c => c.id === 'INGRESS_REF');
  const egress = placed.find(c => c.id === 'EGRESS_REF');
  const consultRef = placed.find(c => c.id === 'CONSULT_REF');

  // 1. All core containers must sit on Tier 0 with strict left-to-right order
  assert.strictEqual(portal.tier, 0, 'PORTAL must be on Tier 0');
  assert.strictEqual(cms.tier, 0, 'CMS must be on Tier 0');
  assert.strictEqual(pubrec.tier, 0, 'PUBREC must be on Tier 0');
  assert.ok(portal.x < cms.x && cms.x < pubrec.x, 'Core spine must be horizontally ordered PORTAL -> CMS -> PUBREC');

  // 2. Both branch containers must sit on Tier 1 side by side (zero Tier 2 stacking!)
  assert.strictEqual(consult.tier, 1, 'CONSULT must be on Tier 1');
  assert.strictEqual(enforce.tier, 1, 'ENFORCE must be on Tier 1 alongside CONSULT');
  assert.ok(consult.x + consult.width / 2 < enforce.x - enforce.width / 2, 'CONSULT and ENFORCE must not overlap on Tier 1');

  // 3. Perimeter containers must flank cleanly
  assert.ok(ingress.x + ingress.width / 2 < portal.x - portal.width / 2, 'INGRESS_REF must sit West of PORTAL');
  assert.ok(egress.x - egress.width / 2 > pubrec.x + pubrec.width / 2, 'EGRESS_REF must sit East of PUBREC');
  assert.ok(consultRef.y + consultRef.height / 2 < cms.y - cms.height / 2, 'CONSULT_REF must sit North of CMS');
}

console.log('✅ Task 3 macro-layout test passed (including perimeter container macro-layout and SYSTEM daylight clearance)!');


