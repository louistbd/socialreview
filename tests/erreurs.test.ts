import { messageErreur } from '@/lib/erreurs';

test('traduit les erreurs connues', () => {
  expect(messageErreur({ message: 'fiche_bloquee' })).toContain('supprimée par la personne');
  expect(messageErreur({ message: 'auto_avis' })).toContain('toi-même');
  expect(messageErreur({ message: 'Database error saving new user' })).toContain('pseudo est déjà pris');
  expect(messageErreur({ message: 'Invalid login credentials' })).toContain('mot de passe');
});

test("traduit les erreurs d'inscription et de réseau", () => {
  expect(messageErreur({ message: 'Email address "a@b.c" is invalid' })).toContain('Courriel');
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

test('message par défaut : quoi faire, un code, jamais le message brut', () => {
  expect(messageErreur({ message: 'xyz' })).toMatch(/Réessaie.*capture d'écran.*\(code xyz\)$/);
  const brut = messageErreur({ message: 'duplicate key (email)=(camille@example.com)', code: '23505' });
  expect(brut).toContain('(code 23505)');
  expect(brut).not.toMatch(/camille|duplicate/);
});

test('base arrêtée : pas de page web ni d’anglais dans le message', () => {
  for (const message of ['<html>Project paused</html>', "Unexpected token '<', \"<html>\" is not valid JSON", 'internal', 'upstream connect error']) {
    expect(messageErreur({ message })).toBe('Avisé ne répond pas en ce moment. Réessaie dans quelques minutes.');
  }
});

test('inscriptions fermées, courriels impossibles, trop de demandes : le code passe avant le texte', () => {
  expect(messageErreur({ code: 'signup_disabled', message: 'Signups not allowed for this instance' })).toContain('inscriptions sont fermées');
  expect(messageErreur({ code: 'email_address_not_authorized', message: 'Email address "a@b.c" cannot be used as it is not authorized' })).toContain('Demande un lien');
  for (const code of ['over_request_rate_limit', 'over_email_send_rate_limit']) expect(messageErreur({ code, message: 'For security purposes, wait 40 seconds' })).toContain('Trop de tentatives');
  expect(messageErreur({ code: 'P0001', message: 'rate limit (retour)' })).toContain('demain');
  expect(messageErreur({ code: '23503', message: 'insert on table "retours" violates foreign key constraint "retours_user_id_fkey"' })).toContain("n'existe plus");
});
