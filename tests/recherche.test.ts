import { escapeLike, ilYa } from '@/lib/recherche';

test('escapeLike neutralise les jokers', () => {
  expect(escapeLike('50%_a')).toBe('50\\%\\_a');
  expect(escapeLike('a\\b')).toBe('a\\\\b');
  expect(escapeLike('tom')).toBe('tom');
});

test('ilYa en français', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  expect(ilYa('2026-12-16T11:59:30Z', now)).toBe("à l'instant");
  expect(ilYa('2026-12-16T11:00:00Z', now)).toBe('il y a 1 heure');
  expect(ilYa('2026-12-14T12:00:00Z', now)).toBe('il y a 2 jours');
});
