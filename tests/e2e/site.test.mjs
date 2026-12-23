import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { engine, eventually, loaded, names, openDemo, pages, site, slugs } from './helpers.mjs';

const app = site(0);
const out = new URL('../../out/', import.meta.url);
const files = (pattern) =>
  readdirSync(out, { recursive: true })
    .filter((f) => pattern.test(f))
    .map((f) => [f, readFileSync(new URL(f, out), 'utf8')]);
const bio =
  'I build AI apps on PostgreSQL, and tools that catch what the AI gets wrong. CS at UT Dallas, May 2028. Looking for a Summer 2027 backend or AI internship';

/** Scrolls to the bottom, so links prefetch and anything lazy loads. */
async function scrollThrough(page) {
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForLoadState('networkidle');
}

describe('pages', { concurrency: 4 }, () => {
  for (const path of pages)
    test(`${path} loads cleanly`, async (t) => {
      const page = await app.open(t, path);
      assert.equal(page.response.status(), 200);
      assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
      await scrollThrough(page);
      assert.deepEqual(page.problems, []);
    });

  test('an unknown address gives the 404 page', async (t) => {
    const page = await app.open(t, '/no-such-page');
    assert.equal(page.response.status(), 404);
    await page.getByRole('heading', { level: 1, name: /not here/i }).waitFor();
    // The browser always logs the 404 itself; nothing else is allowed.
    assert.deepEqual(page.problems.filter((p) => !(p.includes('status of 404') && p.endsWith('/no-such-page'))), []);
  });

  test('/work redirects to the work list on the home page', async (t) => {
    const page = await app.open(t, '/work');
    assert.equal(page.url(), `${app.base}/#work`);
  });

  test('addresses from the previous portfolio, which now forwards here, still lead somewhere', async (t) => {
    const page = await app.open(t, '/projects/washbuddy');
    assert.equal(page.url(), `${app.base}/#work`);
    const resume = await fetch(`${app.base}/resume.pdf`);
    assert.equal(resume.url, `${app.base}/aashwat-singh-resume.pdf`);
    assert.equal(resume.headers.get('content-type'), 'application/pdf');
  });

  for (const path of ['/', '/about'])
    test(`${path} shows the GitHub bio word for word`, async (t) => {
      const page = await app.open(t, path);
      const text = (await page.getByRole('main').innerText()).replace(/\s+/g, ' ');
      assert.ok(text.includes(bio));
    });

  test('every link and file the pages point to on this site exists', async () => {
    const wanted = new Set();
    for (const [, html] of files(/\.html$/))
      for (const [, url] of html.matchAll(/(?:href|src|content)="((?:https?:\/\/localhost:\d+)?\/[^"]*)"/g))
        wanted.add(new URL(url.replaceAll('&amp;', '&'), app.base).pathname);
    const missing = [];
    for (const path of wanted) if ((await fetch(app.base + path)).status !== 200) missing.push(path);
    assert.deepEqual(missing, []);
  });
});

describe('security', () => {
  test('every response carries a strict policy and refuses to be framed', async () => {
    for (const path of [...pages, '/no-such-page', '/pitch-worklet.js']) {
      const { headers } = await fetch(app.base + path);
      const policy = headers.get('content-security-policy');
      assert.ok(policy, path);
      assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval|unsafe-hashes|\*/, path);
      assert.match(policy, /default-src 'none'/);
      assert.match(policy, /frame-ancestors 'none'/);
      assert.equal(headers.get('x-frame-options'), 'DENY', path);
      assert.equal(headers.get('x-content-type-options'), 'nosniff', path);
    }
  });

  test('the built HTML has nothing inline', () => {
    const html = files(/\.html$/);
    assert.ok(html.length >= pages.length);
    for (const [name, text] of html) {
      const tags = text.match(/<[a-z][^>]*>/gi) ?? [];
      const inline = tags.filter(
        (tag) => /^<style\b/i.test(tag) || (/^<script\b/i.test(tag) && !/\ssrc=/.test(tag)) || /\s(style|on[a-z]+)\s*=|javascript:/i.test(tag),
      );
      assert.deepEqual(inline, [], name);
    }
  });

  test('no email address or phone number is published', () => {
    const email = /[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/gi;
    // Needs separators between the groups, so ids, hashes and coordinates don't count.
    const phone = /(?<![\w.-])(?:\+?1[ .-]?)?(?:\(\d{3}\) ?|\d{3}[ .-])\d{3}[ .-]\d{4}(?![\w-]|\.\d)/g;
    const links = /\b(?:mailto:[\w%.+-]+@|tel:\+?\d)[^"'\s\\]*/gi;
    const found = files(/\.(html|js|json|txt|xml|svg|css)$/).flatMap(([name, text]) =>
      [email, phone, links].flatMap((p) => (text.match(p) ?? []).map((hit) => `${name}: ${hit}`)),
    );
    assert.deepEqual(found, []);
  });
});

test('the liquid stops moving, but stays, on a computer too slow for it', { skip: engine !== 'chromium' && 'needs a way to slow the processor' }, async (t) => {
  const page = await app.open(t, '/about');
  await page.evaluate(() => localStorage.setItem('liquid:gl', 'force'));
  await page.goto(app.base);
  const liquid = page.locator('canvas').first();
  await eventually(async () => assert.equal(await liquid.getAttribute('data-liquid'), 'moving'));
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: 20 });
  await eventually(async () => assert.equal(await liquid.getAttribute('data-liquid'), 'still'), 20000);
});

