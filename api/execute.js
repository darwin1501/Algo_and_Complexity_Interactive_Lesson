import { executeJava } from '../lib/jdoodle.js';

const MAX_BODY = 50000;
let active = 0;

async function readBody(req) {
  if (req.body !== undefined) {
    const raw = typeof req.body === 'string' || Buffer.isBuffer(req.body)
      ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(raw) > MAX_BODY) throw Error('too large');
    return JSON.parse(raw.toString());
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Error('too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export default async function handler(req, res) {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(405, { error:'Use POST to run Java code.' });
  }
  if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json'))
    return send(415, { error:'Send a JSON request.' });
  let body;
  try { body = await readBody(req); }
  catch { return send(400, { error:'Invalid or oversized request.' }); }
  if (!body || typeof body !== 'object' || Array.isArray(body))
    return send(400, { error:'Invalid request.' });
  if (active >= 4) return send(429, { error:'The compiler is busy. Try again shortly.' });
  active++;
  try {
    const result = await executeJava(body.code, body.stdin ?? '');
    send(result.status, result.body);
  } finally { active--; }
}
