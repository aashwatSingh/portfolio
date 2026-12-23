import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { page, swatches } from '@/content/shwat-ui';
import { contrast } from '@/lib/contrast';

const css = readFileSync('src/app/globals.css', 'utf8');
const block = (selector: string) => css.slice(css.indexOf(`${selector} {`)).split('}')[0];
const token = (from: string, name: string) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(from)?.[1];
const themes = { night: block(':root'), paper: block('.paper') };

test('the contrast function agrees with WCAG', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
});

for (const theme of ['night', 'paper'] as const) {
  test(`the colors shown on the SHWAT UI page are the ones the ${theme} theme uses`, () => {
    expect(token(themes[theme], 'bg')).toBe(page[theme]);
    for (const s of swatches) expect(token(themes[theme], s.name), s.name).toBe(s[theme]);
  });
  test(`every ${theme} color is readable on the page and on panels`, () => {
    for (const s of swatches)
      for (const under of ['bg', 'surface'])
        expect(contrast(s[theme], token(themes[theme], under)!), `${s.name} on ${under}`).toBeGreaterThanOrEqual(s.min);
    expect(contrast(token(themes[theme], 'on-accent')!, token(themes[theme], 'accent')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(themes[theme], 'text')!, token(themes[theme], 'wash')!)).toBeGreaterThanOrEqual(4.5);
  });
}
