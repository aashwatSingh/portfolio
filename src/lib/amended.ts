/**
 * Amended's rule comparison, ported from amended/facts.py: which parts of a rule changed what a reviewer has
 * to check. tests/unit/amended.test.ts checks it against the Python code on real policy text.
 */
const WORDS: Record<string, number> = Object.fromEntries(
  'zero one two three four five six seven eight nine ten eleven twelve'.split(' ').map((w, n) => [w, n]),
);
WORDS.thirty = 30;
WORDS.ninety = 90;
const NUMBER = `(?:\\d+(?:\\.\\d+)?|${Object.keys(WORDS).filter((w) => w !== 'zero').join('|')})`;
const UNIT =
  '(calendar |business |working )?(day|week|month|year|hour|minute|session|percent|children|child|unit|event|visit)s?\\b';
// The nearest unit wins: "30 treatment visits per calendar year" is 30 visits.
const QUANTITY = new RegExp(`\\b(${NUMBER})(?:\\s*\\(\\d+\\))?[\\s-]*(?:%|(?:[a-z/-]+ ){0,3}?${UNIT})`, 'gi');
const RANGE = new RegExp(`\\b(${NUMBER})\\s*-?\\s*(?:-|to)\\s*(${NUMBER})\\b`, 'gi');
const PLAIN = /(?<![\w.§-])(\d+(?:\.\d+)?)(?![\w§]|\.\d)/g;
const REFERENCE = new RegExp(
  [
    'https?://\\S+',
    '§+\\s*[\\w.()-]+',
    '\\b(?:sub)?sections?\\s+[\\d.]+[\\w.]*(?:(?:, (?:and )?| and | or )[\\d.]+[\\w.]*)*',
    '\\b\\d+ ?(?:U\\.S\\.C\\.?|CFR|NCAC|C\\.F\\.R\\.)\\s*§*\\s*[\\w.()]+',
    '\\bArticle \\w+',
    '\\bChapter \\w+',
    '\\bTitle \\d+',
    '\\b\\d{1,2}-[A-Z]\\b',
    '\\bpolicy(?: no:?)? \\d+[A-Z]?(?:-\\d+)?\\b',
    '\\b\\d{1,2}[A-Z](?:-\\d+)?\\b',
  ].join('|'),
  'gi',
);
const CODES = /\b\d{5}\b/g;
const DUTY = /\b(must|shall|required?|requires|needs? to|has to|mandatory)\b/i;
const CHOICE = /\b(may|can|could|permissible|acceptable|optional)\b/i;
const ADVICE = /\bshould\b/i;
const NEGATIVE = /\b(not|never|no|none|cannot|without|nor)\b/i;
const CLAUSE = /[,;:.()]|\b(?:and|or|but)\b|(?=\bnor\b)/i;
const CANCELS =
  /\b(?:not|never)\s+(?:not|never|without)\b|\b(?:not|never|cannot)\s+(?:\w+\s+){0,2}(?:refus|den[iy]|reject|withh|declin|exclud)\w*\b(?:\s+\w+){0,4}\s+without\b/gi;

/** Even out typography so that only wording is compared. */
export function plain(text: string): string {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—\u2011]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/^note:\s*/, '')
    .replace(/[;,]?\s*(?:and|or)?\s*[.;:,]*$/, '');
}
export const tokens = (text: string): string[] => plain(text).match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];

const number = (text: string) => String(WORDS[text.toLowerCase()] ?? Number(text));

/** Numbers with their units, such as "6 calendar month" or "30 visit". */
function quantities(text: string): string[] {
  const body = plain(text)
    .replace(REFERENCE, ' ')
    .replace(/\b(to|than|of|least)(?=\d)/g, '$1 ') // "up to180 days"
    .replace(CODES, ' ');
  const found: string[] = [];
  const spent: [number, number][] = [];
  for (const m of body.matchAll(RANGE)) {
    found.push(`${number(m[1])} to ${number(m[2])}`);
    spent.push([m.index, m.index + m[0].length]);
  }
  for (const m of body.matchAll(QUANTITY)) {
    const unit = (m[3] ?? 'percent').toLowerCase();
    found.push([number(m[1]), (m[2] ?? '').trim().toLowerCase(), unit === 'children' ? 'child' : unit].filter(Boolean).join(' '));
    spent.push([m.index, m.index + m[0].length]);
  }
  for (const m of body.matchAll(PLAIN)) if (!spent.some(([a, b]) => a <= m.index && m.index < b)) found.push(number(m[1]));
  return found;
}

