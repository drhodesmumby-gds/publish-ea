import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

const dataUrl = new URL('../js/diagrams/dm-data.js', import.meta.url);
const code = fs.readFileSync(dataUrl, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const dmData = sandbox.window.DM_DATA;
assert.ok(dmData, 'DM_DATA must be defined on window');
assert.ok(Array.isArray(dmData.containers), 'containers must be an array');

const validRoles = new Set(['core', 'branch', 'satellite']);

for (const container of dmData.containers) {
  assert.ok(container.id, 'Container must have an id');
  assert.ok(container.label, `Container ${container.id} must have a label`);
  assert.ok(validRoles.has(container.role), `Container ${container.id} must have a valid role: got ${container.role}`);
}

import { expandArchetypeRelationships } from '../js/diagrams/matrix-layout.js';

// Verify specific assignments for Planning DM
const portal = dmData.containers.find(c => c.id === 'PORTAL');
const cms = dmData.containers.find(c => c.id === 'CMS');
const consult = dmData.containers.find(c => c.id === 'CONSULT');
const enforce = dmData.containers.find(c => c.id === 'ENFORCE');
const pubrec = dmData.containers.find(c => c.id === 'PUBREC');

assert.ok(portal, 'PORTAL container must be present');
assert.ok(cms, 'CMS container must be present');
assert.ok(consult, 'CONSULT container must be present');
assert.ok(enforce, 'ENFORCE container must be present');
assert.ok(pubrec, 'PUBREC container must be present');

assert.strictEqual(portal.role, 'core');
assert.strictEqual(cms.role, 'core');
assert.strictEqual(consult.role, 'branch');
assert.strictEqual(enforce.role, 'branch');
assert.strictEqual(pubrec.role, 'core');

// =========================================================================
// Suite 5: Archetype-Level vs Context-Level Edge Expansion
// =========================================================================
{
  const rawRelationships = [
    // Archetype source block with universal edges and additive container-specific edges
    {
      source: 'gis',
      edges: [
        { to: 'mapping', type: 'external' },
      ],
      containers: {
        CMS: [
          { to: 'titlereg', type: 'external' },
        ],
      },
    },
    // Intra-container uses relationship with archetype target
    { from: 'cms_assess', to: 'gis', type: 'uses' },
  ];
  const components = [
    { id: 'gis', type: 'reusable', containers: ['PORTAL', 'CMS', 'PUBREC'] },
    { id: 'cms_assess', type: 'process', containers: ['CMS'] },
  ];
  const activeContainers = ['PORTAL', 'CMS', 'PUBREC'];

  const expanded = expandArchetypeRelationships(rawRelationships, components, activeContainers);
  assert.strictEqual(expanded.length, 5, 'Must expand universal archetype edge to 3 instances plus contextual edge and uses edge');
  assert.ok(expanded.some(e => (e.start === 'PORTAL_gis' || e.from === 'PORTAL_gis') && (e.end === 'mapping' || e.to === 'mapping')));
  assert.ok(expanded.some(e => (e.start === 'CMS_gis' || e.from === 'CMS_gis') && (e.end === 'mapping' || e.to === 'mapping')));
  assert.ok(expanded.some(e => (e.start === 'PUBREC_gis' || e.from === 'PUBREC_gis') && (e.end === 'mapping' || e.to === 'mapping')));
  assert.ok(expanded.some(e => (e.start === 'CMS_gis' || e.from === 'CMS_gis') && (e.end === 'titlereg' || e.to === 'titlereg')));
  assert.ok(expanded.some(e => (e.start === 'cms_assess' || e.from === 'cms_assess') && (e.end === 'CMS_gis' || e.to === 'CMS_gis')));

  // Verify backward-compatibility with flat relationships
  const flatRelationships = [
    { from: 'gis', to: 'mapping', type: 'external' },
    { from: 'CMS_gis', to: 'titlereg', type: 'external' },
  ];
  const expandedFlat = expandArchetypeRelationships(flatRelationships, components, activeContainers);
  assert.strictEqual(expandedFlat.length, 4);
}

console.log('✅ Task 1 schema classification and archetype expansion test passed!');
