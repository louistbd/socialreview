import { normalizeInsta } from '@/lib/insta';
import { REGIONS } from '@/lib/regions';

test('normalizeInsta nettoie les formes courantes', () => {
  expect(normalizeInsta('@Tom.DBS')).toBe('tom.dbs');
  expect(normalizeInsta('  tom.dbs ')).toBe('tom.dbs');
  expect(normalizeInsta('https://www.instagram.com/tom.dbs/')).toBe('tom.dbs');
  expect(normalizeInsta('instagram.com/tom.dbs?igsh=xyz')).toBe('tom.dbs');
});

test('normalizeInsta refuse les valeurs invalides', () => {
  expect(normalizeInsta('tom dbs')).toBeNull();
  expect(normalizeInsta('')).toBeNull();
  expect(normalizeInsta('a'.repeat(31))).toBeNull();
});

test('18 régions', () => {
  expect(REGIONS).toHaveLength(18);
});
