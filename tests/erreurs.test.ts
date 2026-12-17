import { messageErreur } from '@/lib/erreurs';

test('traduit les erreurs connues', () => {
  expect(messageErreur({ message: 'fiche_bloquee' })).toContain('supprimée par la personne');
  expect(messageErreur({ message: 'auto_avis' })).toContain('toi-même');
  expect(messageErreur({ message: 'Database error saving new user' })).toContain('Pseudo');
  expect(messageErreur({ message: 'Invalid login credentials' })).toContain('mot de passe');
});

test('message par défaut', () => {
  expect(messageErreur({ message: 'xyz' })).toBe('Une erreur est survenue.');
});
