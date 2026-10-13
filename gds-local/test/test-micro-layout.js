import assert from 'node:assert';
import { computeContainerMicroLayout, CONFIG } from '../js/diagrams/matrix-layout.js';

// --- Test Suite 1: Standard Container (Process + Domain + Reusable) ---
const mockContainer = {
  id: 'CMS',
  label: 'Case Management',
  role: 'core',
  processNodes: [
    { id: 'cms_reg', width: 140, height: 48 },
    { id: 'cms_alloc', width: 140, height: 48 },
    { id: 'cms_assess', width: 140, height: 48 },
    { id: 'cms_determ', width: 140, height: 48 },
  ],
  domainCapNodes: [
    { id: 'cms_workflow', width: 140, height: 44 },
    { id: 'cms_conditions', width: 140, height: 44 },
    { id: 'cms_policy_rules', width: 140, height: 44 },
    { id: 'cms_delegation', width: 140, height: 44 },
  ],
  reuseCapNodes: [
    { id: 'notify_dispatch', width: 140, height: 44 },
    { id: 'doc_mgmt', width: 140, height: 44 },
    { id: 'gis', width: 140, height: 44 },
    { id: 'api_gateway', width: 140, height: 44 },
  ]
};

const result = computeContainerMicroLayout(mockContainer, { originX: 0, originY: 0 });

// 1. Process steps must be collinear (identical Y)
const procYValues = result.processNodes.map(n => n.y);
assert.ok(procYValues.every(y => y === procYValues[0]), 'All process nodes must share the same Y center');

// 2. Process steps must be strictly left-to-right ordered
for (let i = 1; i < result.processNodes.length; i++) {
  assert.ok(result.processNodes[i].x > result.processNodes[i - 1].x, 'Process nodes must increase in X');
}

// 3. Capabilities must sit strictly above the process row in core containers
const maxCapBottom = Math.max(
  ...result.domainCapNodes.map(n => n.y + n.height / 2),
  ...result.reuseCapNodes.map(n => n.y + n.height / 2)
);
const minProcTop = Math.min(...result.processNodes.map(n => n.y - n.height / 2));
assert.ok(maxCapBottom < minProcTop, 'Capabilities must sit strictly above process steps in core container');

// 4. Domain and Reusable capabilities must form two distinct horizontal compartments
const maxDomainRight = Math.max(...result.domainCapNodes.map(n => n.x + n.width / 2));
const minReuseLeft = Math.min(...result.reuseCapNodes.map(n => n.x - n.width / 2));
assert.ok(minReuseLeft > maxDomainRight, 'Domain capabilities must sit on the left, Reusable on the right');

// 5. Capability subgraph boundary ports must exist and align with child nodes
assert.ok(result.ports && Object.keys(result.ports).length >= 8, 'Boundary transit ports must be calculated for capability nodes');
for (const capNode of [...result.domainCapNodes, ...result.reuseCapNodes]) {
  const port = result.ports[capNode.id];
  assert.ok(port, `Port must exist for ${capNode.id}`);
  assert.strictEqual(port.x, capNode.x, `Port X must align with node X for ${capNode.id}`);
}

// 6. Metadata preservation check
assert.strictEqual(result.label, 'Case Management', 'Container label metadata must be preserved');
assert.strictEqual(result.role, 'core', 'Container role metadata must be preserved');


// --- Test Suite 2: Variable Node Widths in Capability Grids ---
const varWidthContainer = {
  id: 'VAR_WIDTH',
  label: 'Variable Widths',
  role: 'branch',
  processNodes: [],
  domainCapNodes: [
    { id: 'vw_0', width: 220, height: 44 }, // col 0, row 0
    { id: 'vw_1', width: 140, height: 44 }, // col 1, row 0
    { id: 'vw_2', width: 130, height: 44 }, // col 0, row 1
    { id: 'vw_3', width: 250, height: 44 }, // col 1, row 1
  ],
  reuseCapNodes: []
};
const varWidthResult = computeContainerMicroLayout(varWidthContainer, { originX: 0, originY: 0 });
const vwNodes = varWidthResult.domainCapNodes;

