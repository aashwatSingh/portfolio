import { expect, test } from 'vitest';
import { compare, differences, highlight } from '@/lib/amended';
import cases from '../fixtures/amended.json';

test(`finds the same differences as the Python code on ${cases.length} pairs of rules`, () => {
  for (const [before, after, want] of cases as [string, string, string[]][])
    expect(differences(before, after), `${before}\n${after}`).toEqual(want);
});

test('typography alone is not a change', () => {
  expect(compare('The plan’s start – date.', "The plan's start - date").status).toBe('same');
});

test('the highlight keeps every word on both sides', () => {
  const [a, b] = ['Must be signed within 30 days of the visit.', 'Must be signed and dated within 27 days.'];
  const h = highlight(a, b);
  expect(h.before.map((p) => p.text).join(' ')).toBe(a);
  expect(h.after.map((p) => p.text).join(' ')).toBe(b);
  expect(h.after.filter((p) => p.changed).map((p) => p.text)).toContain('27');
});
