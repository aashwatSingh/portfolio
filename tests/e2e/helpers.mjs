import assert from 'node:assert/strict';
import { after, before } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';
import { serve } from '../../scripts/serve.mjs';

export const slugs = ['tax-shoebox', 'songbox', 'walkthru', 'amended', 'linecheck', 'resurvey'];
export const names = ['Tax Shoebox', 'Songbox', 'WalkThru', 'Amended', 'LineCheck', 'Resurvey'];
export const pages = ['/', '/shwat-ui', '/about', '/resume', ...slugs.map((s) => `/work/${s}`)];

/** One server and one browser for the file. Each file passes its own offset, so files can run in parallel. */
export function site(offset) {
  const port = Number(process.env.E2E_PORT || 4175) + offset;
  const it = { base: `http://localhost:${port}` };
  before(async () => {
    it.server = await serve(port);
    it.browser = await chromium.launch();
  });
  after(async () => {
    await it.browser?.close();
    it.server?.closeAllConnections();
    it.server?.close();
  });

  /** A fresh page that records everything that should never happen. */
  it.open = async (t, path, { browser = it.browser, ...options } = {}) => {
    const context = await browser.newContext(options);
    t.after(() => context.close());
    context.setDefaultTimeout(8000);
    const page = await context.newPage();
    const problems = [];
    await page.addInitScript(() => {
      addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
    });
    page.on('console', (m) => {
      if (m.type() === 'error' || /content security policy/i.test(m.text())) problems.push(`console: ${m.text()} ${m.location().url}`);
    });
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    page.on('request', (r) => {
      if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).origin !== it.base) problems.push(`outside request: ${r.url()}`);
    });
    const response = await page.goto(it.base + path, { waitUntil: 'networkidle' });
    return Object.assign(page, { problems, response });
  };

  /** The page of one project, with its demo downloaded and on screen. */
  it.demo = async (t, slug, options) => {
    const page = await it.open(t, `/work/${slug}`, options);
    const demo = page.getByRole('region', { name: `${names[slugs.indexOf(slug)]} demo` });
    await loaded(demo);
    return { page, demo };
  };
  return it;
}

export const loaded = (demo) => eventually(async () => assert.ok((await demo.locator('button, input, select').count()) > 0, 'demo never loaded'));

/** Retries an assertion until it passes or time runs out. */
export async function eventually(check, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      return await check();
    } catch (error) {
      if (Date.now() > end) throw error;
      await sleep(50);
    }
  }
}

export const shows = (locator, pattern) => eventually(async () => assert.match(await locator.innerText(), pattern));
