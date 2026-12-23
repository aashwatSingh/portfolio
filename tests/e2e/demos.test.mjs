import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { chromium } from 'playwright';
import { engine, eventually, loaded, names, openDemo, shows, site } from './helpers.mjs';

const app = site(1);
/** Only Chromium can stand in a pretend microphone. */
const micTest = { skip: engine !== 'chromium' && 'needs a pretend microphone' };

/** A browser whose microphone hears one steady note, given in semitones from A4. */
async function hearing(t, semitones) {
  const rate = 48000;
  const wav = Buffer.alloc(44 + rate * 4);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(wav.length - 44, 40);
  // A whole number of cycles in the file, so it loops without a click.
  const hz = Math.round(440 * 2 ** (semitones / 12) * 2) / 2;
  for (let i = 0; i < rate * 2; i++) wav.writeInt16LE(Math.round(14000 * Math.sin((2 * Math.PI * hz * i) / rate)), 44 + i * 2);
  const folder = mkdtempSync(join(tmpdir(), 'note-'));
  writeFileSync(join(folder, 'note.wav'), wav);
  const browser = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${join(folder, 'note.wav')}`],
  });
  t.after(async () => {
    await browser.close();
    rmSync(folder, { recursive: true });
  });
  return browser;
}

test('every demo on the home page opens and closes in place', async (t) => {
  const page = await app.open(t, '/');
  for (const [i, name] of names.entries()) {
    const button = page.getByRole('button', { name: new RegExp(`^(Try it|Close demo)\\s+${name}$`) });
    const demo = page.getByRole('region', { name: `${name} demo` });
    // The first one starts open.
    if (i > 0) {
      assert.equal(await button.getAttribute('aria-expanded'), 'false', name);
      assert.equal(await demo.count(), 0, name);
      await openDemo(page, name);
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

test('before the page is ready, Try it opens the project page instead of doing nothing', async (t) => {
  const context = await app.browser.newContext({ javaScriptEnabled: false }); // the page never becomes ready
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(app.base);
  await page.getByRole('button', { name: 'Try it Songbox' }).click();
  await page.waitForURL(/\/work\/songbox\??$/);
  await page.getByRole('heading', { level: 1, name: 'Songbox' }).waitFor();
});

test('a demo that fails to download leaves the rest of the page alone, and reloading brings it back', async (t) => {
  const page = await app.open(t, '/');
  const chunks = '**/_next/static/chunks/**';
  await page.route(chunks, (route) => route.abort());
  const demo = await openDemo(page, 'Songbox');
  await shows(demo, /This demo didn't load/);
  assert.equal(await page.getByRole('heading', { level: 3, name: 'Resurvey' }).count(), 1);
  await page.unroute(chunks);
  await demo.getByRole('button', { name: 'Reload the page' }).click();
  await demo.getByRole('button', { name: 'Play', exact: true }).waitFor(); // it opens again by itself
  assert.match(page.url(), /#songbox$/);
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
    // Humming stops when the page loses focus, which another test's page can cause, so keep pressing.
    await eventually(async () => {
      await lane.press('ArrowUp');
      assert.match(await demo.innerText(), /\d+%\s*on pitch, within half a semitone/);
    });
    assert.deepEqual(page.problems, []);
  });

  test('a blocked microphone is explained', async (t) => {
    const { page, demo } = await app.demo(t, 'songbox');
    await demo.getByRole('button', { name: 'Use my mic' }).click();
    await shows(demo.getByRole('status'), /blocked the microphone/);
    assert.deepEqual(page.problems, []);
  });

  test('the microphone scores a note that is in tune', micTest, async (t) => {
    const { page, demo } = await app.demo(t, 'songbox', { browser: await hearing(t, -9) }); // the song's first note
    await demo.getByRole('button', { name: 'Use my mic' }).click();
    await shows(demo.getByRole('status'), /Listening/);
    await demo.getByRole('button', { name: 'Play', exact: true }).click();
    await shows(demo, /([3-9]\d|100)%\s*on pitch/); // it holds one note while the tune moves on
    assert.deepEqual(page.problems, []);
  });

  test('the microphone scores nothing for a note that is not in the song', micTest, async (t) => {
    const { demo } = await app.demo(t, 'songbox', { browser: await hearing(t, -3) });
    await demo.getByRole('button', { name: 'Use my mic' }).click();
    await shows(demo.getByRole('status'), /Listening/);
    await demo.getByRole('button', { name: 'Play', exact: true }).click();
    await demo.getByText('number', { exact: false }).first().waitFor();
    await shows(demo, /\b0%\s*on pitch/);
  });

  test('a working microphone is listened to, within the security policy', micTest, async (t) => {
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
