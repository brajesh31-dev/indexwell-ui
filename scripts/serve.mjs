import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const port = Number(process.env.PORT ?? 4177);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.md':'text/plain; charset=utf-8',
  '.txt':'text/plain; charset=utf-8', '.xml':'application/xml', '.json':'application/json', '.webp':'image/webp' };

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = decodeURIComponent(url.pathname);
    const file = resolve(root, '.' + (path.endsWith('/') ? path + 'index.html' : path));
    if (!['GET','HEAD'].includes(request.method) || !file.startsWith(root + sep) ||
        path.split('/').some(segment => segment.startsWith('.'))) throw new Error('not found');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type':mime[extname(file)] ?? 'application/octet-stream',
      'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' });
    response.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Indexwell preview: http://127.0.0.1:${port}/`));
