import { cp, mkdir, rm, writeFile, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discover } from './discover.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const { subjects, sources } = await discover(root);
await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'hub'), { recursive: true });
for (const file of ['app.js', 'style.css', 'brand.svg', 'explorer-art.svg']) await cp(path.join(root, 'hub', file), path.join(dist, 'hub', file));
for (const source of sources) {
  await mkdir(path.dirname(path.join(dist, source)), { recursive: true });
  await cp(path.join(root, source), path.join(dist, source), { recursive: true });
}
// Optional shared files are copied to the site root.
try { await access(path.join(root, 'public')); await cp(path.join(root, 'public'), dist, { recursive: true }); }
catch (e) { if (e.code !== 'ENOENT') throw e; }
const manifest = 'window.HUB_DATA = ' + JSON.stringify({ subjects }).replace(/</g, '\\u003c') + ';\n';
await writeFile(path.join(dist, 'hub', 'manifest.js'), manifest);
const shell = await readFile(path.join(root, 'hub', 'shell.html'), 'utf8');
await writeFile(path.join(dist, 'index.html'), shell);
const routes = new Set(subjects.flatMap(s => [s.url, ...s.terms.map(t => t.url)]));
for (const route of routes) {
  if (route === '/') continue;
  const parts = route.split('/').filter(Boolean).map(decodeURIComponent);
  const dest = path.join(dist, ...parts, 'index.html');
  try { await access(dest); continue; } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, shell);
}
console.log(`Built ${subjects.length} subjects and ${subjects.reduce((n,s) => n+s.lessons.length,0)} lessons in dist/`);
