import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { patterns } from '../Midterm/space-complexity-model.mjs';

const run = promisify(execFile);
const dir = await mkdtemp(path.join(os.tmpdir(), 'space-java-'));
try {
  const source = 'public class SpaceExamples {\n' +
    Object.values(patterns).map(p => p.code.join('\n')).join('\n') +
    '\npublic static void main(String[] args) {' +
    '\nif (sumArray(new int[]{1,2,3,4,5}) != 15) throw new AssertionError();' +
    '\nif (sumWithBuffer(new int[]{1,2,3,4,5}) != 15) throw new AssertionError();' +
    '\nif (sumGrid(3) != 18 || halve(8) != 3 || halve(1) != 0) throw new AssertionError();' +
    '\nif (factorial(20) != 2432902008176640000L || factorial(1) != 1) throw new AssertionError();' +
    '\nSystem.out.println("All space examples passed");\n}\n}';
  const file = path.join(dir, 'SpaceExamples.java');
  await writeFile(file, source);
  const {stdout} = await run('java', [file], {timeout:15000});
  assert.match(stdout, /All space examples passed/);
  process.stdout.write(stdout);
} finally {
  await rm(dir, {recursive:true, force:true});
}
