import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { runMatrixLayout, registerMatrixLayout, CONFIG } from '../js/diagrams/matrix-layout.js';

// =========================================================================
// Suite 1: Single Container Micro + Macro Pipeline
// =========================================================================
const mockData4LayoutSingle = {
  nodes: {
    DOMAIN: { id: 'DOMAIN', isGroup: true, children: ['CMS'] },
    CMS: { id: 'CMS', isGroup: true, parentId: 'DOMAIN', role: 'core', children: ['CMS_PROC', 'CMS_CAP'] },
    CMS_PROC: { id: 'CMS_PROC', isGroup: true, parentId: 'CMS', children: ['cms_reg', 'cms_alloc'] },
    cms_reg: { id: 'cms_reg', width: 140, height: 48, parentId: 'CMS_PROC' },
    cms_alloc: { id: 'cms_alloc', width: 140, height: 48, parentId: 'CMS_PROC' },
    CMS_CAP: { id: 'CMS_CAP', isGroup: true, parentId: 'CMS', children: ['CMS_CAP_DOM', 'CMS_CAP_REUSE'] },
    CMS_CAP_DOM: { id: 'CMS_CAP_DOM', isGroup: true, parentId: 'CMS_CAP', children: ['cms_wf'] },
    cms_wf: { id: 'cms_wf', width: 140, height: 44, parentId: 'CMS_CAP_DOM' },
    CMS_CAP_REUSE: { id: 'CMS_CAP_REUSE', isGroup: true, parentId: 'CMS_CAP', children: ['notify'] },
    notify: { id: 'notify', width: 140, height: 44, parentId: 'CMS_CAP_REUSE' },
  },
  edges: [
    { id: 'e1', start: 'cms_reg', end: 'cms_alloc' },
    { id: 'e2', start: 'cms_alloc', end: 'cms_wf' },
    { id: 'e3', start: 'cms_alloc', end: 'notify' },
  ]
};

const resultSingle = runMatrixLayout(mockData4LayoutSingle);
assert.ok(resultSingle, 'Result graph must be returned');
assert.ok(resultSingle.nodes.cms_reg.x !== undefined, 'Nodes must have assigned X coordinate');
assert.ok(resultSingle.nodes.cms_reg.y !== undefined, 'Nodes must have assigned Y coordinate');
assert.strictEqual(resultSingle.nodes.cms_reg.y, resultSingle.nodes.cms_alloc.y, 'Process nodes in CMS must be collinear');
assert.ok(resultSingle.nodes.cms_reg.x < resultSingle.nodes.cms_alloc.x, 'Process nodes must be ordered left-to-right');
assert.ok(resultSingle.nodes.cms_wf.y < resultSingle.nodes.cms_reg.y, 'In Core container CMS, capability node cms_wf must sit above process steps');
assert.ok(resultSingle.nodes.notify.y < resultSingle.nodes.cms_reg.y, 'In Core container CMS, capability node notify must sit above process steps');
assert.ok(resultSingle.edges[0].points.length >= 2, 'Edges must have waypoints');

// Subgraphs should be positioned
assert.ok(resultSingle.nodes.CMS.x !== undefined, 'Container CMS must have X coordinate');
assert.ok(resultSingle.nodes.CMS_CAP_DOM.x !== undefined, 'Domain cap subgraph must have X coordinate');
assert.ok(resultSingle.nodes.CMS_CAP_REUSE.x !== undefined, 'Reuse cap subgraph must have X coordinate');
assert.ok(resultSingle.nodes.CMS_PROC.x !== undefined, 'Process subgraph must have X coordinate');
assert.ok(resultSingle.nodes.DOMAIN.width > 0, 'DOMAIN root box must have positive width');


