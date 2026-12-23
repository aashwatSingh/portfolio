/**
 * LineCheck's verifier, ported from linecheck/verify.py and carryover.py.
 * tests/unit/linecheck.test.ts checks it against the Python code's own verdicts.
 */
export interface Target {
  form: string;
  line: string;
  label: string;
}
export interface Question {
  id: string;
  client: string;
  prompt: string;
  year: number;
  targets: Target[];
  combine: string;
  invariant: string | null;
  gold: number;
}
export interface Citation {
  doc: string;
  page: number;
  line: string;
  value: number;
}
export interface Attempt {
  answer: number | null;
  mode?: string;
  citations: Citation[];
}
/** [line, label, amount as printed, amount as a number] */
export type Row = [string, string, string, number | null];
export interface Page {
  doc: string;
  page: number;
  form: string | null;
  formName: string;
  year: number | null;
  amended: boolean;
  prepared: string;
  rows: Row[];
}
export interface Check {
  name: string;
  ok: boolean;
  detail: string;
  citation: number | null;
}
export interface Verdict {
  status: 'accept' | 'reject' | 'abstain';
  checks: Check[];
}

const FORM_NAMES: Record<string, string> = {
  carryover_worksheet: 'Capital Loss Carryover Worksheet',
  schedule_d: 'Schedule D (Form 1040)',
  form_1040x: 'Form 1040-X',
  form_1099b: 'Form 1099-B',
  form_1040: 'Form 1040',
};

export function formatAmount(value: number | null): string {
  if (value === null) return 'nothing';
  if (value === 0) return '-0-';
  return value < 0 ? `(${group(-value)})` : group(value);
}
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const cite = (p: Page) => `${p.doc} p.${p.page}`;
export const versionLabel = (p: Page) =>
  `${p.amended ? 'amended' : 'original'}${p.prepared ? `, prepared ${p.prepared}` : ''}`;

const words = (text: string) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).join(' ');
const labelMatches = (needle: string, haystack: string) => ` ${words(haystack)} `.includes(` ${words(needle)} `);

/** An amended page beats the original, and a later preparation date beats an earlier one. */
function newer(a: Page, b: Page): number {
  return Number(a.amended) - Number(b.amended) || (a.prepared < b.prepared ? -1 : a.prepared > b.prepared ? 1 : 0);
}
function newest(pages: Page[], form: string, year: number): Page | null {
  const matches = pages.filter((p) => p.form === form && p.year === year);
  if (!matches.length) return null;
  const top = matches.reduce((best, p) => (newer(p, best) > 0 ? p : best));
  const latest = matches.filter((p) => newer(p, top) === 0);
  if (new Set(latest.map((p) => p.doc)).size > 1) throw new Error('two documents claim to be current');
  return latest[0];
}
function supersededBy(page: Page, pages: Page[]): Page | null {
  const latest = page.form && page.year ? newest(pages, page.form, page.year) : null;
  return latest === null || latest === page || newer(latest, page) <= 0 ? null : latest;
}

/** The IRS Capital Loss Carryover Worksheet, lines 1 to 13. Losses come in negative and go out positive. */
export function capitalLossCarryover(line1: number, d7: number, d15: number, d16: number, d21: number) {
  if (d21 >= 0 || d16 >= 0 || !(-d21 < -d16 || line1 < 0)) return { short: 0, long: 0 };
  const line4 = Math.min(-d21, Math.max(0, line1 - d21));
  const line5 = d7 < 0 ? -d7 : 0;
  const short = d7 < 0 ? Math.max(0, line5 - (line4 + Math.max(0, d15))) : 0;
  const long = d15 < 0 ? Math.max(0, -d15 - (Math.max(0, d7) + Math.max(0, line4 - line5))) : 0;
  return { short, long };
}

function need(page: Page | null, line: string, what: string): number {
  if (!page) throw new Error(`no ${what} for the year in this folder`);
  const value = page.rows.find((r) => r[0] === line)?.[3] ?? null;
  if (value === null) throw new Error(`${cite(page)} has no readable line ${line}`);
  return value;
}

/** Works the answer out again from the source forms, without looking at what the model said. */
function recompute(kind: string, pages: Page[], year: number): { value: number; how: string } {
  const f = newest(pages, 'form_1040', year);
  if (kind === 'agi') {
    const value = need(f, '9', 'Form 1040') - need(f, '10', 'Form 1040');
    return { value, how: `Line 9 minus line 10 on ${cite(f!)} gives ${formatAmount(value)}.` };
  }
  if (kind === 'taxable_income') {
    const value = Math.max(0, need(f, '11', 'Form 1040') - need(f, '14', 'Form 1040'));
    return { value, how: `Line 11 minus line 14 on ${cite(f!)}, floored at zero, gives ${formatAmount(value)}.` };
  }
  const d = newest(pages, 'schedule_d', year);
  const [d7, d15, d16, d21] = ['7', '15', '16', '21'].map((line) => need(d, line, 'Schedule D'));
  if (d7 + d15 !== d16) throw new Error(`${cite(d!)} doesn't add up`);
  if (d16 < 0 && d21 !== Math.max(d16, -3000) && d21 !== Math.max(d16, -1500))
    throw new Error(`${cite(d!)} line 21 isn't the allowed part of line 16's loss`);
  const line1 = need(f, '11', 'Form 1040') - need(f, '14', 'Form 1040');
  const { short, long } = capitalLossCarryover(line1, d7, d15, d16, d21);
  const value = -(short + long);
  return {
    value,
    how:
      `Re-running the IRS carryover worksheet on ${cite(d!)} (lines 7, 15, 16, 21) and ${cite(f!)} (lines 11, 14) ` +
      `gives ${group(short)} short-term + ${group(long)} long-term = ${formatAmount(value)}.`,
  };
}

