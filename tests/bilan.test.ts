import { anneeDuBilan, resumer } from '../src/lib/bilan';

jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

test('le bilan se propose en décembre et en janvier', () => {
  expect(anneeDuBilan(new Date(2026, 11, 1))).toBe(2026);
  expect(anneeDuBilan(new Date(2027, 0, 31))).toBe(2026);
  expect(anneeDuBilan(new Date(2027, 1, 1))).toBeNull();
});

test('le bilan garde le rôle le plus noté, sans mélanger les notes', () => {
  expect(resumer([])).toBeNull();
  expect(resumer([
    { note: 5, role: 'coloc', qualites: ['propre'] }, { note: 4, role: 'coloc', qualites: ['propre', 'fiable'] },
    { note: 4, role: 'coloc', qualites: [] }, { note: 1, role: 'vendeur', qualites: ['ponctuel'] },
  ])).toEqual({ nb: 4, role: 'coloc', nbDansLeRole: 3, moyenne: 4.3, qualites: ['propre', 'fiable'] });
});
