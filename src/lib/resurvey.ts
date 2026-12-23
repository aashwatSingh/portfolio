/**
 * Resurvey's street-level checks, ported from resurvey/checks.py and plan.py. Reading the town's free-text
 * work record happens ahead of time (scripts/export-demo-data.py); everything a slider can change runs here.
 * tests/unit/resurvey.test.ts checks all 1,078 streets against the Python code's own answers.
 */
export type WorkKind = 'resurface' | 'partial' | 'preserve' | 'patch' | 'unknown_work' | 'none';
export interface Segment {
  name: string;
  area: number | null;
  was: number;
  again: number | null;
  now: number;
  /** [kind, treatment as recorded, year, done after the survey] */
  work: [WorkKind, string, number, boolean | null][];
  unreadable: string[];
  utility: string | null;
  copies: number;
  adjusted: boolean;
  line: [number, number][][];
}
export interface Town {
  prev: { id: string; year: number };
  now: { id: string; year: number };
  years: number;
  height: number;
  segments: Segment[];
}
export type Bucket = 'AUTO_CARRY' | 'REVIEW_DATA_ANOMALY' | 'REVIEW_AMBIGUOUS_METADATA';
export interface Finding {
  check: string;
  title: string;
  detail: string;
  status: Bucket;
  score: number | null;
  note?: string | null;
}
export interface Result {
  segment: Segment;
  before: number;
  findings: Finding[];
  status: Bucket | null;
  planScore: number;
  delta: number;
}

/** The Python defaults, calibrated on Brookline. */
export const DEFAULTS = {
  gain: 8,
  patchedGain: 15,
  dropNoise: 5,
  dropRate: 4.2,
  rescore: 15,
  resetMargin: 5,
  pavedFloor: 70,
  newSurface: 85,
  aging: 1.3,
  resetDecay: 2,
};
export type Config = typeof DEFAULTS;

const SENTINELS = [0, -1, -999, -9999];
const BANDS: [string, number, number][] = [
  ['Defer Maintenance', 90, 0],
  ['Routine Maintenance', 80, 2],
  ['Preventative Maintenance', 65, 45],
  ['Minor Rehabilitation', 45, 95],
  ['Major Rehabilitation', -Infinity, 160],
];
const band = (score: number) => BANDS.find(([, above]) => score > above)!;
const valid = (x: number | null): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 100 && !SENTINELS.includes(x);
/** Python's rounding: an exact tie goes to the even digit (67.25 prints as 67.2), where toFixed rounds it up. */
export function fixed(x: number, digits: 0 | 1): string {
  const rest = Math.abs(x) % 1;
  if (digits === 0 && rest === 0.5) return String(2 * Math.round(x / 2));
  if (digits === 1 && rest === 0.25) return (x - Math.sign(x) * 0.05).toFixed(1);
  return x.toFixed(digits);
}
const signed = (x: number) => `${x >= 0 ? '+' : ''}${fixed(x, 1)}`;

export function check(s: Segment, town: Town, cfg: Config = DEFAULTS): Result {
  const { prev, now, years } = town;
  const again = valid(s.again) ? s.again : null;
  const before = again ?? s.was;
  const current = s.now;
  const findings: Finding[] = [];
  const add = (check: string, title: string, detail: string, status: Bucket = 'REVIEW_DATA_ANOMALY', score: number | null = null, note?: string | null) =>
    findings.push({ check, title, detail, status, score, note });

  const hasArea = s.area !== null && s.area > 0;
  if (!hasArea)
    add('no_area', 'No area on record', "The segment has no usable area, so the plan dollars riding on it can't be priced.", 'REVIEW_AMBIGUOUS_METADATA');
  if (SENTINELS.includes(before) || SENTINELS.includes(current)) {
    add('sentinel_score', 'Placeholder score', `Scores on record: ${before} (${prev.id}) and ${current} (${now.id}).`, 'REVIEW_AMBIGUOUS_METADATA');
  } else if (!valid(before) || !valid(current)) {
    add('invalid_score', 'Score missing or out of range', `Scores on record: ${before} (${prev.id}) and ${current} (${now.id}).`);
  } else {
    if (again !== null && valid(s.was) && Math.abs(again - s.was) > cfg.rescore)
      add(
        'rescored',
        'Two scores for the same photos',
        `The ${prev.id} survey scored it ${fixed(s.was, 1)}; the same photos, scored again, gave ${fixed(again, 1)}. ` +
          `Every comparison with ${prev.id} depends on which is right.`,
      );
    if (s.unreadable.length)
      add(
        'unreadable_work',
        "Work on record that can't be read",
        `On record: ${s.unreadable.join('; ')}. It may explain the change, so the change isn't judged until someone reads the record.`,
        'REVIEW_AMBIGUOUS_METADATA',
      );
    checkChange(s, before, current, town, cfg, add);
  }

  if (s.copies === 0) add('no_id', 'No segment ID', 'The row has no segment ID.', 'REVIEW_AMBIGUOUS_METADATA');
  else if (s.copies > 1) add('duplicate_id', 'Segment ID used more than once', `${s.copies} rows share this ID.`, 'REVIEW_AMBIGUOUS_METADATA');

  // One bucket per street: a data anomaly, then an ambiguous record, then auto-carry. A disagreement about
  // the earlier photos alone gives way when paving since then settles the score.
  const carried = findings.some((f) => f.status === 'AUTO_CARRY');
  const live = findings.filter((f) => !(carried && f.check === 'rescored'));
  const status =
    (['REVIEW_DATA_ANOMALY', 'REVIEW_AMBIGUOUS_METADATA', 'AUTO_CARRY'] as const).find((b) => live.some((f) => f.status === b)) ?? null;

  const scores = findings.map((f) => f.score).filter((x): x is number => x !== null);
  const planScore = status === 'AUTO_CARRY' ? Math.max(...scores) : current;
  const unpriced = findings.some((f) => ['no_area', 'duplicate_id', 'no_id', 'sentinel_score'].includes(f.check));
  let delta = 0;
  if (findings.length && !unpriced && valid(before) && valid(current)) {
    const reference = scores.length ? Math.max(...scores) : before - cfg.aging * years;
    delta = (band(reference)[2] - band(current)[2]) * (hasArea ? s.area! : 0);
  }
  return { segment: s, before, findings, status, planScore, delta };
}

