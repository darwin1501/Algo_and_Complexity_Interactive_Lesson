import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const excluded = new Set(['hub', 'scripts', 'tests', 'dist', 'node_modules', 'public', 'projects']);
const termNames = new Map([
  ['prelim', 'Prelim'], ['prelims', 'Prelim'], ['preliminary', 'Prelim'],
  ['midterm', 'Midterm'], ['midterms', 'Midterm'],
  ['semifinal', 'Semi Finals'], ['semifinals', 'Semi Finals'],
  ['final', 'Finals'], ['finals', 'Finals']
]);
const termKey = s => s.toLowerCase().replace(/[\s_-]/g, '');
export const titleCase = s => s.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/\b\p{L}/gu, c => c.toUpperCase());
export const urlPath = parts => '/' + parts.map(encodeURIComponent).join('/');
const entries = async dir => (await readdir(dir, { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name));
const optionalJSON = async file => { try { return JSON.parse(await readFile(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return {}; throw e; } };

async function htmlFiles(dir, prefix = []) {
  const files = [];
  for (const entry of await entries(dir)) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
    const parts = [...prefix, entry.name];
    if (entry.isDirectory()) files.push(...await htmlFiles(path.join(dir, entry.name), parts));
    else if (entry.isFile() && /\.html$/i.test(entry.name)) files.push(parts);
  }
  return files;
}

export async function discover(root) {
  const config = await optionalJSON(path.join(root, 'hub/config.json'));
  const dirs = (await entries(root)).filter(e => e.isDirectory() && !e.name.startsWith('.') && !excluded.has(e.name));
  const rootTerms = dirs.filter(d => termNames.has(termKey(d.name)));
  const subjects = [];
  const sources = [];
  const makeSubject = async (name, description, base, files, isRoot = false) => {
    const hasIndex = parts => files.some(file => file.length === parts.length + 1 && file.at(-1) === 'index.html' && parts.every((part, i) => file[i] === part));
    const subjectUrl = isRoot ? (config.rootSubject?.url || '/algorithms-and-complexity/')
      : (hasIndex(base) ? '/hub/browse' : '') + urlPath(base) + '/';
    const subject = { name, description: description || '', url: subjectUrl, terms: [], lessons: [] };
    const terms = new Map();
    for (const file of files) {
      const relative = isRoot ? file : file.slice(base.length);
      const termFolder = relative.length > 1 ? relative[0] : null;
      const termName = termFolder ? termNames.get(termKey(termFolder)) || titleCase(termFolder) : 'General';
      const termParts = termFolder ? [...base, termFolder] : base;
      const termUrl = !termFolder ? subjectUrl
        : (hasIndex(termParts) ? '/hub/browse' : '') + urlPath(termParts) + '/';
      if (!terms.has(termUrl)) terms.set(termUrl, { name: termName, url: termUrl, count: 0 });
      terms.get(termUrl).count++;
      const filename = file.at(-1);
      const contents = await readFile(path.join(root, ...file), 'utf8');
      const meta = contents.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']\s*\/?>/i);
      subject.lessons.push({ title: titleCase(filename.replace(/\.html$/i, '')), filename, url: urlPath(file), term: termName, termUrl, description: meta?.[1] || '' });
    }
    const order = ['Prelim', 'Midterm', 'Semi Finals', 'Finals', 'General'];
    subject.terms = [...terms.values()].sort((a,b) => (order.indexOf(a.name) < 0 ? 99 : order.indexOf(a.name)) - (order.indexOf(b.name) < 0 ? 99 : order.indexOf(b.name)) || a.name.localeCompare(b.name));
    subject.lessons.sort((a,b) => subject.terms.findIndex(t => t.url === a.termUrl) - subject.terms.findIndex(t => t.url === b.termUrl) || a.title.localeCompare(b.title));
    subjects.push(subject);
  };
  if (rootTerms.length) {
    const files = [];
    for (const dir of rootTerms) {
      sources.push(dir.name);
      files.push(...await htmlFiles(path.join(root, dir.name), [dir.name]));
    }
    if (files.length) await makeSubject(config.rootSubject?.name || 'Lessons', config.rootSubject?.description, [], files, true);
  }
  const candidates = dirs.filter(d => !termNames.has(termKey(d.name))).map(d => [d.name]);
  try {
    for (const d of await entries(path.join(root, 'projects'))) if (d.isDirectory() && !d.name.startsWith('.')) candidates.push(['projects', d.name]);
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  for (const base of candidates) {
    const name = base.at(-1);
    const files = await htmlFiles(path.join(root, ...base), base);
    if (!files.length) continue;
    sources.push(base.join('/'));
    const meta = await optionalJSON(path.join(root, ...base, 'subject.json'));
    await makeSubject(meta.name || titleCase(name), meta.description, base, files);
  }
  return { subjects, sources };
}
