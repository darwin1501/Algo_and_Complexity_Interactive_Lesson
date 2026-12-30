import test from 'node:test';
import assert from 'node:assert/strict';
import { patterns, buildSteps } from '../Midterm/space-complexity-model.mjs';
import { discover } from '../scripts/discover.mjs';
import { fileURLToPath } from 'node:url';

test('space traces use valid code lines and reach the expected peak', () => {
  for (const [key, pattern] of Object.entries(patterns)) {
    for (const n of [1, 2, 5, 10, pattern.max || 50]) {
      const steps = buildSteps(key, n);
      const expected = {constant:2, linear:n, quadratic:n*n, factorial:n,
        logarithmic:Math.floor(Math.log2(n))+1}[key];
      assert.equal(Math.max(...steps.map(s => s.count)), expected, key + ' n=' + n);
      assert.equal(steps[0].count, 0);
      assert.equal(steps.at(-1).count, 0);
      for (const step of steps) {
        assert.ok(step.line >= 0 && step.line < pattern.code.length);
        assert.ok(step.count >= 0 && step.filled <= step.count);
        if (pattern.unit === 'stack frames') assert.equal(step.count, step.frames.length);
      }
    }
  }
});

test('array and matrix allocation precede writes; recursion unwinds in reverse order', () => {
  for (const key of ['linear', 'quadratic']) {
    const steps = buildSteps(key, 5);
    assert.equal(steps[1].count, key === 'linear' ? 5 : 25);
    assert.equal(steps[1].filled, 0);
    assert.equal(steps.at(-2).filled, steps[1].count);
  }
  const trace = buildSteps('logarithmic', 9);
  assert.deepEqual(trace.filter(s => s.count && s.text.startsWith('Enter')).map(s => s.frames.at(-1)), [9,4,2,1]);
  assert.deepEqual(trace.slice(-4).map(s => s.count), [3,2,1,0]);
  assert.throws(() => buildSteps('missing', 1), RangeError);
  for (const n of [0, 1.5, 100001, NaN]) assert.throws(() => buildSteps('linear', n), RangeError);
  assert.throws(() => buildSteps('factorial', 21), RangeError);
});

test('space lesson is discovered under the existing Midterm navigation', async () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const {subjects} = await discover(root);
  const lesson = subjects.flatMap(s => s.lessons).find(l => l.filename === 'space-complexity-lab.html');
  assert.equal(lesson?.term, 'Midterm');
  assert.equal(lesson?.url, '/Midterm/space-complexity-lab.html');
});