// =========================================================================
// Suite 2: End-to-End Multi-Container Graph (Core Spine + Branch Tiers)
// =========================================================================
const mockData4LayoutMulti = {
  nodes: {
    DOMAIN: { id: 'DOMAIN', isGroup: true, children: ['PORTAL', 'CMS', 'PUBREC', 'CONSULT'] },

    // Core 1: PORTAL
    PORTAL: { id: 'PORTAL', isGroup: true, parentId: 'DOMAIN', role: 'core', children: ['PORTAL_PROC', 'PORTAL_CAP'] },
    PORTAL_PROC: { id: 'PORTAL_PROC', isGroup: true, parentId: 'PORTAL', children: ['portal_sub', 'portal_validate'] },
    portal_sub: { id: 'portal_sub', width: 140, height: 48, parentId: 'PORTAL_PROC' },
    portal_validate: { id: 'portal_validate', width: 140, height: 48, parentId: 'PORTAL_PROC' },
    PORTAL_CAP: { id: 'PORTAL_CAP', isGroup: true, parentId: 'PORTAL', children: ['PORTAL_CAP_DOM', 'PORTAL_CAP_REUSE'] },
    PORTAL_CAP_DOM: { id: 'PORTAL_CAP_DOM', isGroup: true, parentId: 'PORTAL_CAP', children: ['portal_forms'] },
    portal_forms: { id: 'portal_forms', width: 140, height: 44, parentId: 'PORTAL_CAP_DOM' },
    PORTAL_CAP_REUSE: { id: 'PORTAL_CAP_REUSE', isGroup: true, parentId: 'PORTAL_CAP', children: ['identity_access'] },
    identity_access: { id: 'identity_access', width: 140, height: 44, parentId: 'PORTAL_CAP_REUSE' },

    // Core 2: CMS
    CMS: { id: 'CMS', isGroup: true, parentId: 'DOMAIN', role: 'core', children: ['CMS_PROC', 'CMS_CAP'] },
    CMS_PROC: { id: 'CMS_PROC', isGroup: true, parentId: 'CMS', children: ['cms_reg', 'cms_alloc', 'cms_assess', 'cms_determ'] },
    cms_reg: { id: 'cms_reg', width: 140, height: 48, parentId: 'CMS_PROC' },
    cms_alloc: { id: 'cms_alloc', width: 140, height: 48, parentId: 'CMS_PROC' },
    cms_assess: { id: 'cms_assess', width: 140, height: 48, parentId: 'CMS_PROC' },
    cms_determ: { id: 'cms_determ', width: 140, height: 48, parentId: 'CMS_PROC' },
    CMS_CAP: { id: 'CMS_CAP', isGroup: true, parentId: 'CMS', children: ['CMS_CAP_DOM', 'CMS_CAP_REUSE'] },
    CMS_CAP_DOM: { id: 'CMS_CAP_DOM', isGroup: true, parentId: 'CMS_CAP', children: ['cms_wf', 'cms_conditions'] },
    cms_wf: { id: 'cms_wf', width: 140, height: 44, parentId: 'CMS_CAP_DOM' },
    cms_conditions: { id: 'cms_conditions', width: 140, height: 44, parentId: 'CMS_CAP_DOM' },
    CMS_CAP_REUSE: { id: 'CMS_CAP_REUSE', isGroup: true, parentId: 'CMS_CAP', children: ['notify_dispatch', 'doc_mgmt'] },
    notify_dispatch: { id: 'notify_dispatch', width: 140, height: 44, parentId: 'CMS_CAP_REUSE' },
    doc_mgmt: { id: 'doc_mgmt', width: 140, height: 44, parentId: 'CMS_CAP_REUSE' },

    // Core 3: PUBREC
    PUBREC: { id: 'PUBREC', isGroup: true, parentId: 'DOMAIN', role: 'core', children: ['PUBREC_PROC', 'PUBREC_CAP'] },
    PUBREC_PROC: { id: 'PUBREC_PROC', isGroup: true, parentId: 'PUBREC', children: ['pubrec_reg', 'pubrec_publish'] },
    pubrec_reg: { id: 'pubrec_reg', width: 140, height: 48, parentId: 'PUBREC_PROC' },
    pubrec_publish: { id: 'pubrec_publish', width: 140, height: 48, parentId: 'PUBREC_PROC' },
    PUBREC_CAP: { id: 'PUBREC_CAP', isGroup: true, parentId: 'PUBREC', children: ['PUBREC_CAP_DOM', 'PUBREC_CAP_REUSE'] },
    PUBREC_CAP_DOM: { id: 'PUBREC_CAP_DOM', isGroup: true, parentId: 'PUBREC_CAP', children: ['pubrec_data'] },
    pubrec_data: { id: 'pubrec_data', width: 140, height: 44, parentId: 'PUBREC_CAP_DOM' },
    PUBREC_CAP_REUSE: { id: 'PUBREC_CAP_REUSE', isGroup: true, parentId: 'PUBREC_CAP', children: ['search_api'] },
    search_api: { id: 'search_api', width: 140, height: 44, parentId: 'PUBREC_CAP_REUSE' },

    // Branch 1: CONSULT
    CONSULT: { id: 'CONSULT', isGroup: true, parentId: 'DOMAIN', role: 'branch', children: ['CONSULT_PROC', 'CONSULT_CAP'] },
    CONSULT_PROC: { id: 'CONSULT_PROC', isGroup: true, parentId: 'CONSULT', children: ['consult_notify', 'consult_collate'] },
    consult_notify: { id: 'consult_notify', width: 140, height: 48, parentId: 'CONSULT_PROC' },
    consult_collate: { id: 'consult_collate', width: 140, height: 48, parentId: 'CONSULT_PROC' },
    CONSULT_CAP: { id: 'CONSULT_CAP', isGroup: true, parentId: 'CONSULT', children: ['CONSULT_CAP_DOM', 'CONSULT_CAP_REUSE'] },
    CONSULT_CAP_DOM: { id: 'CONSULT_CAP_DOM', isGroup: true, parentId: 'CONSULT_CAP', children: ['cons_rules'] },
    cons_rules: { id: 'cons_rules', width: 140, height: 44, parentId: 'CONSULT_CAP_DOM' },
    CONSULT_CAP_REUSE: { id: 'CONSULT_CAP_REUSE', isGroup: true, parentId: 'CONSULT_CAP', children: ['email_gateway'] },
    email_gateway: { id: 'email_gateway', width: 140, height: 44, parentId: 'CONSULT_CAP_REUSE' },
  },
  edges: [
    // Intra-process
    { id: 'ep1', start: 'portal_sub', end: 'portal_validate' },
    { id: 'ec1', start: 'cms_reg', end: 'cms_alloc' },
    { id: 'ec2', start: 'cms_alloc', end: 'cms_assess' },
    { id: 'ec3', start: 'cms_assess', end: 'cms_determ' },
    { id: 'epub1', start: 'pubrec_reg', end: 'pubrec_publish' },
    { id: 'econs1', start: 'consult_notify', end: 'consult_collate' },

    // Capability use
    { id: 'e_cap1', start: 'cms_alloc', end: 'cms_wf' },
    { id: 'e_cap2', start: 'cms_alloc', end: 'notify_dispatch' },

    // Inter-container edges
    { id: 'e_inter1', start: 'portal_validate', end: 'cms_reg' },
    { id: 'e_inter2', start: 'cms_determ', end: 'pubrec_reg' },
    { id: 'e_inter3', start: 'cms_assess', end: 'consult_notify' },
    { id: 'e_inter4', start: 'consult_collate', end: 'cms_assess' },
  ]
};

