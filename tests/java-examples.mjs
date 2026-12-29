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
  constant:'Value: 42', log:'Index: -1', linear:'Index: -1',
  linearithmic:'Sorted 10 values.\nFirst: 1', square:'Pairs: 25',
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
    console.log('Passed', example.key);
  }
} finally { await rm(root, {recursive:true, force:true}); }
