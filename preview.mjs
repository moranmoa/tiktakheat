// Local preview that serves public/ the way GitHub Pages does. Run: npm run preview
// With SITE_URL set (as for the build), the site is served under that path.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const root = path.resolve('public');
const base = new URL(process.env.SITE_URL || 'http://localhost').pathname.replace(/\/$/, '');
const port = Number(process.env.PORT || 4173);
const isFile = (f) => stat(f).then((s) => s.isFile(), () => false);
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const send = async (code, f) => res.writeHead(code, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f));
  const f = path.join(root, decodeURIComponent(pathname.slice(base.length)));
  if ((pathname + '/').startsWith(base + '/') && (f + path.sep).startsWith(root)) {
    if (pathname.endsWith('/')) {
      if (await isFile(path.join(f, 'index.html'))) return send(200, path.join(f, 'index.html'));
    } else {
      if (await isFile(f)) return send(200, f);
      if (await isFile(f + '.html')) return send(200, f + '.html');
      if (await isFile(path.join(f, 'index.html'))) return res.writeHead(301, { location: pathname + '/' }).end();
    }
  }
  return send(404, path.join(root, '404.html'));
}).listen(port, '127.0.0.1');
