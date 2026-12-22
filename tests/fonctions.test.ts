import { messageErreur } from '@/lib/erreurs';
import { cheminNoter, suiteSure } from '@/lib/recuperation';
import { estNouveau } from '@/lib/visites';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

test('cheminNoter garde la fiche et le rôle, et passe suiteSure', () => {
  expect(cheminNoter({})).toBe('/noter');
  expect(cheminNoter({ fiche: 'f1', role: 'coloc', autre: 'x' })).toBe('/noter?fiche=f1&role=coloc');
  expect(cheminNoter({ nom: 'A & B' })).toBe('/noter?nom=A%20%26%20B');
  expect(suiteSure(cheminNoter({ fiche: 'f1' }))).toBe('/noter?fiche=f1');
});

test('estNouveau : lisible après la dernière visite', () => {
  expect(estNouveau('2026-12-20T10:00:00+00:00', null)).toBe(true);
  expect(estNouveau('2026-12-20T10:00:00+00:00', '2026-12-19T10:00:00+00:00')).toBe(true);
  expect(estNouveau('2026-12-20T10:00:00.123456+00:00', '2026-12-20T10:00:00.123456+00:00')).toBe(false);
});

test('une panne réseau se dit pareil sur chaque navigateur', () => {
  for (const m of ['TypeError: Failed to fetch', 'TypeError: Load failed', 'NetworkError when attempting to fetch resource.', 'Network request failed']) {
    expect(messageErreur({ message: m })).toMatch(/Impossible de joindre Avisé/);
  }
});