const resultMulti = runMatrixLayout(mockData4LayoutMulti);
const nodesMulti = resultMulti.nodes;

// 1. Core containers on Tier 0 baseline and horizontally sequenced
assert.strictEqual(nodesMulti.PORTAL.tier, 0, 'PORTAL must be on Tier 0');
assert.strictEqual(nodesMulti.CMS.tier, 0, 'CMS must be on Tier 0');
assert.strictEqual(nodesMulti.PUBREC.tier, 0, 'PUBREC must be on Tier 0');
assert.strictEqual(nodesMulti.PORTAL.y, nodesMulti.CMS.y, 'All core containers must share the same Tier 0 Y center');
assert.strictEqual(nodesMulti.CMS.y, nodesMulti.PUBREC.y, 'All core containers must share the same Tier 0 Y center');
assert.ok(nodesMulti.PORTAL.x < nodesMulti.CMS.x, 'PORTAL must precede CMS horizontally');
assert.ok(nodesMulti.CMS.x < nodesMulti.PUBREC.x, 'CMS must precede PUBREC horizontally');

// 2. Branch container CONSULT placed below core containers (Tier 1+)
assert.ok(nodesMulti.CONSULT.tier >= 1, 'CONSULT must be assigned to Tier 1 or higher');
assert.ok(nodesMulti.CONSULT.y > nodesMulti.CMS.y, 'CONSULT must sit vertically below Tier 0 CMS');

// 3. Process steps collinearity within each container
assert.strictEqual(nodesMulti.portal_sub.y, nodesMulti.portal_validate.y, 'PORTAL process steps must be collinear');
assert.strictEqual(nodesMulti.cms_reg.y, nodesMulti.cms_alloc.y, 'CMS process steps must be collinear');
assert.strictEqual(nodesMulti.cms_alloc.y, nodesMulti.cms_assess.y, 'CMS process steps must be collinear');
assert.strictEqual(nodesMulti.cms_assess.y, nodesMulti.cms_determ.y, 'CMS process steps must be collinear');
assert.strictEqual(nodesMulti.pubrec_reg.y, nodesMulti.pubrec_publish.y, 'PUBREC process steps must be collinear');
assert.strictEqual(nodesMulti.consult_notify.y, nodesMulti.consult_collate.y, 'CONSULT process steps must be collinear');

// 4. Process steps strictly left-to-right ordered
assert.ok(nodesMulti.portal_sub.x < nodesMulti.portal_validate.x, 'PORTAL steps must increase in X');
assert.ok(nodesMulti.cms_reg.x < nodesMulti.cms_alloc.x, 'CMS step 1 < step 2');
assert.ok(nodesMulti.cms_alloc.x < nodesMulti.cms_assess.x, 'CMS step 2 < step 3');
assert.ok(nodesMulti.cms_assess.x < nodesMulti.cms_determ.x, 'CMS step 3 < step 4');
assert.ok(nodesMulti.pubrec_reg.x < nodesMulti.pubrec_publish.x, 'PUBREC steps must increase in X');
assert.ok(nodesMulti.consult_notify.x < nodesMulti.consult_collate.x, 'CONSULT steps must increase in X');

// 5. Facing Workflow Band: Core capabilities sit strictly above process steps, branch capabilities sit strictly below
const cmsMaxCapBottom = Math.max(
  nodesMulti.cms_wf.y + nodesMulti.cms_wf.height / 2,
  nodesMulti.cms_conditions.y + nodesMulti.cms_conditions.height / 2,
  nodesMulti.notify_dispatch.y + nodesMulti.notify_dispatch.height / 2,
  nodesMulti.doc_mgmt.y + nodesMulti.doc_mgmt.height / 2
);
const cmsMinProcTop = Math.min(
  nodesMulti.cms_reg.y - nodesMulti.cms_reg.height / 2,
  nodesMulti.cms_alloc.y - nodesMulti.cms_alloc.height / 2,
  nodesMulti.cms_assess.y - nodesMulti.cms_assess.height / 2,
  nodesMulti.cms_determ.y - nodesMulti.cms_determ.height / 2
);
assert.ok(cmsMaxCapBottom < cmsMinProcTop, 'CMS capabilities must sit strictly above CMS process steps in core container');

