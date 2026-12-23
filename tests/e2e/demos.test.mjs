import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { chromium } from 'playwright';
import { eventually, loaded, names, shows, site } from './helpers.mjs';

const app = site(1);

test('every demo on the home page opens and closes in place', async (t) => {
  const page = await app.open(t, '/');
  for (const [i, name] of names.entries()) {
    const button = page.getByRole('button', { name: new RegExp(`^(Try it|Close demo)\\s+${name}$`) });
    const demo = page.getByRole('region', { name: `${name} demo` });
    // The first one starts open.
    if (i > 0) {
      assert.equal(await button.getAttribute('aria-expanded'), 'false', name);
      assert.equal(await demo.count(), 0, name);
      await button.click();
    }
    assert.equal(await button.getAttribute('aria-expanded'), 'true', name);
    await loaded(demo);
    await button.click();
    assert.equal(await button.getAttribute('aria-expanded'), 'false', name);
    await demo.waitFor({ state: 'detached' });
  }
  assert.equal(page.url(), `${app.base}/`);
  assert.deepEqual(page.problems, []);
});

test('Tax Shoebox: cache first, then Claude, then your own correction', async (t) => {
  const { page, demo } = await app.demo(t, 'tax-shoebox');
  const step = (name) => demo.getByRole('listitem').filter({ hasText: name });
  const counts = (filed, claude) => shows(demo, new RegExp(`(^|\\D)${filed}\\s*filed\\s*${claude}\\s*needed Claude`));

  await shows(step('Cache shared by all users'), /answered/i);
  await counts(1, 0);

  await demo.getByRole('textbox', { name: 'Merchant on the statement' }).fill('Zorblat Ceramics');
  await demo.getByRole('button', { name: 'File it' }).click();
  await shows(step('Claude'), /asked/i);
  await counts(2, 1);

  await demo.getByRole('combobox', { name: 'Choose a line' }).selectOption('meals');
  await shows(demo, /Line 24b/i);
  await shows(demo, /Saved as your correction/);

  await demo.getByRole('button', { name: 'File it' }).click();
  await shows(step('Your own correction'), /answered/i);
  await shows(demo, /Line 24b/i);
  await counts(3, 1);
  assert.deepEqual(page.problems, []);
});

describe('Songbox', { concurrency: 3 }, () => {
  test('Play starts the lyrics moving and Stop stops them', async (t) => {
    const { page, demo } = await app.demo(t, 'songbox');
    const singing = demo.locator('[data-on]');
    await demo.getByRole('button', { name: 'Play', exact: true }).click();
    await singing.waitFor();
    const first = await singing.innerText();
    await eventually(async () => assert.notEqual(await singing.innerText({ timeout: 200 }), first));
    await demo.getByRole('button', { name: 'Stop' }).click();
    await demo.getByRole('button', { name: 'Play', exact: true }).waitFor();
    await singing.waitFor({ state: 'detached' });
    assert.deepEqual(page.problems, []);
  });

  test('humming with the arrow keys while it plays gives a score', async (t) => {
    const { page, demo } = await app.demo(t, 'songbox');
    const lane = demo.getByRole('slider', { name: /Your pitch/ });
    await demo.getByRole('button', { name: 'Play', exact: true }).click();
    await lane.press('ArrowUp');
    const start = Number(await lane.getAttribute('aria-valuenow'));
    await lane.press('ArrowUp');
    assert.equal(Number(await lane.getAttribute('aria-valuenow')), start + 1);
    await shows(demo, /\d+%\s*on pitch, within half a semitone/);
    assert.deepEqual(page.problems, []);
  });

  test('a blocked microphone is explained', async (t) => {
    const { page, demo } = await app.demo(t, 'songbox');
    await demo.getByRole('button', { name: 'Use my mic' }).click();
    await shows(demo.getByRole('status'), /blocked the microphone/);
    assert.deepEqual(page.problems, []);
  });

  test('a working microphone is listened to, within the security policy', async (t) => {
    const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    t.after(() => browser.close());
    const { page, demo } = await app.demo(t, 'songbox', { browser });
    await demo.getByRole('button', { name: 'Use my mic' }).click();
    await shows(demo.getByRole('status'), /Listening/);
    assert.equal(await demo.getByRole('button', { name: 'Guide vocal' }).getAttribute('aria-pressed'), 'false');
    await demo.getByRole('button', { name: 'Mic on' }).click();
    await demo.getByRole('button', { name: 'Use my mic' }).waitFor();
    assert.deepEqual(page.problems, []);
  });
});

test('WalkThru: each item is reviewed to a result and its real photo matches', async (t) => {
  const { page, demo } = await app.demo(t, 'walkthru');
  const results = { 'Window blinds': 'NEW DAMAGE', 'Study desk': 'NEW DAMAGE', 'Bathroom sink': 'ALREADY THERE', 'Main door': 'NO CHANGE' };
  for (const [item, kind] of Object.entries(results)) {
    await demo.getByRole('button', { name: item }).click();
    const review = demo.getByRole('region', { name: 'Agent review' });
    await review.getByRole('button', { name: 'Run the review' }).click();
    await review.getByRole('button', { name: 'Run it again' }).waitFor();
    assert.match(await review.innerText(), new RegExp(`submit_review[\\s\\S]*${kind}`, 'i'), item);
    await shows(demo.getByRole('region', { name: 'Photo fingerprint' }), /Match\. The photo/);
  }
  assert.deepEqual(page.problems, []);
});

test('WalkThru: changing one byte breaks the fingerprint and undoing it restores it', async (t) => {
  const { page, demo } = await app.demo(t, 'walkthru');
  const print = demo.getByRole('region', { name: 'Photo fingerprint' });
  await shows(print, /Match\. The photo/);
  await print.getByRole('button', { name: 'Change one byte' }).click();
  await shows(print, /Mismatch\. The photo changed/);
  await print.getByRole('button', { name: 'Undo the change' }).click();
  await shows(print, /Match\. The photo/);
  assert.deepEqual(page.problems, []);
});