export function verify(question: Question, attempt: Attempt, pages: Page[]): Verdict {
  if (attempt.answer === null)
    return { status: 'abstain', checks: [{ name: 'abstained', ok: true, detail: 'The model said it could not find the answer.', citation: null }] };

  const checks: Check[] = [];
  const add = (name: string, ok: boolean, detail: string, citation: number | null = null) =>
    checks.push({ name, ok, detail, citation });
  const { targets, year } = question;
  const { citations } = attempt;
  const named = (list: Target[]) => list.map((t) => `${FORM_NAMES[t.form]} line ${t.line}`).join(', ');

  if (citations.length) add('grounded', true, `Cites ${citations.length} line${citations.length !== 1 ? 's' : ''}.`);
  else add('grounded', false, "No citation. A number with no source can't be reviewed, even when it happens to be right.");

  const covered = new Map<Target, number>();
  citations.forEach((c, i) => {
    const page = pages.find((p) => p.doc === c.doc && p.page === c.page);
    if (!page) return add('found', false, `${c.doc} has no page ${c.page} in this client's folder.`, i);
    const where = cite(page);

    const right = targets.some((t) => t.form === page.form);
    add('form', right, right ? `${where} is ${page.formName}.` : `${where} is ${page.formName}; this answer has to come from ${named(targets)}.`, i);

    if (page.year === year) add('tax_year', true, `${where} is for tax year ${page.year}.`, i);
    else if (page.year === null) add('tax_year', false, `${where} has no readable tax year; the question asks about ${year}.`, i);
    else add('tax_year', false, `${where} is from the ${page.year} return; the question asks about ${year}.`, i);

    const next = supersededBy(page, pages);
    if (!next) add('current_version', true, `${where} is the current version (${versionLabel(page)}).`, i);
    else add('current_version', false, `${where} (${versionLabel(page)}) was replaced by ${cite(next)} (${versionLabel(next)}).`, i);

    const row = page.rows.find((r) => r[0] === c.line);
    const target = targets.find((t) => t.form === page.form && t.line === c.line);
    if (!row) return add('line', false, `${where} has no line ${c.line}.`, i);
    const [, label, printed, value] = row;
    if (!target) add('line', false, `Line ${c.line} of ${page.formName} (“${label}”) isn't a line this question needs (${named(targets)}).`, i);
    else if (!labelMatches(target.label, label)) add('line', false, `Line ${c.line} on ${where} reads “${label}”, not “${target.label}”.`, i);
    else {
      add('line', true, `Line ${c.line} reads “${label}”.`, i);
      covered.set(target, (covered.get(target) ?? 0) + 1);
    }

    if (value === c.value) add('value', true, `Line ${c.line} shows ${printed || 'blank'}, as cited.`, i);
    else add('value', false, `Line ${c.line} on ${where} shows ${printed || 'blank'}; the model cited ${formatAmount(c.value)}.`, i);
  });

  if (citations.length) {
    const missing = targets.filter((t) => !covered.get(t));
    const repeated = targets.filter((t) => (covered.get(t) ?? 0) > 1);
    if (missing.length) add('complete', false, `The answer needs ${named(missing)}, which the citations don't reach.`);
    else if (repeated.length) add('complete', false, `The citations count ${named(repeated)} more than once; each line the answer needs is cited once.`);
    else add('complete', true, 'Every line the answer needs is cited exactly once.');

    const values = citations.map((c) => c.value);
    const negative = values.filter((v) => v < 0).map(formatAmount);
    const sum = values.reduce((a, b) => a + b, 0);
    const combined = question.combine === 'negative_sum' ? 0 - sum : values.length === 1 ? values[0] : null;
    if (question.combine === 'negative_sum' && negative.length) {
      const listed = negative.length === 1 ? negative[0] : `${negative.slice(0, -1).join(', ')} and ${negative.at(-1)}`;
      add('adds_up', false, `The answer adds carryovers, which are printed as positive amounts, but the cited ${listed} ${negative.length === 1 ? 'is a loss' : 'are losses'}.`);
    } else if (combined === attempt.answer) add('adds_up', true, `The cited values give ${formatAmount(combined)}, the answer given.`);
    else add('adds_up', false, `The cited values give ${formatAmount(combined)}, but the answer given is ${formatAmount(attempt.answer)}.`);
  }

  if (question.invariant) {
    try {
      const { value, how } = recompute(question.invariant, pages, year);
      add('recomputed', value === attempt.answer, value === attempt.answer ? how : `${how} The answer given is ${formatAmount(attempt.answer)}.`);
    } catch (err) {
      add('recomputed', false, `Couldn't re-derive the answer: ${(err as Error).message}.`);
    }
  }
  return { status: checks.every((c) => c.ok) ? 'accept' : 'reject', checks };
}