const portalMaxCapBottom = Math.max(
  nodesMulti.portal_forms.y + nodesMulti.portal_forms.height / 2,
  nodesMulti.identity_access.y + nodesMulti.identity_access.height / 2
);
const portalMinProcTop = Math.min(
  nodesMulti.portal_sub.y - nodesMulti.portal_sub.height / 2,
  nodesMulti.portal_validate.y - nodesMulti.portal_validate.height / 2
);
assert.ok(portalMaxCapBottom < portalMinProcTop, 'PORTAL capabilities must sit strictly above PORTAL process steps in core container');

const consultMaxProcBottom = Math.max(
  nodesMulti.consult_notify.y + nodesMulti.consult_notify.height / 2,
  nodesMulti.consult_collate.y + nodesMulti.consult_collate.height / 2
);
const consultMinCapTop = Math.min(
  nodesMulti.cons_rules.y - nodesMulti.cons_rules.height / 2,
  nodesMulti.email_gateway.y - nodesMulti.email_gateway.height / 2
);
assert.ok(consultMinCapTop > consultMaxProcBottom, 'CONSULT capabilities must sit strictly below CONSULT process steps in branch container');

// 6. Edge routing validation
// Intra-process edge is horizontal 2-point line
const ec1 = resultMulti.edges.find(e => e.id === 'ec1');
assert.strictEqual(ec1.points.length, 2, 'Intra-process edge has 2 points');
assert.strictEqual(ec1.points[0].y, ec1.points[1].y, 'Intra-process edge is strictly horizontal');

// Capability edge is 5-point non-directional orthogonal path
const eCap2 = resultMulti.edges.find(e => e.id === 'e_cap2');
assert.strictEqual(eCap2.isNonDirectional, true, 'Capability edge is marked non-directional');
assert.strictEqual(eCap2.points.length, 5, 'Capability edge has 5 orthogonal waypoints');

// Inter-container edge to branch has orthogonal step points (at least 4 waypoints)
const eInter3 = resultMulti.edges.find(e => e.id === 'e_inter3');
assert.ok(eInter3.points.length >= 4, 'Inter-container step down to branch has at least 4 points');

// Root DOMAIN bounding box fully encompasses all containers
const d = nodesMulti.DOMAIN;
const allContainerIds = ['PORTAL', 'CMS', 'PUBREC', 'CONSULT'];
for (const cId of allContainerIds) {
  const c = nodesMulti[cId];
  assert.ok(c.x - c.width / 2 >= d.x - d.width / 2, `${cId} left edge must be inside DOMAIN`);
  assert.ok(c.x + c.width / 2 <= d.x + d.width / 2, `${cId} right edge must be inside DOMAIN`);
  assert.ok(c.y - c.height / 2 >= d.y - d.height / 2, `${cId} top edge must be inside DOMAIN`);
  assert.ok(c.y + c.height / 2 <= d.y + d.height / 2, `${cId} bottom edge must be inside DOMAIN`);
}


// =========================================================================
// Suite 3: Polymorphic Map Lookup (ES6 Map in data4Layout.nodes)
// =========================================================================
const mockMapData = {
  nodes: new Map(Object.entries(mockData4LayoutSingle.nodes)),
  edges: mockData4LayoutSingle.edges,
};

const resultMap = runMatrixLayout(mockMapData);
assert.ok(resultMap.nodes instanceof Map, 'When input nodes is a Map, output nodes must be a Map');
assert.ok(resultMap.nodes.get('cms_reg'), 'cms_reg must be retrievable via Map.get()');
assert.strictEqual(resultMap.nodes.get('cms_reg').y, resultMap.nodes.get('cms_alloc').y, 'Process steps must be collinear via Map');
assert.ok(resultMap.nodes.cms_reg, 'cms_reg should also be accessible via property access');


// =========================================================================
// Suite 4: Defensive Handling of Empty / Null / Malformed Inputs
// =========================================================================
const emptyResults = [
  runMatrixLayout(null),
  runMatrixLayout(undefined),
  runMatrixLayout({}),
  runMatrixLayout({ nodes: {} }),
  runMatrixLayout({ nodes: null, edges: null }),
  runMatrixLayout({ nodes: new Map(), edges: [] }),
];

for (const res of emptyResults) {
  assert.ok(res, 'Must return a result object');
  assert.ok(res.nodes !== undefined, 'Result must have nodes');
  assert.ok(Array.isArray(res.edges), 'Result must have an edges array');
}

// Graph with nodes but no containers (orphan nodes without groups)
const uncontainedData = {
  nodes: {
    single_proc: { id: 'single_proc', width: 100, height: 40 },
  },
  edges: []
};
const uncontainedRes = runMatrixLayout(uncontainedData);
assert.ok(uncontainedRes.nodes.single_proc, 'Must return uncontained nodes without crashing');


// =========================================================================
// Suite 5: Mermaid Registration API
// =========================================================================
let registeredLoaders = null;
const mockMermaidValid = {
  registerLayoutLoaders: (loaders) => {
    registeredLoaders = loaders;
  }
};
registerMatrixLayout(mockMermaidValid);
assert.ok(registeredLoaders && registeredLoaders.matrix, 'Must register layout loader under "matrix" key');

// Test the registered loader callback
const loaderFn = registeredLoaders.matrix;
const loaderResult = await loaderFn();
assert.ok(typeof loaderResult.layout === 'function', 'Loader must return an object with layout function');