// In row 0: col 0 node (vw_0) right edge must be < col 1 node (vw_1) left edge
const vwRow0_col0_right = vwNodes[0].x + vwNodes[0].width / 2;
const vwRow0_col1_left = vwNodes[1].x - vwNodes[1].width / 2;
assert.ok(vwRow0_col0_right <= vwRow0_col1_left, 'Row 0: Col 0 right edge must not overlap Col 1 left edge');
assert.ok(vwRow0_col1_left - vwRow0_col0_right >= CONFIG.capGridGapX, 'Row 0: Must respect capGridGapX between columns');

// In row 1: col 0 node (vw_2) right edge must be < col 1 node (vw_3) left edge
const vwRow1_col0_right = vwNodes[2].x + vwNodes[2].width / 2;
const vwRow1_col1_left = vwNodes[3].x - vwNodes[3].width / 2;
assert.ok(vwRow1_col0_right <= vwRow1_col1_left, 'Row 1: Col 0 right edge must not overlap Col 1 left edge');
assert.ok(vwRow1_col1_left - vwRow1_col0_right >= CONFIG.capGridGapX, 'Row 1: Must respect capGridGapX between columns');


// --- Test Suite 3: Variable Node Heights in Capability Grids ---
const varHeightContainer = {
  id: 'VAR_HEIGHT',
  label: 'Variable Heights',
  role: 'branch',
  processNodes: [],
  domainCapNodes: [
    { id: 'vh_0', width: 140, height: 70 }, // col 0, row 0 (tall)
    { id: 'vh_1', width: 140, height: 40 }, // col 1, row 0 (short)
    { id: 'vh_2', width: 140, height: 50 }, // col 0, row 1
    { id: 'vh_3', width: 140, height: 80 }, // col 1, row 1 (tall)
  ],
  reuseCapNodes: []
};
const varHeightResult = computeContainerMicroLayout(varHeightContainer, { originX: 0, originY: 0 });
const vhNodes = varHeightResult.domainCapNodes;

// All Row 0 bottom edges must be above all Row 1 top edges
const maxRow0Bottom = Math.max(vhNodes[0].y + vhNodes[0].height / 2, vhNodes[1].y + vhNodes[1].height / 2);
const minRow1Top = Math.min(vhNodes[2].y - vhNodes[2].height / 2, vhNodes[3].y - vhNodes[3].height / 2);
assert.ok(minRow1Top >= maxRow0Bottom, 'Row 1 nodes must sit strictly below Row 0 nodes without vertical overlap');
assert.ok(minRow1Top - maxRow0Bottom >= CONFIG.capGridGapY, 'Row 1 nodes must maintain capGridGapY from Row 0');


// --- Test Suite 4: Reusable-Only Container ---
const reuseOnlyContainer = {
  id: 'REUSE_ONLY',
  label: 'Reusable Services Only',
  role: 'satellite',
  processNodes: [],
  domainCapNodes: [],
  reuseCapNodes: [
    { id: 'reuse_1', width: 160, height: 44 },
    { id: 'reuse_2', width: 160, height: 44 },
  ],
};
const reuseResult = computeContainerMicroLayout(reuseOnlyContainer, { originX: 0, originY: 0 });
assert.strictEqual(reuseResult.domainCapNodes.length, 0, 'Must have zero domain cap nodes');
assert.strictEqual(reuseResult.reuseCapNodes.length, 2, 'Must have 2 reusable cap nodes');

// Verify reusable-only container dimensions and right boundary containment
for (const rNode of reuseResult.reuseCapNodes) {
  const nodeRight = rNode.x + rNode.width / 2;
  assert.ok(nodeRight <= reuseResult.width - CONFIG.containerPaddingX,
    `Reusable node ${rNode.id} right edge (${nodeRight}) must not exceed container inner boundary (${reuseResult.width - CONFIG.containerPaddingX})`);
}

// Reusable subgraph must start at container left padding when domain is empty
assert.strictEqual(reuseResult.subgraphs.reuse.x - reuseResult.subgraphs.reuse.width / 2,
  CONFIG.containerPaddingX,
  'Reusable subgraph must start at containerPaddingX when domain is empty');