/** How binding a rule is, and the word that says so. */
function binding(text: string): [string, string] {
  const body = text.replace(/\([^)]*\)/g, ' ');
  for (const [name, pattern] of [['must', DUTY], ['should', ADVICE], ['may', CHOICE]] as const) {
    const m = pattern.exec(body);
    if (m) return [name, m[0].toLowerCase()];
  }
  return ['', ''];
}
const billingCodes = (text: string) => new Set(text.replace(REFERENCE, ' ').match(CODES) ?? []);
const negated = (text: string) => text.split(CLAUSE).some((clause) => NEGATIVE.test(clause.replace(CANCELS, ' ')));

function minus(a: string[], b: string[]): string[] {
  const left = [...b];
  return a.filter((x) => {
    const i = left.indexOf(x);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
}
const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const unique = (items: string[]) => [...new Set(items)].sort(byCode);

function say(items: string[]): string {
  return items
    .map((item) => {
      const [count, ...rest] = item.split(' ');
      const unit = rest.join(' ');
      if (!unit || count === '1' || unit.endsWith('percent') || ` ${item} `.includes(' to ')) return item;
      return unit === 'child' ? `${count} children` : `${item}s`;
    })
    .join(', ');
}
function change(gone: string[], come: string[], what = ''): string {
  if (gone.length && come.length) return `${what}${say(gone)} → ${say(come)}`;
  return come.length ? `adds ${what}${say(come)}` : `drops ${what}${say(gone)}`;
}

/** Plain-language list of what changed in substance. Empty means wording only. */
export function differences(before: string, after: string): string[] {
  const out: string[] = [];
  const [was, now] = [quantities(before), quantities(after)];
  let gone = minus(was, now).sort(byCode);
  const come = minus(now, was).sort(byCode);
  // "21" and "21 years" are the same number when one side leaves the unit out.
  gone = gone.filter((item) => {
    const i = come.findIndex((c) => c.split(' ')[0] === item.split(' ')[0] && (!c.includes(' ') || !item.includes(' ')));
    if (i >= 0) come.splice(i, 1);
    return i < 0;
  });
  if (gone.length || come.length) out.push(change(unique(gone), unique(come)));

  const [codesWas, codesNow] = [billingCodes(before), billingCodes(after)];
  const lost = [...codesWas].filter((c) => !codesNow.has(c)).sort(byCode);
  const gained = [...codesNow].filter((c) => !codesWas.has(c)).sort(byCode);
  if (lost.length || gained.length) out.push(change(lost, gained, 'code '));

  const [[a, wasWord], [b, nowWord]] = [binding(before), binding(after)];
  if (a && b && a !== b) out.push(`“${wasWord}” → “${nowWord}”`);
  if (negated(before) !== negated(after)) out.push(negated(before) ? 'drops “not”' : 'adds “not”');
  return out;
}

export type Status = 'same' | 'reworded' | 'changed';
export function compare(before: string, after: string): { status: Status; found: string[] } {
  if (tokens(before).join('') === tokens(after).join('')) return { status: 'same', found: [] };
  const found = differences(before, after);
  return { status: found.length ? 'changed' : 'reworded', found };
}

export interface Piece {
  text: string;
  changed: boolean;
}
/** Word-by-word difference, for the highlight. Longest common run of words, case and punctuation ignored. */
export function highlight(before: string, after: string): { before: Piece[]; after: Piece[] } {
  const split = (t: string) => t.trim().split(/\s+/).filter(Boolean);
  const [a, b] = [split(before), split(after)];
  const key = (w: string) => plain(w).replace(/[^a-z0-9%]/g, '');
  const [ka, kb] = [a.map(key), b.map(key)];
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      best[i][j] = ka[i] === kb[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const keepA = new Set<number>();
  const keepB = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (ka[i] === kb[j]) {
      keepA.add(i++);
      keepB.add(j++);
    } else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  const pieces = (list: string[], keep: Set<number>) =>
    list.reduce<Piece[]>((out, word, i) => {
      const changed = !keep.has(i);
      const last = out.at(-1);
      if (last && last.changed === changed) last.text += ` ${word}`;
      else out.push({ text: word, changed });
      return out;
    }, []);
  return { before: pieces(a, keepA), after: pieces(b, keepB) };
}
