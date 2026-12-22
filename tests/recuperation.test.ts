import { lireLien, suiteSure } from '@/lib/recuperation';

test('lireLien lit la session du lien reçu par courriel', () => {
  expect(lireLien('https://x.app/nouveau-mot-de-passe#access_token=a.b&refresh_token=r&type=recovery'))
    .toEqual({ access_token: 'a.b', refresh_token: 'r' });
  expect(lireLien('appliavis://nouveau-mot-de-passe#access_token=a&refresh_token=r&type=recovery')).not.toBeNull();
});

test('lireLien refuse un lien absent, expiré ou d’un autre type', () => {
  expect(lireLien(null)).toBeNull();
  expect(lireLien('https://x.app/nouveau-mot-de-passe')).toBeNull();
  expect(lireLien('https://x.app/n#error=access_denied&error_code=otp_expired')).toBeNull();
  expect(lireLien('https://x.app/n#access_token=a&refresh_token=r&type=signup')).toBeNull();
});

test('suiteSure ne garde que le parcours Noter', () => {
  expect(suiteSure('/noter?role=proprio')).toBe('/noter?role=proprio');
  expect(suiteSure('/noter')).toBe('/noter');
  expect(suiteSure('https://ailleurs.com')).toBeNull();
  expect(suiteSure('//ailleurs.com/noter')).toBeNull();
  expect(suiteSure('/noterie')).toBeNull();
  expect(suiteSure(undefined)).toBeNull();
});
