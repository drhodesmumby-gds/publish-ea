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

console.log('✅ Task 1 schema classification test passed!');
