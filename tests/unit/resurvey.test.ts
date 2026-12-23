import { expect, test } from 'vitest';
import data from '@/data/resurvey.json';
import { DEFAULTS, run, tally, type Town } from '@/lib/resurvey';
import fixture from '../fixtures/resurvey.json';

const town = data as unknown as Town;
const NAMES: Record<string, keyof typeof DEFAULTS> = { gain_tolerance: 'gain', drop_noise: 'dropNoise', rescore_tolerance: 'rescore' };

test(`agrees with the Python checks on all ${town.segments.length} Brookline streets`, () => {
  const got = run(town).map((r) => [
    r.segment.name, r.status, r.findings.map((f) => f.check), r.findings.map((f) => f.detail),
    Math.round(r.delta * 100) / 100 + 0, Math.round(r.planScore * 1e4) / 1e4,
  ]);
  const want = fixture.default.segments.map((s) => s.slice(0, 6));
  got.forEach((row, i) => expect(row).toEqual(want[i]));
});

test('the headline numbers match the project README', () => {
  const t = tally(run(town));
  expect(t.flagged).toBe(276);
  expect(t.status).toEqual({ AUTO_CARRY: 18, REVIEW_DATA_ANOMALY: 240, REVIEW_AMBIGUOUS_METADATA: 18 });
  expect([t.caught, t.caughtIndependent, t.adjusted]).toEqual([116, 91, 148]);
});

test('moving a threshold gives the same counts as the Python code', () => {
  for (const { change, ...want } of fixture.configs) {
    const cfg = { ...DEFAULTS };
    for (const [k, v] of Object.entries(change)) cfg[NAMES[k]] = v as number;
    const { flagged, status, adjusted, caught, caughtIndependent } = tally(run(town, cfg));
    expect({ flagged, status, adjusted, caught, caughtIndependent }, JSON.stringify(change)).toEqual(want);
  }
});
