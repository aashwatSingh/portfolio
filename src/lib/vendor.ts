/**
 * Tax Shoebox's vendor key, copied from supabase/functions/_shared/types.ts in tax-shoebox-app.
 * Two spellings of one merchant have to give the same key, or the second one costs another AI call.
 */
export function normalizeVendor(raw: string | null | undefined): string {
  if (!raw) return '';
  const words = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // accents
    .replace(/\bwww\.|\.(com|org|net|gov|edu|io)\b/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  const named = words.filter((word, i) => i === 0 || !isOrderCode(word));
  const kept = PROCESSOR.test(named.join(' ')) ? words : named;
  return kept
    .join(' ')
    .replace(/\d+/g, ' ')
    .replace(/\b(llc|inc|corp|co|store|the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Nothing but a processor's name or its short prefix ("sq", "tst", "in"). */
const PROCESSOR = /^([a-z]{1,3}|paypal|venmo|cash app)$/;

/** Letters and digits mixed, unless it is a word with a store number: "market12". */
function isOrderCode(word: string): boolean {
  return word.length >= 5 && /[a-z]/.test(word) && /\d/.test(word) && !/^[a-z]{4,}\d+$/.test(word);
}

export interface Category {
  id: string;
  name: string;
  line: string;
}

/** The Schedule C lines the app files to. */
export const CATEGORIES: Category[] = [
  { id: 'advertising', name: 'Advertising', line: '8' },
  { id: 'car-truck', name: 'Car & truck', line: '9' },
  { id: 'contract-labor', name: 'Contract labor', line: '11' },
  { id: 'depreciation', name: 'Depreciation', line: '13' },
  { id: 'insurance', name: 'Insurance', line: '15' },
  { id: 'legal-professional', name: 'Legal & professional', line: '17' },
  { id: 'office', name: 'Office expense', line: '18' },
  { id: 'rent-other', name: 'Property rent', line: '20b' },
  { id: 'repairs', name: 'Repairs & maintenance', line: '21' },
  { id: 'supplies', name: 'Supplies', line: '22' },
  { id: 'taxes-licenses', name: 'Taxes & licenses', line: '23' },
  { id: 'travel', name: 'Travel', line: '24a' },
  { id: 'meals', name: 'Meals', line: '24b' },
  { id: 'utilities', name: 'Utilities', line: '25' },
  { id: 'other', name: 'Other expenses', line: '27a' },
];

/** A small shared cache, as earlier receipts would have left it. Vendors are from the app's sample data. */
export const SHARED_CACHE: Record<string, string> = Object.fromEntries(
  (
    [
      ['Amazon', 'supplies'],
      ['Adobe', 'office'],
      ['Uber', 'travel'],
      ['Lyft', 'travel'],
      ['Delta Air Lines', 'travel'],
      ['Airbnb', 'travel'],
      ['Shell', 'car-truck'],
      ['Chevron', 'car-truck'],
      ['Blue Bottle Coffee', 'meals'],
      ['Sweetgreen', 'meals'],
      ['Staples', 'office'],
      ['USPS', 'office'],
      ['FedEx Office', 'office'],
      ['Squarespace', 'advertising'],
      ['Google Ads', 'advertising'],
      ['Vistaprint', 'advertising'],
      ['Comcast Business', 'utilities'],
      ['Home Depot', 'repairs'],
      ['Hiscox', 'insurance'],
      ['WeWork', 'rent-other'],
      ['B&H Photo', 'supplies'],
      ['Blick Art Materials', 'supplies'],
    ] as const
  ).map(([vendor, category]) => [normalizeVendor(vendor), category]),
);

export type Source = 'correction' | 'cache' | 'claude' | 'none';

/** The app's order: this user's own correction, then the shared cache, then Claude. */
export function lookUp(raw: string, corrections: ReadonlyMap<string, string>) {
  const key = normalizeVendor(raw);
  if (!key) return { key, source: 'none' as Source, category: null };
  const own = corrections.get(key);
  if (own) return { key, source: 'correction' as Source, category: own };
  const shared = Object.hasOwn(SHARED_CACHE, key) ? SHARED_CACHE[key] : undefined;
  if (shared) return { key, source: 'cache' as Source, category: shared };
  return { key, source: 'claude' as Source, category: null };
}
