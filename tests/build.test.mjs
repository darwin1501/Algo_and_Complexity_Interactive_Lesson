import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('rebuild publishes new lessons and preserves lesson assets and browse pages', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hub-build-'));
  t.after(() => rm(root, { recursive:true, force:true }));
  for (const dir of ['scripts', 'hub']) await cp(path.join(repo, dir), path.join(root, dir), { recursive:true });
  const put = async (name, value) => {
    const dest = path.join(root, name);
    await mkdir(path.dirname(dest), { recursive:true });
    await writeFile(dest, value);
  };
  const build = () => run(process.execPath, ['scripts/build.mjs'], { cwd:root });
  const output = name => readFile(path.join(root, 'dist', name), 'utf8');
  await put('Midterm/first.html', '<link rel="stylesheet" href="styles.css">');
  await put('Midterm/styles.css', 'body { color: teal }');
  await build();
  assert.match(await output('hub/manifest.js'), /first.html/);
  assert.equal(await output('Midterm/styles.css'), 'body { color: teal }');
  await put('Midterm/Examples/New Lesson.html', '<p>New lesson</p>');
  await build();
  assert.match(await output('hub/manifest.js'), /New%20Lesson.html/);
  assert.equal(await output('Midterm/Examples/New Lesson.html'), '<p>New lesson</p>');
  assert.equal(await output('Midterm/first.html'), '<link rel="stylesheet" href="styles.css">');
  assert.match(await output('Midterm/index.html'), /Tech Explorer Labs/);
  assert.match(await output('algorithms-and-complexity/index.html'), /Tech Explorer Labs/);
  assert.match(await output('index.html'), /<title>Tech Explorer Labs<\/title>/);
  assert.match(await output('hub/brand.svg'), /<svg/);
  assert.match(await output('hub/explorer-art.svg'), /<svg/);
});
