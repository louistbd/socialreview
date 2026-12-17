import { libelleVille, lieu } from '@/lib/villes';

const montreal = { id: 6077243, nom: 'Montréal', region: 'Quebec', pays: 'CA' };

test('une ville : nom, région, pays', () => {
  expect(libelleVille(montreal)).toBe('Montréal, Quebec, CA');
  expect(libelleVille({ ...montreal, region: null })).toBe('Montréal, CA');
});

test('lieu : la ville, sinon l’ancienne région, sinon rien', () => {
  expect(lieu({ region: null, ville: montreal })).toBe('Montréal, Quebec, CA');
  expect(lieu({ region: 'Bretagne', ville: null })).toBe('Bretagne');
  expect(lieu({ region: null, ville: null })).toBe('');
});