const asyncLayoutResult = loaderResult.layout(mockData4LayoutSingle);
assert.strictEqual(asyncLayoutResult.nodes.cms_reg.y, asyncLayoutResult.nodes.cms_alloc.y, 'Loaded layout function must execute matrix layout');

// Defensive registration calls
assert.doesNotThrow(() => registerMatrixLayout(null), 'Null mermaid must not throw');
assert.doesNotThrow(() => registerMatrixLayout({}), 'Mermaid without registerLayoutLoaders must not throw');
assert.doesNotThrow(() => registerMatrixLayout({ registerLayoutLoaders: 'invalid' }), 'Mermaid with invalid registerLayoutLoaders must not throw');


// =========================================================================
// Suite 6: Universal Environment Attachment (globalThis.MatrixLayout)
// =========================================================================
assert.ok(globalThis.MatrixLayout, 'globalThis.MatrixLayout must be defined on module load');
assert.strictEqual(typeof globalThis.MatrixLayout.runMatrixLayout, 'function');
assert.strictEqual(typeof globalThis.MatrixLayout.registerMatrixLayout, 'function');
assert.strictEqual(typeof globalThis.MatrixLayout.computeContainerMicroLayout, 'function');
assert.strictEqual(typeof globalThis.MatrixLayout.computeMacroLayout, 'function');
assert.strictEqual(typeof globalThis.MatrixLayout.routeMatrixEdges, 'function');
assert.ok(globalThis.MatrixLayout.CONFIG, 'CONFIG must be attached to MatrixLayout');


// =========================================================================
// Suite 7: Real Diagram Schema (SYSTEM wrapper, _CAPS, _DOMAIN, _REUSE, External Actors)
// =========================================================================
const realDiagramData = {
  nodes: {
    // Uncontained external actors
    applicant: { id: 'applicant', width: 120, height: 44 },
    public: { id: 'public', width: 120, height: 44 },

    // External systems subgraph
    EXT: { id: 'EXT', isGroup: true, children: ['natportal', 'mapping'] },
    natportal: { id: 'natportal', width: 160, height: 44, parentId: 'EXT' },
    mapping: { id: 'mapping', width: 160, height: 44, parentId: 'EXT' },

    // Root wrapper
    SYSTEM: { id: 'SYSTEM', isGroup: true, children: ['PORTAL', 'CMS'] },

    // Container 1: PORTAL
    PORTAL: { id: 'PORTAL', isGroup: true, parentId: 'SYSTEM', role: 'core', children: ['PORTAL_PROC', 'PORTAL_CAPS'] },
    PORTAL_PROC: { id: 'PORTAL_PROC', isGroup: true, parentId: 'PORTAL', children: ['portal_intake', 'portal_fees'] },
    portal_intake: { id: 'portal_intake', width: 140, height: 48, parentId: 'PORTAL_PROC' },
    portal_fees: { id: 'portal_fees', width: 140, height: 48, parentId: 'PORTAL_PROC' },

    PORTAL_CAPS: { id: 'PORTAL_CAPS', isGroup: true, parentId: 'PORTAL', children: ['PORTAL_DOMAIN', 'PORTAL_REUSE'] },
    PORTAL_DOMAIN: { id: 'PORTAL_DOMAIN', isGroup: true, parentId: 'PORTAL_CAPS', children: ['portal_fee_rules'] },
    portal_fee_rules: { id: 'portal_fee_rules', width: 140, height: 44, parentId: 'PORTAL_DOMAIN' },
    PORTAL_REUSE: { id: 'PORTAL_REUSE', isGroup: true, parentId: 'PORTAL_CAPS', children: ['identity_access'] },
    identity_access: { id: 'identity_access', width: 140, height: 44, parentId: 'PORTAL_REUSE' },

    // Container 2: CMS
    CMS: { id: 'CMS', isGroup: true, parentId: 'SYSTEM', role: 'core', children: ['CMS_PROC', 'CMS_CAPS'] },
    CMS_PROC: { id: 'CMS_PROC', isGroup: true, parentId: 'CMS', children: ['cms_reg', 'cms_alloc'] },
    cms_reg: { id: 'cms_reg', width: 140, height: 48, parentId: 'CMS_PROC' },
    cms_alloc: { id: 'cms_alloc', width: 140, height: 48, parentId: 'CMS_PROC' },

    CMS_CAPS: { id: 'CMS_CAPS', isGroup: true, parentId: 'CMS', children: ['CMS_DOMAIN', 'CMS_REUSE'] },
    CMS_DOMAIN: { id: 'CMS_DOMAIN', isGroup: true, parentId: 'CMS_CAPS', children: ['cms_wf'] },
    cms_wf: { id: 'cms_wf', width: 140, height: 44, parentId: 'CMS_DOMAIN' },
    CMS_REUSE: { id: 'CMS_REUSE', isGroup: true, parentId: 'CMS_CAPS', children: ['notify_dispatch'] },
    notify_dispatch: { id: 'notify_dispatch', width: 140, height: 44, parentId: 'CMS_REUSE' },
  },
  edges: [
    { id: 'e_ext1', start: 'applicant', end: 'portal_intake' },
    { id: 'e_proc1', start: 'portal_intake', end: 'portal_fees' },
    { id: 'e_cap1', start: 'portal_fees', end: 'portal_fee_rules' },
    { id: 'e_cap_to_cap', start: 'portal_fee_rules', end: 'identity_access' },
    { id: 'e_inter_core', start: 'portal_fees', end: 'cms_reg' },
  ]
};

