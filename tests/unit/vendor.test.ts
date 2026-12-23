import { expect, test } from 'vitest';
import { CATEGORIES, lookUp, normalizeVendor, SHARED_CACHE } from '@/lib/vendor';

// The first three tests are the app's own (supabase/functions/_tests/normalizeVendor.test.ts).
test('store numbers, suffixes and case do not split a vendor', () => {
  for (const raw of ['Staples #221', 'STAPLES, INC.', 'The Staples Store 0042', '  staples ']) expect(normalizeVendor(raw)).toBe('staples');
  expect(normalizeVendor('#1234')).toBe('');
  expect(normalizeVendor(null)).toBe('');
});
test('order codes and web addresses do not split a vendor', () => {
  for (const raw of ['AMAZON.COM*P71Q43B63 A', 'AMAZON.COM*FH5164X13', 'Amazon']) expect(normalizeVendor(raw)).toBe('amazon');
  for (const raw of ['GRAMMARLY COS2TDSGH', 'WWW.GRAMMARLY.COM']) expect(normalizeVendor(raw)).toBe('grammarly');
  expect(normalizeVendor('Café Río')).toBe('cafe rio');
});
test('different vendors are never merged through their payment processor', () => {
  const keys = ['SQ *TOZERT', 'SQ *R2D2CAFE', 'TST* 4GATES9', 'PAYPAL *ANNA9SHOP', 'PAYPAL *BOB7SHOP'].map(normalizeVendor);
  expect(new Set(keys).size).toBe(keys.length);
});
test('a correction beats the shared cache, and an unknown vendor goes to Claude', () => {
  expect(lookUp('AMAZON.COM*P71Q43B63 A', new Map()).source).toBe('cache');
  expect(lookUp('Amazon', new Map([['amazon', 'office']]))).toMatchObject({ source: 'correction', category: 'office' });
  expect(lookUp('Riverbend Kiln Supply', new Map()).source).toBe('claude');
  expect(lookUp('#1234', new Map()).source).toBe('none');
  expect(lookUp('constructor', new Map()).source).toBe('claude');
});
test('every cached vendor points at a real Schedule C line', () => {
  for (const id of Object.values(SHARED_CACHE)) expect(CATEGORIES.map((c) => c.id)).toContain(id);
});
