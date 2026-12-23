import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { eventually, shows, site } from './helpers.mjs';

const app = site(2);
const town = JSON.parse(readFileSync(new URL('../../src/data/resurvey.json', import.meta.url), 'utf8'));

test('Amended: each rule gets its verdict', async (t) => {
  const { page, demo } = await app.demo(t, 'amended');
  const rules = {
    'Therapy visits a year': 'Edit the checklist',
    'Deadline for a diagnosis': 'Edit the checklist',
    'Length of a reauthorization': 'Edit the checklist',
    'When to discharge': 'Edit the checklist',
    'Age of a service order': 'Read it again',
    'Signature on a service order': 'Still holds',
  };
  for (const [rule, verdict] of Object.entries(rules)) {
    await demo.getByRole('button', { name: rule }).click();
    await demo.getByText(verdict, { exact: true }).waitFor();
  }
  assert.deepEqual(page.problems, []);
});

test('Amended: editing the new edition changes the verdict and "Put it back" restores it', async (t) => {
  const { page, demo } = await app.demo(t, 'amended');
  const box = demo.getByRole('textbox', { name: 'Rewrite the new edition' });
  const back = demo.getByRole('button', { name: 'Put it back' });
  await demo.getByRole('button', { name: 'Signature on a service order' }).click();
  const original = await box.inputValue();
  assert.equal(await back.count(), 0);

  await box.fill(original.replace(/\.$/, ' within 30 days.'));
  await demo.getByText('Edit the checklist', { exact: true }).waitFor();
  await back.click();
  await demo.getByText('Still holds', { exact: true }).waitFor();
  assert.equal(await box.inputValue(), original);
  assert.equal(await back.count(), 0);
  assert.deepEqual(page.problems, []);
});

test('LineCheck: all 25 attempts get a verdict, and 9 go through', async (t) => {
  const { page, demo } = await app.demo(t, 'linecheck');
  const question = demo.getByRole('combobox', { name: 'Question' });
  const ids = await question.locator('option').evaluateAll((options) => options.map((o) => o.value));
  const verdict = demo.getByText(/^(Goes through|Held back)$/);
  let tried = 0;
  let through = 0;
  for (const id of ids) {
    await question.selectOption(id);
    for (const button of await demo.getByRole('group', { name: 'Attempt' }).getByRole('button').all()) {
      await button.click();
      const passes = (await verdict.textContent()) === 'Goes through';
      assert.match(await button.textContent(), passes ? /passes/ : /held back/);
      tried += 1;
      through += passes;
    }
  }
  // 25 attempts = 9 through + 16 held back (13 wrong numbers and 3 right ones with no citation).
  assert.deepEqual([tried, through], [25, 9]);
  assert.deepEqual(page.problems, []);
});

test('LineCheck: changing a cited number holds a passing answer back', async (t) => {
  const { page, demo } = await app.demo(t, 'linecheck');
  await demo.getByRole('group', { name: 'Attempt' }).getByRole('button').first().click();
  await demo.getByText('Goes through', { exact: true }).waitFor();
  await demo.getByRole('spinbutton').first().fill('123');
  await demo.getByText('Held back', { exact: true }).waitFor();
  assert.deepEqual(page.problems, []);
});

const flagged = (n) => new RegExp(`(^|\\D)${n}\\s*of 1,078 streets flagged`);

test('Resurvey: a slider changes the count and Reset brings 276 back', async (t) => {
  const { page, demo } = await app.demo(t, 'resurvey');
  await shows(demo, flagged(276));
  await demo.getByRole('slider', { name: /A rise needs a reason past/ }).fill('2');
  await eventually(async () => assert.doesNotMatch(await demo.innerText(), flagged(276)));
  await demo.getByRole('button', { name: 'Reset' }).click();
  await shows(demo, flagged(276));
  assert.deepEqual(page.problems, []);
});

