import test from 'node:test';
import assert from 'node:assert/strict';
import '../Midterm/time-complexity-visual-steps.js';

const viz=globalThis.AlgorithmVisualSteps;
const run=(key, values, target=7, index=values.length-1) => [...viz.steps(key, values, target, index)];
const data=[8,3,6,2,9,4,7,1];

test('datasets are deterministic, distinct, and fit every visual limit', () => {
  for (let n=1;n<=16;n++) {
    assert.equal(viz.generateData(n).length,n);
    const a=viz.generateData(n,42);
    assert.deepEqual(a,viz.generateData(n,42));
    assert.equal(new Set(a).size,n);
  }
});

test('direct access and searches show actual checks and ranges', () => {
  const direct=run('constant',data,7,2);
  assert.equal(direct.length,1);
  assert.equal(direct[0].values[direct[0].found],6);
  const linear=run('linear',data,7);
  assert.equal(linear.length,7);
  assert.equal(linear.at(-1).found,6);
  assert.equal(linear.at(-1).comparisons,7);
  const binary=run('log',data,7);
  assert.deepEqual(binary[0].values,[1,2,3,4,6,7,8,9]);
  assert.equal(binary.at(-1).values[binary.at(-1).found],7);
  assert.ok(binary.some(s=>s.eliminated.length>0));
  const absent=run('log',data,100).at(-1);
  assert.deepEqual(absent.range,[]);
  assert.equal(absent.eliminated.length,data.length);
});

test('bubble swaps and merge writes result in sorted data', () => {
  const bubble=run('bubble',data);
  assert.equal(bubble.at(-1).comparisons,28);
  assert.deepEqual(bubble.at(-1).values,[1,2,3,4,6,7,8,9]);
  assert.equal(bubble.at(-1).sorted.length,8);
  assert.ok(bubble.some(s=>s.moving.length===2));
  const inversions=data.reduce((n,x,i)=>n+data.slice(i+1).filter(y=>x>y).length,0);
  assert.equal(bubble.at(-1).swaps,inversions);
  const merge=run('linearithmic',data);
  assert.ok(merge.some(s=>s.groups.length===2));
  assert.ok(merge.some(s=>s.buffer.length>0));
  assert.deepEqual(merge.at(-1).values,[1,2,3,4,6,7,8,9]);
});

test('nested loops visit all ordered indices', () => {
  assert.equal(run('square',[1,2,3]).length,9);
  const cubic=run('cubic',[1,2,3]);
  assert.equal(cubic.length,27);
  assert.deepEqual(cubic.at(-1).coordinates,[2,2,2]);
});

test('Fibonacci branches and permutation generation match the algorithms', () => {
  const fib=run('exponential',[1,2,3,4,5]);
  assert.equal(fib.at(-1).tree.length,15);
  assert.equal(fib.at(-1).tree[0].value,5);
  assert.equal(fib.at(-1).processed,15);
  const permutations=run('factorial',[1,2,3,4]);
  assert.equal(permutations.at(-1).permutations,24);
  const results=permutations.filter(s=>s.operation.startsWith('Generated permutation'));
  assert.equal(new Set(results.map(s=>s.values.join(','))).size,24);
  assert.ok(permutations.at(-1).swaps>0);
});
