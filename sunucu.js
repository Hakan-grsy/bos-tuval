// Bağımlılıksız yerel statik sunucu: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const kok = fileURLToPath(new URL('.', import.meta.url));
const tur = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const port = process.env.PORT || 4174;
createServer(async (q, r) => {
  try {
    const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const dosya = normalize(join(kok, yol === '/' ? 'index.html' : yol));
    if (!dosya.startsWith(kok.endsWith(sep) ? kok : kok + sep)) throw 0;
    const veri = await readFile(dosya);
    r.writeHead(200, { 'content-type': (tur[extname(dosya)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(veri);
  } catch { r.writeHead(404).end('Bulunamadı'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