test('with reduced motion the liquid is a still picture, and it survives a resize', { skip: engine !== 'chromium' && 'WebGL is not always there' }, async (t) => {
  const page = await app.open(t, '/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const liquid = page.locator('canvas').first();
  await eventually(async () => assert.equal(await liquid.getAttribute('data-liquid'), 'still'));
  const shot = async () => (await page.screenshot({ clip: { x: 0, y: 0, width: 380, height: 300 } })).toString('base64');
  await page.waitForTimeout(200);
  const first = await shot();
  await page.waitForTimeout(600);
  assert.equal(await shot(), first, 'it moved');
  await page.setViewportSize({ width: 700, height: 800 });
  await eventually(async () => assert.equal(await liquid.evaluate((c) => Math.abs(c.width - c.clientWidth * 0.6) <= 1), true));
  await page.waitForTimeout(200);
  assert.ok((await shot()).length > 40000, 'the picture was cleared'); // flat black packs down to almost nothing
});

test('the resume prints on one sheet, with white margins', { skip: engine !== 'chromium' && 'only Chromium can print to a file' }, async (t) => {
  const page = await app.open(t, '/resume');
  for (const format of ['Letter', 'A4']) {
    const pdf = (await page.pdf({ format, printBackground: true })).toString('latin1');
    assert.equal(/\/Type \/Pages[\s\S]*?\/Count (\d+)|\/Count (\d+)[\s\S]*?\/Type \/Pages/.exec(pdf)?.slice(1).find(Boolean), '1', format);
  }
  await page.emulateMedia({ media: 'print' });
  const root = await page.evaluate(() => (({ backgroundColor, colorScheme }) => ({ backgroundColor, colorScheme }))(getComputedStyle(document.documentElement)));
  assert.deepEqual(root, { backgroundColor: 'rgb(255, 255, 255)', colorScheme: 'light' });
});

test('a demo that is in the page from the start is styled before any script runs, and waits to be used', async (t) => {
  const context = await app.browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  t.after(() => context.close());
  const page = await context.newPage();
  for (const slug of slugs) {
    await page.goto(`${app.base}/work/${slug}`);
    const { used, unstyled } = await page.evaluate(() => {
      const css = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).map((rule) => rule.cssText).join();
      // A large demo waits in a hidden block at the end of the page.
      const used = new Set([...document.querySelectorAll('[data-demo] > div:last-child [class], [hidden][id^="S:"] [class]')]
        .flatMap((e) => e.getAttribute('class').split(' '))
        .filter((name) => /^[\w-]{6}_/.test(name)));
      return { used: used.size, unstyled: [...used].filter((name) => !css.includes(`.${name}`)) };
    });
    assert.ok(used > 3, slug);
    assert.deepEqual(unstyled, [], slug);
    assert.equal(await page.locator('[inert] input, [inert] button, [inert] select').count() > 0, true, slug);
    assert.equal(await page.locator('[data-demo] :is(input, button, select):not([inert] *)').count(), 0, slug);
  }
});

describe('layout', { concurrency: 3 }, () => {
  const sideways = (page) =>
    page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= width) return [];
      return [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > width + 1)
        .slice(0, 6)
        .map((e) => `${e.tagName}.${e.getAttribute('class')} ${Math.round(e.getBoundingClientRect().right)}px`);
    });
  /** Anything in a demo that runs into the padding on its right. */
  const spilling = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-demo]')].flatMap((demo) => {
        const body = demo.lastElementChild;
        const edge = body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight);
        return [...body.querySelectorAll('input, select, textarea, button, canvas, svg, table, p, li')]
          .filter((e) => e.getBoundingClientRect().right > edge + 1)
          .map((e) => `${demo.dataset.demo}: ${e.tagName} ${e.id}`);
      }),
    );
  const narrow = { viewport: { width: 320, height: 700 } };

  test('at 320px the home page does not scroll sideways with every demo open', async (t) => {
    const page = await app.open(t, '/', narrow);
    for (const name of names.slice(1)) await loaded(await openDemo(page, name));
    await page.waitForLoadState('networkidle');
    assert.deepEqual(await sideways(page), []);
    assert.deepEqual(await spilling(page), []);
  });

  for (const path of pages.slice(1))
    test(`at 320px ${path} does not scroll sideways`, async (t) => {
      const page = await app.open(t, path, narrow);
      const slug = slugs.find((s) => path.endsWith(s));
      if (slug) await loaded(page.locator(`[data-demo="${slug}"]`));
      await page.waitForLoadState('networkidle');
      assert.deepEqual(await sideways(page), []);
    });

  test('with reduced motion every page still shows all its content', async (t) => {
    for (const path of pages) {
      const page = await app.open(t, path, { reducedMotion: 'reduce' });
      const slug = slugs.find((s) => path.endsWith(s));
      if (slug) await loaded(page.locator(`[data-demo="${slug}"]`));
      await eventually(async () => {
        const unseen = await page.evaluate(() =>
          [...document.querySelectorAll('main :is(h1, h2, h3, h4, p, li, dt, dd, td, button, a)')]
            .filter((e) => e.textContent.trim() && !e.closest('[hidden], [aria-hidden="true"], .sr'))
            .filter((e) => !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !e.getBoundingClientRect().height)
            .map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`),
        );
        assert.deepEqual(unseen, [], path);
      });
      assert.deepEqual(page.problems, [], path);
      await page.close();
    }
  });
});
