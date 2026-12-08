import assert from 'node:assert';
import { CorridorLaneManager } from '../js/diagrams/matrix-layout.js';

// =========================================================================
// Test 1: Disjoint intervals share the same track (Greedy 1D packing)
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'horizontal', name: 'TestHighway' });
  mgr.registerSegment({ id: 's1', start: 0, end: 100 });
  mgr.registerSegment({ id: 's2', start: 120, end: 200 }); // Gap of 20px >= 16px default longitudinalGap

  mgr.solveTracks({ longitudinalGap: 16 });

  assert.strictEqual(mgr.getTrackCount(), 1, 'Disjoint non-overlapping segments must share 1 track');
  assert.strictEqual(mgr.getTrackIndex('s1'), 0, 's1 must be on track 0');
  assert.strictEqual(mgr.getTrackIndex('s2'), 0, 's2 must share track 0');
}

// =========================================================================
// Test 2: Overlapping intervals get allocated to separate parallel tracks
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'horizontal' });
  mgr.registerSegment({ id: 's1', start: 0, end: 150 });
  mgr.registerSegment({ id: 's2', start: 50, end: 200 }); // Collides with s1 on interval [50, 150]

  mgr.solveTracks();

  assert.strictEqual(mgr.getTrackCount(), 2, 'Overlapping segments must allocate 2 parallel tracks');
  assert.strictEqual(mgr.getTrackIndex('s1'), 0, 's1 assigned track 0');
  assert.strictEqual(mgr.getTrackIndex('s2'), 1, 's2 assigned track 1');
}

// =========================================================================
// Test 3: Confluence departure fork (shared source node shares track)
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'horizontal' });
  mgr.registerSegment({ id: 'fork1', start: 100, end: 200, srcId: 'proc_alloc', isFork: true });
  mgr.registerSegment({ id: 'fork2', start: 100, end: 300, srcId: 'proc_alloc', isFork: true });

  mgr.solveTracks();

  assert.strictEqual(mgr.getTrackCount(), 1, 'Segments sharing departure fork must share the same track');
  assert.strictEqual(mgr.getTrackIndex('fork1'), 0);
  assert.strictEqual(mgr.getTrackIndex('fork2'), 0);
}

// =========================================================================
// Test 4: Confluence arrival merge (shared destination node shares track)
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'horizontal' });
  mgr.registerSegment({ id: 'merge1', start: 50, end: 400, dstId: 'cap_notify', isMerge: true });
  mgr.registerSegment({ id: 'merge2', start: 150, end: 400, dstId: 'cap_notify', isMerge: true });

  mgr.solveTracks();

  assert.strictEqual(mgr.getTrackCount(), 1, 'Segments sharing arrival merge must share the same track');
  assert.strictEqual(mgr.getTrackIndex('merge1'), 0);
  assert.strictEqual(mgr.getTrackIndex('merge2'), 0);
}

// =========================================================================
// Test 5: Conflict prohibition (distinct src and dst cannot share track if overlapping)
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'horizontal' });
  mgr.registerSegment({ id: 'e1', start: 100, end: 250, srcId: 'nodeA', dstId: 'nodeB' });
  mgr.registerSegment({ id: 'e2', start: 150, end: 300, srcId: 'nodeC', dstId: 'nodeD' });

  mgr.solveTracks();

  assert.strictEqual(mgr.getTrackCount(), 2, 'Distinct edges overlapping longitudinally must not share tracks');
  assert.notStrictEqual(mgr.getTrackIndex('e1'), mgr.getTrackIndex('e2'));
}

// =========================================================================
// Test 6: Elastic pitch and centering formula
// =========================================================================
{
  const centerCoord = 100;
  const mgr = new CorridorLaneManager({ direction: 'horizontal' });

  // 1 Track
  mgr.registerSegment({ id: 'single', start: 0, end: 100 });
  mgr.solveTracks({ minPitch: 14, defaultPitch: 16 });
  assert.strictEqual(mgr.getCoordinate('single', centerCoord), 100, 'K=1 should align exactly on centerCoord');

  // 2 Tracks
  const mgr2 = new CorridorLaneManager({ direction: 'horizontal' });
  mgr2.registerSegment({ id: 't0', start: 0, end: 100 });
  mgr2.registerSegment({ id: 't1', start: 20, end: 120 });
  mgr2.solveTracks({ minPitch: 14, defaultPitch: 16 });
  assert.strictEqual(mgr2.getTrackCount(), 2);
  // Center is 100, K=2, pitch=16 -> offset = -8, +8 -> 92, 108
  assert.strictEqual(mgr2.getCoordinate('t0', centerCoord), 92);
  assert.strictEqual(mgr2.getCoordinate('t1', centerCoord), 108);
  assert.strictEqual(mgr2.getCoordinate('t1', centerCoord) - mgr2.getCoordinate('t0', centerCoord), 16, 'Pitch must be 16px');

  // Minimum pitch enforcement (>= 14px)
  const coordA = mgr2.getCoordinate('t0', centerCoord, { minPitch: 20 });
  const coordB = mgr2.getCoordinate('t1', centerCoord, { minPitch: 20 });
  assert.strictEqual(coordB - coordA, 20, 'Pitch must respect minPitch floor');

  // 3 Tracks (odd track count symmetric centering)
  const mgr3 = new CorridorLaneManager({ direction: 'horizontal' });
  mgr3.registerSegment({ id: 'k0', start: 100, end: 0 }); // Reversed start > end
  mgr3.registerSegment({ id: 'k1', start: 20, end: 120 });
  mgr3.registerSegment({ id: 'k2', start: 40, end: 140 });
  mgr3.solveTracks({ minPitch: 14, defaultPitch: 14 }); // Test resolved pitch 14 preserves on default getCoordinate
  assert.strictEqual(mgr3.getTrackCount(), 3);
  assert.strictEqual(mgr3.getCoordinate('k1', centerCoord), 100, 'Middle track (k=1) must sit exactly on center');
  assert.strictEqual(mgr3.getCoordinate('k0', centerCoord), 86, 'Track 0 sits at center - 14px');
  assert.strictEqual(mgr3.getCoordinate('k2', centerCoord), 114, 'Track 2 sits at center + 14px');
}

// =========================================================================
// Test 7: Empty manager, unregistered segments, and non-finite coordinates
// =========================================================================
{
  const mgr = new CorridorLaneManager({ direction: 'vertical' });
  mgr.registerSegment({ id: 'invalid_nan', start: NaN, end: 100 });
  mgr.registerSegment({ id: 'invalid_undef', start: 50, end: undefined });
  mgr.solveTracks();
  assert.strictEqual(mgr.getTrackCount(), 0, 'Invalid non-finite segments must not be registered');
  assert.strictEqual(mgr.getCoordinate('nonexistent', 250), 250, 'Nonexistent segment should fallback to center');
}

console.log('✅ Task 1 CorridorLaneManager unit tests passed!');
