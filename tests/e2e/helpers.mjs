import assert from 'node:assert/strict';
import { after, before } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import * as playwright from 'playwright';
import { serve } from '../../scripts/serve.mjs';

/** chromium, firefox or webkit (Safari's engine). CI runs all three. */
export const engine = process.env.E2E_BROWSER || 'chromium';

/** CI machines are slower, and share their processor between the test files. */
const patience = process.env.CI ? 20000 : 8000;

export const slugs = ['tax-shoebox', 'songbox', 'walkthru', 'amended', 'linecheck', 'resurvey'];
export const names = ['Tax Shoebox', 'Songbox', 'WalkThru', 'Amended', 'LineCheck', 'Resurvey'];
export const pages = ['/', '/shwat-ui', '/about', '/resume', ...slugs.map((s) => `/work/${s}`)];

/** One server and one browser for the file. Each file passes its own offset, so files can run in parallel. */
export function site(offset) {
  const port = Number(process.env.E2E_PORT || 4175) + offset;
  const it = { base: `http://localhost:${port}` };
  before(async () => {
    it.server = await serve(port);
    // Firefox would ask about the microphone, and there's nobody to answer.
    it.browser = await playwright[engine].launch({ firefoxUserPrefs: { 'permissions.default.microphone': 2 } });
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
    context.setDefaultTimeout(patience);
    const page = await context.newPage();
    const problems = [];
    await page.addInitScript(() => {
      // A click that lands while the page is still gliding to it would miss.
      addEventListener('DOMContentLoaded', () => (document.documentElement.style.scrollBehavior = 'auto'));
      addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
    });
    page.on('console', (m) => {
      if (m.type() === 'error' || /content security policy/i.test(m.text())) problems.push(`console: ${m.text()} ${m.location().url}`);
    });
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    page.on('request', (r) => {
      if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).origin !== it.base) problems.push(`outside request: ${r.url()}`);
    });
    // Firefox gets stuck on about one load in fifty when CI runs many at once, on any page. Ask it again.
    const go = () => page.goto(it.base + path, { timeout: patience / 2 });
    const response = await go().catch(() => {
      problems.length = 0;
      return go();
    });
    // In Firefox this sometimes never comes, though every request has finished.
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    // Until React has taken over the page, a click does nothing.
    const alive = () => Object.keys(document.querySelector('main a, main button') ?? {}).some((k) => k.startsWith('__react'));
    await page.waitForFunction(alive);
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

/**
 * Opens a demo on the home page and waits for it. A demo that has just loaded pushes the next button down, and a
 * click that is pressed before the move and released after it lands on nothing, so press again as a person would.
 */
export async function openDemo(page, name) {
  const demo = page.getByRole('region', { name: `${name} demo` });
  await eventually(async () => {
    if (!(await demo.count())) await page.getByRole('button', { name: `Try it ${name}` }).click({ timeout: 2000 });
    assert.equal(await demo.count(), 1);
  });
  return demo;
}

/** On screen, and ready to be used. */
export const loaded = (demo) =>
  eventually(async () => {
    assert.ok((await demo.locator('button, input, select').count()) > 0, 'demo never loaded');
    assert.equal(await demo.locator('[inert]').count(), 0, 'demo never became ready');
  });

/** Retries an assertion until it passes or time runs out. */
export async function eventually(check, timeout = patience) {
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
