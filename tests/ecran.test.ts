import { appareilDe, ecranDOuJeViens, noterEcran } from '../src/lib/ecran';

test('l’appareil : un genre et un navigateur, jamais la version', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  expect(appareilDe(iphone)).toBe('téléphone ou tablette, Safari');
  expect(appareilDe(`${iphone} Instagram 300.0`)).toBe('téléphone ou tablette, ouvert dans Instagram ou Facebook');
  expect(appareilDe('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')).toBe('ordinateur, Chrome');
  expect(appareilDe('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18 Safari/605.1.15', true)).toBe('téléphone ou tablette, Safari');
});

test('l’écran d’où je viens, sans dire quelle fiche', () => {
  noterEcran('/fiche/1234'); noterEcran('/moi'); noterEcran('/moi');
  expect(ecranDOuJeViens()).toBe('/fiche');
});
