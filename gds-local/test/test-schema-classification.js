import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

const dataUrl = new URL('../js/diagrams/dm-data.js', import.meta.url);
const code = fs.readFileSync(dataUrl, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const dmData = JSON.parse(JSON.stringify(sandbox.window.DM_DATA));
assert.ok(dmData, 'DM_DATA must be defined on window');
assert.ok(Array.isArray(dmData.containers), 'containers must be an array');

const validRoles = new Set(['core', 'branch', 'satellite', 'perimeter']);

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

// =========================================================================
// Suite 6: Perimeter Container & Multi-Container Actor Archetype Schema
// =========================================================================
{
  const validRolesWithPerimeter = new Set(['core', 'branch', 'satellite', 'perimeter']);
  for (const container of dmData.containers) {
    assert.ok(validRolesWithPerimeter.has(container.role), `Container ${container.id} has invalid role: ${container.role}`);
  }

  const ingress = dmData.containers.find(c => c.id === 'INGRESS_REF');
  const consultRef = dmData.containers.find(c => c.id === 'CONSULT_REF');
  const egress = dmData.containers.find(c => c.id === 'EGRESS_REF');

  assert.ok(ingress, 'INGRESS_REF container must exist');
  assert.ok(consultRef, 'CONSULT_REF container must exist');
  assert.ok(egress, 'EGRESS_REF container must exist');

  assert.strictEqual(ingress.role, 'perimeter');
  assert.strictEqual(ingress.position, 'west');
  assert.strictEqual(consultRef.role, 'perimeter');
  assert.strictEqual(consultRef.position, 'north');
  assert.strictEqual(egress.role, 'perimeter');
  assert.strictEqual(egress.position, 'east');

  // Verify Actor multi-container definitions
  const applicant = dmData.actors.find(a => a.id === 'applicant');
  const publicActor = dmData.actors.find(a => a.id === 'public');
  const consultees = dmData.actors.find(a => a.id === 'consultees');

  assert.ok(applicant && Array.isArray(applicant.containers), 'applicant must have containers array');
  assert.deepStrictEqual(applicant.containers, ['INGRESS_REF', 'EGRESS_REF']);
  assert.ok(applicant.containerOverrides?.INGRESS_REF?.label, 'applicant must have INGRESS_REF label override');
  assert.ok(applicant.containerOverrides?.EGRESS_REF?.label, 'applicant must have EGRESS_REF label override');

  assert.ok(publicActor && Array.isArray(publicActor.containers), 'public must have containers array');
  assert.deepStrictEqual(publicActor.containers, ['CONSULT_REF', 'EGRESS_REF']);
  assert.ok(publicActor.containerOverrides?.CONSULT_REF?.label, 'public must have CONSULT_REF label override');
  assert.ok(publicActor.containerOverrides?.EGRESS_REF?.label, 'public must have EGRESS_REF label override');

  assert.ok(consultees && Array.isArray(consultees.containers));
  assert.deepStrictEqual(consultees.containers, ['CONSULT_REF']);

  // Verify External systems
  const natportal = dmData.external.find(e => e.id === 'natportal');
  const mapping = dmData.external.find(e => e.id === 'mapping');
  const titlereg = dmData.external.find(e => e.id === 'titlereg');
  const opendata = dmData.external.find(e => e.id === 'opendata');

  assert.deepStrictEqual(natportal.containers, ['INGRESS_REF']);
  assert.deepStrictEqual(mapping.containers, ['CONSULT_REF']);
  assert.deepStrictEqual(titlereg.containers, ['CONSULT_REF']);
  assert.deepStrictEqual(opendata.containers, ['EGRESS_REF']);

  // Verify relationships resolve to perimeter endpoints
  const allEntities = [...dmData.components, ...dmData.actors, ...dmData.external];
  const expanded = expandArchetypeRelationships(dmData.relationships, allEntities);

  assert.ok(expanded.some(e => (e.start === 'INGRESS_REF_applicant' || e.from === 'INGRESS_REF_applicant') && (e.end === 'portal_intake' || e.to === 'portal_intake')), 'Ingress applicant edge must connect to portal_intake');
  assert.ok(expanded.some(e => (e.start === 'natportal' || e.from === 'natportal') && (e.end === 'portal_intake' || e.to === 'portal_intake')), 'natportal edge must connect to portal_intake');
  assert.ok(expanded.some(e => (e.start === 'CONSULT_REF_public' || e.from === 'CONSULT_REF_public') && (e.end === 'consult_public' || e.to === 'consult_public')), 'Public consultation edge must connect to consult_public');
  assert.ok(expanded.some(e => (e.start === 'consultees' || e.from === 'consultees') && (e.end === 'consult_statutory' || e.to === 'consult_statutory')), 'Consultees edge must connect to consult_statutory');
  assert.ok(expanded.some(e => (e.start === 'pubrec_register' || e.from === 'pubrec_register') && (e.end === 'EGRESS_REF_applicant' || e.to === 'EGRESS_REF_applicant')), 'Decision notice edge must connect to EGRESS_REF_applicant');
  assert.ok(expanded.some(e => (e.start === 'pubrec_register' || e.from === 'pubrec_register') && (e.end === 'EGRESS_REF_public' || e.to === 'EGRESS_REF_public')), 'Register inspection edge must connect to EGRESS_REF_public');
  assert.ok(expanded.some(e => (e.start === 'pubrec_register' || e.from === 'pubrec_register') && (e.end === 'opendata' || e.to === 'opendata')), 'Register opendata edge must connect to opendata');
  assert.ok(expanded.some(e => (e.start === 'pubrec_data' || e.from === 'pubrec_data') && (e.end === 'opendata' || e.to === 'opendata')), 'Data opendata edge must connect to opendata');
}

console.log('✅ Task 1 schema classification and archetype expansion test passed!');
