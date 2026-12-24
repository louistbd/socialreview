// Chaque texte reste lisible en mode sombre et en mode clair (WCAG AA) : 4,5 pour un texte, 3 pour un cadre.
// Un écran pose une couleur sur un nouveau fond ? Ajouter la paire ici. Les étoiles n'y sont pas : la note est toujours écrite à côté.
import { type Couleur, PALETTES } from '@/components/couleurs';
import { COULEUR_ROLE, COULEURS_AVATAR } from '@/lib/avatar';

const FONDS: Couleur[] = ['fond', 'feuille', 'haute'];
const TEXTES: [Couleur, Couleur[]][] = [
  ['texte', [...FONDS, 'erreurFond', 'bord']], ['doux', FONDS], ['faible', FONDS], ['ok', FONDS],
  ['erreur', [...FONDS, 'erreurFond']], ['surBouton', ['bouton', 'boutonSurvol']],
];
const DESSINS: [Couleur, Couleur[]][] = [['bordChamp', ['fond', 'feuille']]];

const clarte = (hex: string) => {
  if (!/^#[0-9A-F]{6}$/i.test(hex)) throw new Error(`couleur illisible : ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [haut, bas] = [clarte(a), clarte(b)].sort((x, y) => y - x);
  return (haut + 0.05) / (bas + 0.05);
};

test('le calcul du contraste est juste', () => {
  expect(contraste('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  expect(contraste('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
});

test.each(Object.entries(PALETTES))('mode %s : textes et dessins se lisent', (_mode, palette) => {
  const faibles = ([[TEXTES, 4.5], [DESSINS, 3]] as const).flatMap(([paires, minimum]) => paires.flatMap(([dessus, fonds]) => fonds
    .map((fond) => ({ paire: `${dessus} sur ${fond}`, contraste: contraste(palette[dessus], palette[fond]) }))
    .filter((p) => p.contraste < minimum)));
  expect(faibles).toEqual([]);
});

test('du blanc se lit sur chaque avatar, chaque tuile de rôle et sur la pastille', () => {
  const faibles = [...COULEURS_AVATAR, ...Object.values(COULEUR_ROLE), PALETTES.clair.pastille, PALETTES.sombre.pastille].filter((c) => contraste('#FFFFFF', c) < 4.5);
  expect(faibles).toEqual([]);
});
