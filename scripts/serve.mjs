import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import executeHandler from '../api/execute.js';
import { existsSync } from 'node:fs';
if (existsSync('.env.local') && process.loadEnvFile) process.loadEnvFile('.env.local');
const root = path.resolve('dist');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2' };
http.createServer(async (req,res) => {
  if (new URL(req.url, 'http://localhost').pathname === '/api/execute') return executeHandler(req, res);
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) throw Error();
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('Hub available at http://localhost:' + (process.env.PORT || 3000)));
