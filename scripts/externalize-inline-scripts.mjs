/**
 * Next.js writes each page's data as inline <script> tags. This moves every one of them into its own file, in
 * place, so the Content-Security-Policy can be script-src 'self' with no 'unsafe-inline', hashes or nonces.
 * Runs after `next build`, on out/.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = new URL('../out/', import.meta.url).pathname;
const FOLDER = '_next/static/inline';
mkdirSync(join(OUT, FOLDER), { recursive: true });

let moved = 0;
const files = new Set();
for (const name of readdirSync(OUT, { recursive: true })) {
  if (!name.endsWith('.html')) continue;
  const path = join(OUT, name);
  const html = readFileSync(path, 'utf8')
    // Neighbours run back to back anyway, so they can share a file.
    .replace(/(?:<script(?: id="[^"]*")?>(?:(?!<\/script>)[\s\S])*<\/script>)+/g, (run) => {
      const code = [...run.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(';\n');
      const file = `${FOLDER}/${createHash('sha256').update(code).digest('hex').slice(0, 16)}.js`;
      writeFileSync(join(OUT, file), code);
      files.add(file);
      moved += 1;
      return `<script src="/${file}"></script>`;
    });
  const left = html.match(/<script(?![^>]*\ssrc=)[^>]*>|<style[\s>]|\sstyle="|\son[a-z]+="/);
  if (left) throw new Error(`${name} still has something the policy would block: ${left[0]}`);
  writeFileSync(path, html);
}
console.log(`Moved ${moved} inline script blocks into ${files.size} files.`);
