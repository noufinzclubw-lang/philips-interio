// Small local preview server. Also prints an address you can open on a phone on the same Wi-Fi.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const PORT = process.env.PORT || 5173;
createServer((q, r) => {
  try {
    let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (p.endsWith(sep) || p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !TYPES[extname(f)] || !statSync(f).isFile()) throw 0;
    r.writeHead(200, { 'content-type': TYPES[extname(f)] });
    createReadStream(f).pipe(r);
  } catch { r.writeHead(404); r.end('Not found'); }
}).listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
  for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`http://${n.address}:${PORT}  (phone)`);
});
