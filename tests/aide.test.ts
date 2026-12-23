import { AIDE, numeroUrgence, paysDe } from '../src/lib/aide';

test('le fuseau passe avant la langue, puis la langue, sinon on ne sait pas', () => {
  expect(paysDe('Europe/Paris', 'fr-CA')).toBe('FR'); // en voyage à Paris : les numéros d'ici
  expect(paysDe('Indian/Reunion', 'fr-FR')).toBe('FR');
  expect(paysDe('America/Toronto', 'fr-FR')).toBe('CA');
  expect(paysDe('America/Montreal', undefined)).toBe('CA');
  expect(paysDe('UTC', 'fr-FR')).toBe('FR');
  expect(paysDe('America/New_York', 'en-CA')).toBe('CA');
  expect(paysDe('Europe/Brussels', 'fr-BE')).toBeNull();
  expect(paysDe('America/New_York', 'en-US')).toBeNull();
  expect(paysDe(undefined, undefined)).toBeNull();
});

test('pays inconnu : les deux numéros d’urgence ; chaque lien compose le numéro affiché', () => {
  expect(numeroUrgence(null)).toMatch(/112.*911/);
  for (const [num, , lien] of [...AIDE.FR, ...AIDE.CA]) expect(lien.replace(/^(tel|sms):1?/, '')).toBe(num.replace(/\D/g, '').replace(/^1/, ''));
});
