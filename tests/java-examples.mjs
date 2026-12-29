import vm from 'node:vm';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';

const context = {window:{}};
vm.runInNewContext(await readFile('Midterm/time-complexity-examples.js', 'utf8'), context);
const expected = {
  constant:'Value: 42', log:'Index: 7', linear:'Index: 7',
  linearithmic:'After sorting: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]', square:'Pairs: 25',
  bubble:'Sorted: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]',
  cubic:'Triples: 125', exponential:'Fibonacci: 55', factorial:'Total permutations: 24'
};
const run = promisify(execFile);
const root = await mkdtemp(path.join(os.tmpdir(), 'java-examples-'));
try {
  for (const example of context.window.GROWTH_EXAMPLES) {
    const dir = path.join(root, example.key);
    await mkdir(dir);
    const file = path.join(dir, 'Main.java');
    await writeFile(file, example.source);
    const {stdout} = await run('java', [file], {timeout:15000});
    assert.ok(stdout.trim().endsWith(expected[example.key]), example.key + ': ' + stdout);
    if (['constant', 'log', 'linear'].includes(example.key)) {
      assert.match(stdout, /Array: \[0, 1, 2, 3, 4, 5, 6, 7, 8, (?:9|42)\]/);
    }
    if (example.key === 'log') assert.match(stdout, /Search target: 7\nIndex: 7/);
    if (example.key === 'linearithmic') {
      assert.match(stdout, /Before sorting: \[10, 9, 8, 7, 6, 5, 4, 3, 2, 1\]/);
    }
    if (example.key === 'factorial') assert.match(stdout, /Starting array: \[1, 2, 3, 4\]/);
    if (['log', 'linear'].includes(example.key)) {
      for (const [target, index] of [[2, 2], [42, -1]]) {
        const source = example.source.replace('int n = 10;', 'int n = 5;')
          .replace('int target = 7;', 'int target = ' + target + ';');
        await writeFile(file, source);
        const result = await run('java', [file], {timeout:15000});
        assert.ok(result.stdout.trim().endsWith('Index: ' + index), result.stdout);
      }
    }
    console.log('Passed', example.key);
  }
} finally { await rm(root, {recursive:true, force:true}); }
