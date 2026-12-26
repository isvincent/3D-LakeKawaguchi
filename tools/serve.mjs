// 本機預覽伺服器：node tools/serve.mjs 5340
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..'), port = +process.argv[2] || 5340;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
createServer(async (q, r) => {
  try {
    let p = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (p !== root && !p.startsWith(root + sep)) throw 0;
    if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
    const b = await readFile(p); r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(b);
  } catch { r.writeHead(404); r.end('404'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
