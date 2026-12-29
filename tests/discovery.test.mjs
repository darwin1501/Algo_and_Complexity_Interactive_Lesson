import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { discover, titleCase, urlPath } from '../scripts/discover.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hub-test-'));
  t.after(() => rm(root, { recursive:true, force:true }));
  const put = async (name, content = '<!doctype html><title>Lesson</title>') => {
    const file = path.join(root, name);
    await mkdir(path.dirname(file), { recursive:true });
    await writeFile(file, content);
  };
  return { root, put };
}

test('discovers existing layout and new nested lessons without a list', async t => {
  const { root, put } = await fixture(t);
  await put('hub/config.json', '{"rootSubject":{"name":"Algorithms and Complexity"}}');
  await put('Midterm/time-complexity-lab.html');
  await put('Midterm/Examples/Binary Search #1.html', '<meta name="description" content="Search a sorted list">');
  await put('Midterm/Examples/style.css', 'body{}');
  await put('hub/shell.html');
  await put('projects/languages/Semi Finals/Loops.html');
  let result = await discover(root);
  assert.equal(result.subjects.length, 2);
  const algorithms = result.subjects[0];
  assert.equal(algorithms.terms[0].name, 'Midterm');
  assert.equal(algorithms.lessons.length, 2);
  const nested = algorithms.lessons.find(l => l.filename.includes('#'));
  assert.equal(nested.url, '/Midterm/Examples/Binary%20Search%20%231.html');
  assert.equal(nested.description, 'Search a sorted list');
  assert.equal(result.subjects[1].terms[0].name, 'Semi Finals');
  await put('Midterm/new_lesson.html');
  result = await discover(root);
  assert.equal(result.subjects[0].lessons.length, 3);
  assert.equal(await readFile(path.join(root, 'Midterm/Examples/style.css'), 'utf8'), 'body{}');
});

test('supports subject folders, general lessons and encoded paths', async t => {
  const { root, put } = await fixture(t);
  await put('Python/subject.json', '{"name":"Python Programming","description":"Python lessons"}');
  await put('Python/intro.html');
  await put('Python/Finals/deep/loops.html');
  const { subjects } = await discover(root);
  assert.equal(subjects[0].name, 'Python Programming');
  assert.deepEqual(subjects[0].terms.map(t => t.name), ['Finals', 'General']);
  assert.equal(subjects[0].lessons[0].url, '/Python/Finals/deep/loops.html');
  assert.equal(titleCase('time_complexity-lab'), 'Time Complexity Lab');
  assert.equal(urlPath(['a b', 'c#.html']), '/a%20b/c%23.html');
});

test('keeps index.html lessons separate from generated browse pages', async t => {
  const { root, put } = await fixture(t);
  await put('Python/index.html');
  await put('Python/Finals/index.html');
  await put('Midterm/index.html');
  const { subjects } = await discover(root);
  const python = subjects.find(s => s.name === 'Python');
  assert.equal(python.url, '/hub/browse/Python/');
  assert.equal(python.terms.find(t => t.name === 'Finals').url, '/hub/browse/Python/Finals/');
  assert.ok(python.lessons.some(l => l.url === '/Python/Finals/index.html'));
  assert.equal(subjects[0].terms[0].url, '/hub/browse/Midterm/');
});