const realResult = runMatrixLayout(realDiagramData);
const rNodes = realResult.nodes;

// SYSTEM wrapper not treated as a container, but has valid bounding box
assert.ok(rNodes.SYSTEM.width > 0, 'SYSTEM root wrapper must have positive width');
assert.ok(rNodes.SYSTEM.height > 0, 'SYSTEM root wrapper must have positive height');

// Containers PORTAL and CMS properly positioned on Tier 0
assert.strictEqual(rNodes.PORTAL.tier, 0);
assert.strictEqual(rNodes.CMS.tier, 0);
assert.strictEqual(rNodes.PORTAL.y, rNodes.CMS.y);
assert.ok(rNodes.PORTAL.x < rNodes.CMS.x);

// Compartment alias subgraphs positioned
assert.ok(rNodes.PORTAL_PROC.x !== undefined, 'PORTAL_PROC must have coordinates');
assert.ok(rNodes.PORTAL_CAPS.x !== undefined, 'PORTAL_CAPS alias must have coordinates');
assert.ok(rNodes.PORTAL_DOMAIN.x !== undefined, 'PORTAL_DOMAIN alias must have coordinates');
assert.ok(rNodes.PORTAL_REUSE.x !== undefined, 'PORTAL_REUSE alias must have coordinates');

// Process clearance: _PROC height includes header and padding
const pIntake = rNodes.portal_intake;
const procTop = pIntake.y - pIntake.height / 2 - CONFIG.subgraphHeaderHeight - CONFIG.subgraphPaddingY;
const procBottom = pIntake.y + pIntake.height / 2 + CONFIG.subgraphPaddingY;
assert.strictEqual(rNodes.PORTAL_PROC.height, procBottom - procTop, 'PORTAL_PROC must include header and padding clearance');

// External uncontained nodes have valid coordinates
assert.ok(Number.isFinite(rNodes.applicant.x), 'applicant.x must be a finite number');
assert.ok(Number.isFinite(rNodes.applicant.y), 'applicant.y must be a finite number');
assert.ok(rNodes.applicant.x < rNodes.PORTAL.x - rNodes.PORTAL.width / 2, 'External applicant must sit to the left of PORTAL');

// Edge classifications
const edgeCapToCap = realResult.edges.find(e => e.id === 'e_cap_to_cap');
assert.strictEqual(edgeCapToCap.type, 'generic', 'Intra-container cap-to-cap edge must be classified as generic, not capability_use');

const edgeProc1 = realResult.edges.find(e => e.id === 'e_proc1');
assert.strictEqual(edgeProc1.type, 'intra_process', 'Process-to-process edge must be intra_process');

const edgeCap1 = realResult.edges.find(e => e.id === 'e_cap1');
assert.strictEqual(edgeCap1.type, 'capability_use', 'Process-to-cap edge must be capability_use');

const edgeInter = realResult.edges.find(e => e.id === 'e_inter_core');
assert.strictEqual(edgeInter.type, 'inter_container', 'Portal to CMS edge must be inter_container');


// =========================================================================
// Suite 8: Cyclic Parent Reference Guard
// =========================================================================
const cyclicData = {
  nodes: {
    c1: { id: 'c1', isGroup: true, parentId: 'c2' },
    c2: { id: 'c2', isGroup: true, parentId: 'c1' },
    node_a: { id: 'node_a', parentId: 'c1' },
  },
  edges: []
};

assert.doesNotThrow(() => {
  runMatrixLayout(cyclicData);
}, 'runMatrixLayout must not crash or infinite-loop on cyclic parent references');


