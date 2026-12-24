// Les deux palettes d'Avisé (voir DESIGN.md). Les écrans ne lisent pas ce fichier : ils passent par C (ui.tsx).
// Du blanc, du noir, des gris. Le jaune est pour les étoiles et l'anneau du n° 1, le rouge pour la pastille des nouveaux avis.
// Les autres couleurs viennent des avatars (src/lib/avatar.ts).
const sombre = {
  fond: '#000000', feuille: '#171717', haute: '#262626', bord: '#2E2E2E', bordChamp: '#7D7D7D',
  texte: '#FFFFFF', doux: '#C4C4C4', faible: '#A3A3A3',
  bouton: '#FFFFFF', surBouton: '#000000', boutonSurvol: '#DBDBDB',
  jaune: '#FFC400', etoileVide: '#3D3D3D', pastille: '#E0243A',
  erreur: '#FF8A7A', erreurFond: '#331512', ok: '#6FD19A', voile: 'rgba(0,0,0,0.7)',
};
const clair: typeof sombre = {
  fond: '#FFFFFF', feuille: '#FFFFFF', haute: '#F0F0F0', bord: '#E2E2E2', bordChamp: '#8A8A8A',
  texte: '#000000', doux: '#4D4D4D', faible: '#686868',
  bouton: '#000000', surBouton: '#FFFFFF', boutonSurvol: '#333333',
  jaune: '#FFB400', etoileVide: '#DEDEDE', pastille: '#E0243A',
  erreur: '#C22A1C', erreurFond: '#FCE9E6', ok: '#17794A', voile: 'rgba(0,0,0,0.5)',
};
export const PALETTES = { sombre, clair };
export type Couleur = keyof typeof sombre;

const variables = (p: typeof sombre) => Object.entries(p).map(([k, v]) => `--a-${k}:${v}`).join(';');
// Web : chaque couleur est une variable CSS, donc tout l'écran suit le téléphone en direct, sans rien redessiner.
export const CSS_COULEURS =
  `:root{color-scheme:dark;${variables(sombre)}}` +
  `@media (prefers-color-scheme: light){:root{color-scheme:light;${variables(clair)}}}`;
export const VARIABLES = Object.fromEntries(Object.keys(sombre).map((k) => [k, `var(--a-${k})`])) as Record<Couleur, string>;
