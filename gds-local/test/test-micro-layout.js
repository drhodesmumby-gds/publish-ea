import assert from 'node:assert';
import { computeContainerMicroLayout } from '../js/diagrams/matrix-layout.js';

const mockContainer = {
  id: 'CMS',
  label: 'Case Management',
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

// 3. Capabilities must sit strictly below the process row
const maxProcBottom = Math.max(...result.processNodes.map(n => n.y + n.height / 2));
const minCapTop = Math.min(
  ...result.domainCapNodes.map(n => n.y - n.height / 2),
  ...result.reuseCapNodes.map(n => n.y - n.height / 2)
);
assert.ok(minCapTop > maxProcBottom, 'Capabilities must sit strictly below process steps');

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

console.log('✅ Task 2 micro-layout test passed!');
