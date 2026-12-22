import { nomComplet } from '../src/lib/nom';

test('un prénom seul ne suffit pas, un nom complet oui', () => {
  for (const n of ['Camille', ' Camille ', 'Marie-Ève', 'Camille E.', 'Camille 2', '']) expect(nomComplet(n)).toBe(false);
  for (const n of ['Camille Exemple', 'Li Wu', 'Jean de la Fiction', 'Éloïse Ünal']) expect(nomComplet(n)).toBe(true);
});
