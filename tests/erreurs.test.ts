import { messageErreur } from '@/lib/erreurs';

test('traduit les erreurs connues', () => {
  expect(messageErreur({ message: 'fiche_bloquee' })).toContain('supprimée par la personne');
  expect(messageErreur({ message: 'auto_avis' })).toContain('toi-même');
  expect(messageErreur({ message: 'Database error saving new user' })).toContain('Pseudo');
  expect(messageErreur({ message: 'Invalid login credentials' })).toContain('mot de passe');
});

test("traduit les erreurs d'inscription et de réseau", () => {
  expect(messageErreur({ message: 'Email address "a@b.c" is invalid' })).toContain('E-mail');
  expect(messageErreur({ message: 'Email address not authorized' })).toContain('confirmation');
  expect(messageErreur({ message: 'Error sending confirmation email' })).toContain('confirmation');
  expect(messageErreur({ message: 'Network request failed' })).toContain('connexion');
  expect(messageErreur({ message: 'Failed to fetch' })).toContain('connexion');
});

test('traduit les erreurs de modération et de villes', () => {
  expect(messageErreur({ message: 'texte_interdit' })).toContain('mot interdit');
  expect(messageErreur({ message: 'limite_jour' })).toContain('10 avis');
  expect(messageErreur({ message: 'bloque' })).toContain('bloqué');
  expect(messageErreur({ message: 'new row for relation "fiches" violates check constraint "fiches_lieu_check"' })).toContain('ville');
});

test('message par défaut, avec la raison technique', () => {
  expect(messageErreur({ message: 'xyz' })).toBe('Une erreur est survenue (xyz).');
});