type Add = (check: string, title: string, detail: string, status?: Bucket, score?: number | null, note?: string | null) => void;

function checkChange(s: Segment, before: number, current: number, { prev, now, years }: Town, cfg: Config, add: Add) {
  const resurfaced = s.work.filter((w) => w[0] === 'resurface');
  if (resurfaced.length) {
    const [, treatment, year, after] = resurfaced.reduce((a, b) => (b[2] > a[2] ? b : a));
    const reset = 100 - cfg.resetDecay * Math.max(0, now.year - year);
    const low = current < reset - cfg.resetMargin;
    if (year > now.year || (year === now.year && after === true)) {
      if (low)
        add(
          'resurfaced',
          'Resurfaced after it was scored',
          `${treatment} on record after the ${now.id} survey. The survey's ${fixed(current, 1)} is the road before the work; a new surface is carried at ${fixed(reset, 0)}.`,
          'AUTO_CARRY',
          reset,
        );
    } else if (year === now.year && after === null) {
      if (low)
        add(
          'same_year',
          "Paved in the survey's year, order unknown",
          `${treatment} on record in ${year}, the year of the survey, with no date to say which came first. The survey's ${fixed(current, 1)} stands; if the work came after it, the plan should carry ${fixed(reset, 0)}.`,
          'REVIEW_AMBIGUOUS_METADATA',
          reset,
        );
    } else if (year > prev.year || (year === prev.year && before < cfg.newSurface)) {
      if (year === prev.year && current >= cfg.pavedFloor) return;
      if (current < cfg.pavedFloor)
        add(
          'not_seen',
          'Low score despite recent paving',
          `${treatment} on record in ${year}, before this survey, but the road scored ${fixed(current, 1)}. The date, the extent of the work, or the work itself needs checking.`,
          'REVIEW_DATA_ANOMALY',
          reset,
        );
      else if (low && year > prev.year)
        add(
          'resurfaced_low',
          'Resurfaced before the survey, scored low',
          `${treatment} on record in ${year}, before this survey, which scored it ${fixed(current, 1)}. A surface that new is usually carried at ${fixed(reset, 0)}, but the survey saw the road: its score stands until someone checks the work's date and extent.`,
          'REVIEW_DATA_ANOMALY',
          reset,
        );
    }
    return;
  }
  if (s.work.some((w) => w[0] === 'partial') || s.unreadable.length) return;

  const change = current - before;
  const patched = s.work.some((w) => w[0] === 'patch');
  if (change > (patched ? cfg.patchedGain : cfg.gain))
    add(
      'gain',
      'Better, with no paving on record',
      `Rose ${signed(change)} points (${fixed(before, 1)} to ${fixed(current, 1)}) with ${patched ? 'only patching' : 'no work'} on record. ` +
        "Roads don't heal: unrecorded paving, or a scoring artifact such as shadow or fewer photos.",
    );
  const limit = cfg.dropNoise + cfg.dropRate * years;
  if (change < -limit)
    add(
      'drop',
      'Fell faster than roads fall',
      `Fell ${signed(change)} points (${fixed(before, 1)} to ${fixed(current, 1)}) in ${fixed(years, 1)} years. A road that starts in ${band(before)[0]} is expected to lose at most about ${fixed(limit, 0)} in that time.`,
      'REVIEW_DATA_ANOMALY',
      null,
      s.utility,
    );
}

export function run(town: Town, cfg: Config = DEFAULTS): Result[] {
  return town.segments.map((s) => check(s, town, cfg));
}

export function tally(results: Result[]) {
  const status: Record<Bucket, number> = { AUTO_CARRY: 0, REVIEW_DATA_ANOMALY: 0, REVIEW_AMBIGUOUS_METADATA: 0 };
  let adjusted = 0;
  let caught = 0;
  let caughtIndependent = 0;
  for (const r of results) {
    if (r.status) status[r.status] += 1;
    if (!r.segment.adjusted) continue;
    adjusted += 1;
    if (r.findings.length) caught += 1;
    if (r.findings.some((f) => f.check !== 'rescored')) caughtIndependent += 1;
  }
  return { flagged: results.filter((r) => r.findings.length).length, status, adjusted, caught, caughtIndependent };
}
