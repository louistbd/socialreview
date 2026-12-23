// Chaque texte reste lisible en mode sombre et en mode clair (WCAG AA) : 4,5 pour un texte, 3 pour une étoile ou un cadre.
// Un écran pose une couleur sur un nouveau fond ? Ajouter la paire ici.
import { type Couleur, PALETTES } from '@/components/couleurs';
import { motif, TENUES, visage } from '@/lib/visage';

const FONDS: Couleur[] = ['fond', 'carte', 'haute', 'barre', 'accentFond'];
const TEXTES: [Couleur, Couleur[]][] = [
  ['texte', [...FONDS, 'erreurFond']], ['doux', FONDS], ['faible', FONDS], ['accent', FONDS], ['ok', FONDS],
  ['erreur', [...FONDS, 'erreurFond']], ['surJaune', ['jaune']], ['surBouton', ['bouton', 'boutonSurvol', 'boutonPresse']],
];
const DESSINS: [Couleur, Couleur[]][] = [
  ['bordChamp', ['fond', 'carte']], ['etoileTrait', ['fond', 'carte', 'barre']], ['etoileVide', ['fond', 'carte', 'barre']],
];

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

test('un nom donne toujours le même visage, avec ou sans @, et aucun fond ne se confond avec le jaune', () => {
  expect(visage('@Camille')).toEqual(visage('camille '));
  expect(motif('Camille')).toEqual(motif('Camille'));
  expect(new Set(['Sacha', 'Inès', 'Léa', 'Hugo', 'Awa'].map((n) => JSON.stringify(visage(n)))).size).toBe(5);
  expect(TENUES.filter((t) => t.fond === PALETTES.clair.jaune)).toEqual([]);
});

test('une vraie personne garde son visage, quelle que soit sa note : l’humeur ne change que les yeux et la bouche', () => {
  const nb = (h?: 'penaud' | 'fier') => visage('Sacha', { humeur: h }).tenue;
  expect(nb('penaud')).toEqual(nb('fier'));
  expect(nb()).toEqual(nb('fier'));
});