test('Resurvey: choosing a street in the list shows its details', async (t) => {
  const { page, demo } = await app.demo(t, 'resurvey');
  const choice = demo.getByRole('button', { name: /\$[\d,]+$/ }).nth(2);
  const name = (await choice.innerText()).split('$')[0].trim();
  await choice.click();
  assert.equal(await choice.getAttribute('aria-pressed'), 'true');
  const street = demo.getByRole('region', { name: 'Selected street' });
  await street.getByText(name, { exact: true }).waitFor();
  await shows(street, new RegExp(`${town.prev.id}[\\s\\S]*${town.now.id}`, 'i'));
  assert.deepEqual(page.problems, []);
});

/** Points on a street with no other street within `clear` map units, so a click there can only mean that one. */
function lonelyPoints(clear) {
  const distance = (x, y, [ax, ay], [bx, by]) => {
    const [dx, dy] = [bx - ax, by - ay];
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - u * dx, y - ay - u * dy);
  };
  const isLonely = ({ name, x, y }) =>
    town.segments.every((s) => s.name === name || s.line.every((l) => l.every((p, i) => i === 0 || distance(x, y, l[i - 1], p) > clear)));
  return town.segments
    .flatMap((s) => s.line.flatMap((l) => l.slice(1).map((p, i) => ({ name: s.name, x: (p[0] + l[i][0]) / 2, y: (p[1] + l[i][1]) / 2 }))))
    .filter(isLonely);
}

/** Clicks each point on the map and returns the ones that selected some other street. */
async function misses(page, demo, points) {
  const map = demo.getByRole('img', { name: /Map of Brookline/ });
  const heading = demo.getByRole('region', { name: 'Selected street' }).locator('p').first();
  // Safari's scrollIntoView puts an SVG in the wrong place.
  await map.evaluate((svg) => scrollTo({ top: svg.getBoundingClientRect().top + scrollY - 100, behavior: 'instant' }));
  const onScreen = await map.evaluate(
    (svg, list) => list.map(({ x, y }) => new DOMPoint(x, y).matrixTransform(svg.getScreenCTM())).map((p) => ({ x: p.x, y: p.y })),
    points,
  );
  const wrong = [];
  for (const [i, { x, y }] of onScreen.entries()) {
    await page.mouse.click(x, y);
    const want = points[i].name.toLowerCase();
    let got = '';
    await eventually(async () => assert.equal((got = (await heading.innerText()).toLowerCase()), want), 1000).catch(() => wrong.push(`clicked ${want}, got ${got}`));
  }
  return wrong;
}

const spread = (points, n) => points.filter((_, i) => i % Math.ceil(points.length / n) === 0);

describe('Resurvey map', () => {
  // Wide: map beside the list. 850px: map on top, at its largest.
  for (const width of [1280, 850])
    test(`clicking well away from other streets selects that street (${width}px window)`, async (t) => {
      const { page, demo } = await app.demo(t, 'resurvey', { viewport: { width, height: 1000 } });
      assert.deepEqual(await misses(page, demo, spread(lonelyPoints(20), 8)), []);
      assert.deepEqual(page.problems, []);
    });

  test('clicking right on a street selects it, not a neighbour', async (t) => {
    const { page, demo } = await app.demo(t, 'resurvey', { viewport: { width: 1280, height: 1000 } });
    const wrong = await misses(page, demo, spread(lonelyPoints(6), 60));
    assert.equal(wrong.length, 0, `${wrong.length} of 60 clicks picked another street:\n${wrong.slice(0, 5).join('\n')}`);
  });
});

test('SHWAT UI: Night and Paper switch the sample background', async (t) => {
  const page = await app.open(t, '/shwat-ui');
  const theme = page.getByRole('group', { name: 'Theme' });
  const sample = theme.locator('xpath=../..');
  const background = () => sample.evaluate((e) => getComputedStyle(e).backgroundColor);
  const night = await background();
  await theme.getByRole('button', { name: 'Paper' }).click();
  await eventually(async () => assert.notEqual(await background(), night));
  assert.equal(await theme.getByRole('button', { name: 'Paper' }).getAttribute('aria-pressed'), 'true');
  await theme.getByRole('button', { name: 'Night' }).click();
  await eventually(async () => assert.equal(await background(), night));
  assert.deepEqual(page.problems, []);
});
