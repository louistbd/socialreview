import { sujetInterdit } from '../src/lib/sujets';

test('un sujet interdit est repéré en mot entier seulement', () => {
  expect(sujetInterdit('Il parlait beaucoup, mais payait à temps.')).toBe(false);
  expect(sujetInterdit('Le vélo était beau.')).toBe(true);
  expect(sujetInterdit('Depuis sa DEPRESSION, rien ne va')).toBe(true);
  expect(sujetInterdit('C’était son ex qui venait')).toBe(true);
  expect(sujetInterdit('Un texte exemplaire, sans expressions risquées.')).toBe(false);
});
