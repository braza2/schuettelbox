import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { siteFiles } from './site-files.js';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://127.0.0.1');
  const path = pathname.replace(/^\/(?:schuettelbox\/)?/, '') || 'index.html';
  if (!siteFiles.includes(path)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'text/plain; charset=utf-8' });
  createReadStream(new URL(`../${path}`, import.meta.url)).pipe(response);
}).listen(8765, '127.0.0.1');
