import { COULEURS_AVATAR, couleurDe, initialesDe } from '@/lib/avatar';

test('un nom donne toujours la même couleur, avec ou sans @', () => {
  expect(couleurDe('@Camille')).toBe(couleurDe('camille '));
  expect(COULEURS_AVATAR).toContain(couleurDe('Sacha'));
  expect(new Set(['Sacha', 'Inès', 'Léa', 'Hugo', 'Awa', 'Camille', 'Noé', 'Zoé'].map(couleurDe)).size).toBeGreaterThan(3);
});

test.each([['Sacha Fictif', 'SF'], ['Jean Pierre Martin', 'JM'], ['@camille.ex', 'C'], ['sam_k', 'S'], ['élodie', 'É'], ['  ', '?'], ['7 à la maison', '7M']])('initiales de « %s » : %s', (nom, attendu) => {
  expect(initialesDe(nom)).toBe(attendu);
});
