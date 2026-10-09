import assert from 'node:assert';
import { computeMacroLayout } from '../js/diagrams/matrix-layout.js';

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

console.log('✅ Task 3 macro-layout test passed!');
