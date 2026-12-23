import { codePanne, morceauAbsent } from '../src/lib/panne';

const erreur = (message: string, stack: string) => Object.assign(new TypeError(message), { stack });

test('le code dit où ça a planté, sans citer de donnée', () => {
  const chrome = erreur('Cannot read camille@example.com', 'TypeError: Cannot read camille@example.com\n    at x (https://avise.app/_expo/static/js/web/noter-a8e8b3e1cab6b53fb5971171d70ef9d5.js:1:2045)');
  expect(codePanne(chrome)).toBe('TypeError noter-a8e8 1:2045');
  const safari = erreur('x', 'x@https://avise.app/_expo/static/js/web/[id]-d2b88096590123243b422e155f910343.js:2:7\n@[native code]');
  expect(codePanne(safari)).toBe('TypeError [id]-d2b8 2:7');
  expect(codePanne(erreur('secret', 'secret'))).toBe('TypeError');
});

test('un morceau remplacé par une nouvelle version est reconnu', () => {
  expect(morceauAbsent(new Error('Loading module https://avise.app/_expo/static/js/web/noter-1.js failed.\n(error: x)'))).toBe(true);
  expect(morceauAbsent(new Error('x is not a function'))).toBe(false);
});
