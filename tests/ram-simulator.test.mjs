import test from 'node:test';
import assert from 'node:assert/strict';
import { MB, GB, estimateBytes, normalizeConfig, snapshot, formatMemory, allocationAt, estimateBreakdown } from '../Midterm/ram-simulator-model.mjs';
import { buildSteps } from '../Midterm/space-complexity-model.mjs';

test('estimates account for simplified Java layout and growth', () => {
  assert.equal(estimateBytes('constant', 1), estimateBytes('constant', 100000));
  assert.equal(estimateBytes('linear', 10), 68);
  assert.match(estimateBreakdown('linear', 10), /68 B$/);
  assert.equal(estimateBytes('quadratic', 3), 144);
  assert.equal(estimateBytes('logarithmic', 8), 256);
  assert.equal(estimateBytes('logarithmic', 16), 320);
  assert.equal(estimateBytes('factorial', 20), 1280);
  assert.ok(estimateBytes('quadratic', 10000) > 90 * estimateBytes('quadratic', 1000));
  assert.throws(() => estimateBytes('factorial', 21), RangeError);
  assert.throws(() => estimateBytes('linear', 100001), RangeError);
  assert.throws(() => estimateBytes('unknown', 1), RangeError);
});

test('RAM accounting, pressure, release and capacity limits stay consistent', () => {
  const config = normalizeConfig({capacity:4, osMB:2048, backgroundMB:1536});
  const request = estimateBytes('quadratic', 16384);
  const fail = snapshot(config, request, 1);
  assert.equal(fail.available, 512 * MB);
  assert.equal(fail.fits, false);
  assert.equal(fail.allocated, 0);
  assert.equal(fail.shortage, request - 512 * MB);
  const closed = normalizeConfig({capacity:4, osMB:2048, backgroundMB:0});
  const success = snapshot(closed, request, 1);
  assert.equal(success.fits, true);
  assert.equal(success.remaining + success.used, 4 * GB);
  assert.equal(snapshot(closed, request, 0).remaining, 2 * GB);
  const limited = normalizeConfig({capacity:2, osMB:2048, backgroundMB:900});
  assert.equal(limited.background, 0);
  assert.equal(snapshot(limited, 8).available, 0);
  assert.equal(formatMemory(512 * MB), '512 MB');
  assert.equal(formatMemory(GB), '1 GB');
  assert.deepEqual([0,.15,.55,.75,1].map(allocationAt), [0,0,1,1,0]);
});

test('large walkthroughs remain bounded and retain exact peaks', () => {
  for (const key of ['constant','linear','quadratic','logarithmic']) {
    const steps = buildSteps(key, 100000);
    assert.ok(steps.length <= 54);
    const peak = Math.max(...steps.map(s => s.count));
    assert.equal(peak, {constant:2, linear:100000, quadratic:10000000000,
      logarithmic:Math.floor(Math.log2(100000))+1}[key]);
    assert.equal(steps.at(-1).count, 0);
  }
});
