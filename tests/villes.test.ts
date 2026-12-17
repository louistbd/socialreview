import { libelleVille, lieu, regionEtPays } from '@/lib/villes';

const montreal = { id: 6077243, nom: 'Montréal', region: 'Quebec', pays: 'CA' };

test('une ville : nom, région accentuée, pays en toutes lettres', () => {
  expect(libelleVille(montreal)).toBe('Montréal, Québec, Canada');
  expect(libelleVille({ ...montreal, region: null })).toBe('Montréal, Canada');
  expect(regionEtPays({ ...montreal, region: 'Guadeloupe', pays: 'GP' })).toBe('Guadeloupe');
});

test('lieu : la ville, sinon l’ancienne région, sinon rien', () => {
  expect(lieu({ region: null, ville: montreal })).toBe('Montréal, Québec, Canada');
  expect(lieu({ region: 'Bretagne', ville: null })).toBe('Bretagne');
  expect(lieu({ region: null, ville: null })).toBe('');
});