// =========================================================================
// Suite 9: Barycentric Ordering & Non-Overlapping Clearance for Actors and EXT
// =========================================================================
{
  const diagramWithActorsAndExt = {
    nodes: {
      // Actors
      applicant: { id: 'applicant', width: 120, height: 44 },
      public: { id: 'public', width: 120, height: 44 },
      consultees: { id: 'consultees', width: 120, height: 44 },

      // External systems subgraph
      EXT: { id: 'EXT', isGroup: true, children: ['mapping', 'opendata', 'natportal', 'titlereg'] },
      mapping: { id: 'mapping', width: 140, height: 48, parentId: 'EXT' },
      opendata: { id: 'opendata', width: 140, height: 48, parentId: 'EXT' },
      natportal: { id: 'natportal', width: 140, height: 48, parentId: 'EXT' },
      titlereg: { id: 'titlereg', width: 140, height: 48, parentId: 'EXT' },

      // Containers
      PORTAL: { id: 'PORTAL', isGroup: true, role: 'core', children: ['PORTAL_PROC'] },
      PORTAL_PROC: { id: 'PORTAL_PROC', isGroup: true, parentId: 'PORTAL', children: ['portal_intake'] },
      portal_intake: { id: 'portal_intake', width: 140, height: 48, parentId: 'PORTAL_PROC' },

      CMS: { id: 'CMS', isGroup: true, role: 'core', children: ['CMS_PROC', 'CMS_CAPS'] },
      CMS_PROC: { id: 'CMS_PROC', isGroup: true, parentId: 'CMS', children: ['cms_assess'] },
      cms_assess: { id: 'cms_assess', width: 140, height: 48, parentId: 'CMS_PROC' },
      CMS_CAPS: { id: 'CMS_CAPS', isGroup: true, parentId: 'CMS', children: ['CMS_REUSE'] },
      CMS_REUSE: { id: 'CMS_REUSE', isGroup: true, parentId: 'CMS_CAPS', children: ['CMS_gis'] },
      CMS_gis: { id: 'CMS_gis', width: 140, height: 44, parentId: 'CMS_REUSE' },

      PUBREC: { id: 'PUBREC', isGroup: true, role: 'core', children: ['PUBREC_PROC'] },
      PUBREC_PROC: { id: 'PUBREC_PROC', isGroup: true, parentId: 'PUBREC', children: ['pubrec_reg', 'pubrec_data'] },
      pubrec_reg: { id: 'pubrec_reg', width: 140, height: 48, parentId: 'PUBREC_PROC' },
      pubrec_data: { id: 'pubrec_data', width: 140, height: 48, parentId: 'PUBREC_PROC' },

      CONSULT: { id: 'CONSULT', isGroup: true, role: 'branch', children: ['CONSULT_PROC'] },
      CONSULT_PROC: { id: 'CONSULT_PROC', isGroup: true, parentId: 'CONSULT', children: ['consult_public', 'consult_statutory'] },
      consult_public: { id: 'consult_public', width: 140, height: 48, parentId: 'CONSULT_PROC' },
      consult_statutory: { id: 'consult_statutory', width: 140, height: 48, parentId: 'CONSULT_PROC' },
    },
    edges: [
      // Actors connected at different elevations
      { id: 'e_app', start: 'applicant', end: 'portal_intake' },
      { id: 'e_pub', start: 'public', end: 'consult_public' },
      { id: 'e_con', start: 'consultees', end: 'consult_statutory' },

      // External systems connected across diagram
      { id: 'e_map', start: 'CMS_gis', end: 'mapping' },
      { id: 'e_nat', start: 'natportal', end: 'portal_intake' },
      { id: 'e_title', start: 'cms_assess', end: 'titlereg' },
      { id: 'e_open1', start: 'pubrec_reg', end: 'opendata' },
      { id: 'e_open2', start: 'pubrec_data', end: 'opendata' },
    ]
  };

  const res = runMatrixLayout(diagramWithActorsAndExt);
  const nodes = res.nodes;

  // 1. Barycentric ordering within Actors
  assert.ok(nodes.applicant.y < nodes.public.y, 'applicant must be placed above public based on connection elevation');
  assert.ok(nodes.public.y < nodes.consultees.y, 'public must be placed above consultees based on western branch progression');

  // 2. Inter-node spacing within Actors
  const actor1To2Gap = (nodes.public.y - nodes.public.height / 2) - (nodes.applicant.y + nodes.applicant.height / 2);
  const actor2To3Gap = (nodes.consultees.y - nodes.consultees.height / 2) - (nodes.public.y + nodes.public.height / 2);
  assert.ok(actor1To2Gap >= 32, `Actor gap between applicant and public (${actor1To2Gap}px) must be >= 32px`);
  assert.ok(actor2To3Gap >= 32, `Actor gap between public and consultees (${actor2To3Gap}px) must be >= 32px`);

  // 3. Guaranteed clearance between lowest actor and EXT container top
  const lowestActorBottom = nodes.consultees.y + nodes.consultees.height / 2;
  const extTop = nodes.EXT.y - nodes.EXT.height / 2;
  const clearance = extTop - lowestActorBottom;
  assert.ok(clearance >= 48, `Clearance between lowest actor and EXT top (${clearance}px) must be >= 48px`);

  // 4. Barycentric ordering within External Systems
  assert.ok(nodes.mapping.y < nodes.natportal.y, 'mapping must sit above natportal (mapping connects to upper cap row)');
  assert.ok(nodes.natportal.y < nodes.opendata.y, 'natportal must sit above opendata based on connected Y coordinate');
  assert.ok(nodes.opendata.y < nodes.titlereg.y, 'opendata must sit above titlereg based on connected Y coordinate');

  // 5. Inter-node spacing within External Systems
  const extNodes = [nodes.mapping, nodes.natportal, nodes.opendata, nodes.titlereg];
  for (let i = 0; i < extNodes.length - 1; i++) {
    const gap = (extNodes[i + 1].y - extNodes[i + 1].height / 2) - (extNodes[i].y + extNodes[i].height / 2);
    assert.ok(gap >= 32, `External nodes gap between ${extNodes[i].id} and ${extNodes[i + 1].id} (${gap}px) must be >= 32px`);
  }
}

