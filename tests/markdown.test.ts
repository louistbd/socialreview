import { blocsMarkdown } from '../src/lib/markdown';

test('une liste collée à un paragraphe ou à un titre devient un bloc à part', () => {
  expect(blocsMarkdown('## Titre\nTu acceptes :\n- ces conditions ;\n- la charte.\n\nFin.')).toEqual([
    '## Titre', 'Tu acceptes :', '- ces conditions ;\n- la charte.', 'Fin.',
  ]);
  expect(blocsMarkdown('- a\n- b')).toEqual(['- a\n- b']);
  expect(blocsMarkdown('| a | b |\n|---|---|\n| 1 | 2 |')).toHaveLength(1);
});
