/** Serves out/ the way Vercel does, with the headers and redirects from vercel.json. `npm run serve` */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'out');
const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.pdf': 'application/pdf' };

export function serve(port = 4173) {
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    const redirect = config.redirects.find((r) => new RegExp(`^${r.source.replace('/:path*', '(/.*)?')}$`).test(pathname));
    if (redirect) return res.writeHead(307, { location: redirect.destination }).end();
    for (const { source, headers } of config.headers)
      if (new RegExp(`^${source}$`).test(pathname))
        for (const { key, value } of headers)
          // Plain http on localhost would be "upgraded" to an https address that isn't there.
          res.setHeader(key, value.replace('; upgrade-insecure-requests', ''));
    const base = join(OUT, normalize(decodeURIComponent(pathname)));
    const file = [base, `${base}.html`, join(base, 'index.html')].find((f) => f.startsWith(OUT) && existsSync(f) && statSync(f).isFile());
    res.writeHead(file ? 200 : 404, { 'content-type': TYPES[extname(file ?? '404.html')] ?? 'application/octet-stream' });
    res.end(readFileSync(file ?? join(OUT, '404.html')));
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(Number(process.env.PORT) || 4173);
  console.log('http://localhost:4173');
}