// =========================================================================
// Suite 10: Perimeter Envelope Mermaid Generation
// =========================================================================
{
  const rendererCode = fs.readFileSync('gds-local/js/diagram-renderer.js', 'utf8');
  const sandbox = { window: {}, document: {}, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(rendererCode, sandbox);
  const DiagramRenderer = sandbox.DiagramRenderer || sandbox.window.DiagramRenderer;
  assert.ok(DiagramRenderer, 'DiagramRenderer must be defined');

  const testData = {
    meta: { system: 'Planning' },
    actors: [
      { id: 'applicant', label: 'Applicant', containers: ['INGRESS_REF', 'EGRESS_REF'], containerOverrides: { INGRESS_REF: { label: 'Applicant (Sub)' }, EGRESS_REF: { label: 'Applicant (Dec)' } } },
      { id: 'consultees', label: 'Consultees', containers: ['CONSULT_REF'] },
    ],
    external: [
      { id: 'natportal', label: 'Nat Portal', containers: ['INGRESS_REF'] },
      { id: 'mapping', label: 'Mapping', containers: ['CONSULT_REF'] },
      { id: 'opendata', label: 'Open Data', containers: ['EGRESS_REF'] },
    ],
    containers: [
      { id: 'PORTAL', label: 'Portal', role: 'core', componentIds: ['p1'] },
      { id: 'CMS', label: 'Case Management', role: 'core', componentIds: ['c1'] },
      { id: 'INGRESS_REF', label: 'Ingress and Reference', role: 'perimeter', position: 'west', componentIds: ['applicant', 'natportal'] },
      { id: 'CONSULT_REF', label: 'Consult and Reference', role: 'perimeter', position: 'north', componentIds: ['consultees', 'mapping'] },
      { id: 'EGRESS_REF', label: 'Egress and Reference', role: 'perimeter', position: 'east', componentIds: ['applicant', 'opendata'] },
    ],
    components: [
      { id: 'p1', label: 'Intake', type: 'process', containers: ['PORTAL'] },
      { id: 'c1', label: 'Reg', type: 'process', containers: ['CMS'] },
    ],
    relationships: [
      { from: 'INGRESS_REF_applicant', to: 'p1', type: 'primary' },
    ]
  };

  const renderer = new DiagramRenderer({ data: testData, containers: testData.containers.map(c => c.id) });
  const mmd = renderer.generateMermaid(testData, 'container', { PORTAL: 'expanded', CMS: 'expanded', INGRESS_REF: 'expanded', CONSULT_REF: 'expanded', EGRESS_REF: 'expanded' });

  assert.ok(mmd.includes('subgraph INGRESS_REF'), 'Must generate INGRESS_REF subgraph');
  assert.ok(mmd.includes('subgraph INGRESS_REF_ACTORS'), 'Must generate INGRESS_REF_ACTORS subgraph');
  assert.ok(mmd.includes('subgraph INGRESS_REF_EXT'), 'Must generate INGRESS_REF_EXT subgraph');
  assert.ok(mmd.includes('INGRESS_REF_applicant(["Applicant (Sub)"])'), 'Must generate INGRESS_REF_applicant with override label');
  assert.ok(mmd.includes('natportal["Nat Portal"]'), 'Must generate single-container natportal node');

  // Verify SYSTEM boundary excludes perimeter containers
  const systemStart = mmd.indexOf('subgraph SYSTEM');
  const systemEnd = mmd.indexOf('end\n\n  // Relationships', systemStart);
  assert.ok(systemStart !== -1, 'SYSTEM boundary must exist');
  const systemBlock = mmd.substring(systemStart, systemEnd !== -1 ? systemEnd : mmd.length);
  assert.ok(systemBlock.includes('subgraph PORTAL'), 'SYSTEM contains PORTAL');
  assert.ok(systemBlock.includes('subgraph CMS'), 'SYSTEM contains CMS');
  assert.ok(!systemBlock.includes('subgraph INGRESS_REF'), 'SYSTEM must NOT contain INGRESS_REF');
  assert.ok(!systemBlock.includes('subgraph CONSULT_REF'), 'SYSTEM must NOT contain CONSULT_REF');
  assert.ok(!systemBlock.includes('subgraph EGRESS_REF'), 'SYSTEM must NOT contain EGRESS_REF');

  // Verify click directives and class assignments
  assert.ok(mmd.includes('click INGRESS_REF_applicant call showDetail()'), 'Must attach click directive to INGRESS_REF_applicant');
  assert.ok(mmd.includes('click natportal call showDetail()'), 'Must attach click directive to natportal');
  assert.ok(/class [^\n]*INGRESS_REF_applicant[^\n]* person/.test(mmd), 'Must assign person class to INGRESS_REF_applicant');
  assert.ok(/class [^\n]*natportal[^\n]* external/.test(mmd), 'Must assign external class to natportal');

  // Verify resolveLabel with multi-container and single-container entities
  const resolvedApplicant = renderer.resolveLabel(testData, 'INGRESS_REF_applicant');
  assert.strictEqual(resolvedApplicant.label, 'Applicant (Sub)');
  assert.strictEqual(resolvedApplicant.container, 'INGRESS_REF');

  const resolvedNatportal = renderer.resolveLabel(testData, 'natportal');
  assert.strictEqual(resolvedNatportal.label, 'Nat Portal');
  assert.strictEqual(resolvedNatportal.container, 'INGRESS_REF');

  const resolvedConsultees = renderer.resolveLabel(testData, 'consultees');
  assert.strictEqual(resolvedConsultees.label, 'Consultees');
  assert.strictEqual(resolvedConsultees.container, 'CONSULT_REF');
}

console.log('✅ Task 5 master pipeline test passed (all suites, including quality review suites)!');