// --- Test Suite 5: Process-Only Container ---
const procOnlyContainer = {
  id: 'PROC_ONLY',
  label: 'Process Only',
  role: 'branch',
  processNodes: [
    { id: 'p1', width: 130, height: 50 },
    { id: 'p2', width: 140, height: 60 },
  ],
  domainCapNodes: [],
  reuseCapNodes: [],
};
const procResult = computeContainerMicroLayout(procOnlyContainer, { originX: 0, originY: 0 });
const expectedProcHeight = CONFIG.headerHeight + 2 * CONFIG.containerPaddingY + 60; // maxProcHeight is 60
assert.strictEqual(procResult.height, expectedProcHeight,
  `Process-only container height must equal header + 2*padding + maxProcHeight (${expectedProcHeight})`);
assert.strictEqual(procResult.processNodes.length, 2, 'Must have 2 process nodes');
assert.strictEqual(procResult.domainCapNodes.length, 0, 'Must have 0 domain cap nodes');
assert.strictEqual(procResult.reuseCapNodes.length, 0, 'Must have 0 reuse cap nodes');
assert.strictEqual(procResult.label, 'Process Only', 'Label metadata must be preserved');
assert.strictEqual(procResult.role, 'branch', 'Role metadata must be preserved');

// --- Test Suite 6: Facing Workflow Band (Inverted Core vs Standard Branch Layout) ---
{
  const coreContainer = {
    id: 'CMS',
    role: 'core',
    processNodes: [{ id: 'cms_reg', width: 120, height: 48, type: 'process' }],
    domainCapNodes: [{ id: 'cms_policy', width: 120, height: 44, type: 'capability' }],
    reuseCapNodes: [{ id: 'cms_wf', width: 120, height: 44, type: 'capability' }],
  };
  const branchContainer = {
    id: 'CONSULT',
    role: 'branch',
    processNodes: [{ id: 'consult_pub', width: 120, height: 48, type: 'process' }],
    domainCapNodes: [{ id: 'consult_rules', width: 120, height: 44, type: 'capability' }],
    reuseCapNodes: [{ id: 'consult_notif', width: 120, height: 44, type: 'capability' }],
  };

  const coreMicro = computeContainerMicroLayout(coreContainer, { originX: 0, originY: 0 });
  const branchMicro = computeContainerMicroLayout(branchContainer, { originX: 0, originY: 0 });

  // Core (Tier 0) Inverted: Capabilities at TOP, Process at BOTTOM
  const coreProcY = coreMicro.processNodes[0].y;
  const coreCapY = coreMicro.domainCapNodes[0].y;
  assert.ok(coreCapY < coreProcY, `In Core container, Capabilities (y=${coreCapY}) must sit ABOVE Process (y=${coreProcY})`);

  // Branch (Tier 1) Standard: Process at TOP, Capabilities at BOTTOM
  const branchProcY = branchMicro.processNodes[0].y;
  const branchCapY = branchMicro.domainCapNodes[0].y;
  assert.ok(branchProcY < branchCapY, `In Branch container, Process (y=${branchProcY}) must sit ABOVE Capabilities (y=${branchCapY})`);
}

// =========================================================================
// Suite 7: Barycentric Capability Alignment (Crossing Minimization)
// =========================================================================
{
  const container = {
    id: 'CMS',
    role: 'core',
    processNodes: [
      { id: 'p_early', width: 120, height: 48, type: 'process' }, // placed at x ~ 100
      { id: 'p_late', width: 120, height: 48, type: 'process' },  // placed at x ~ 300
    ],
    domainCapNodes: [
      { id: 'cap_for_late', width: 120, height: 44, type: 'capability' },
      { id: 'cap_for_early', width: 120, height: 44, type: 'capability' },
    ],
    reuseCapNodes: [],
    edges: [
      { start: 'p_late', end: 'cap_for_late' },
      { start: 'p_early', end: 'cap_for_early' },
    ],
  };

  const micro = computeContainerMicroLayout(container, { originX: 0, originY: 0 });
  const placedEarly = micro.domainCapNodes.find(n => n.id === 'cap_for_early');
  const placedLate = micro.domainCapNodes.find(n => n.id === 'cap_for_late');

  assert.ok(placedEarly.x < placedLate.x, 'cap_for_early must be placed to the left of cap_for_late');
}

console.log('✅ Task 2 micro-layout test passed!');
