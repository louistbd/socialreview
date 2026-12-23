// Les deux palettes d'Avisé (voir DESIGN.md). Les écrans ne lisent pas ce fichier : ils passent par C (ui.tsx).
// Du jaune, du noir, du blanc. Tout le reste de la couleur vient des visages (src/lib/visage.ts).
// Le jaune est une surface (le haut des écrans), le même dans les deux modes, toujours avec `surJaune` par-dessus.
const sombre = {
  fond: '#000000', carte: '#000000', haute: '#202020', bord: '#383838', bordChamp: '#8C8C8C', barre: '#000000',
  texte: '#FFFFFF', doux: '#C6C6C6', faible: '#9E9E9E',
  accent: '#FFCF1A', accentFond: '#202020',
  jaune: '#FFCF1A', surJaune: '#111111',
  bouton: '#FFCF1A', surBouton: '#111111', boutonSurvol: '#FFDB52', boutonPresse: '#E6B800',
  etoile: '#FFCF1A', etoileTrait: '#FFCF1A', etoileVide: '#8C8C8C',
  erreur: '#FF8A7A', erreurFond: '#331512', ok: '#6FD19A', voile: 'rgba(0,0,0,0.7)',
};
const clair: typeof sombre = {
  fond: '#FFFFFF', carte: '#FFFFFF', haute: '#F0F0F0', bord: '#DEDEDE', bordChamp: '#767676', barre: '#FFFFFF',
  texte: '#111111', doux: '#454545', faible: '#666666',
  accent: '#111111', accentFond: '#F0F0F0',
  jaune: '#FFCF1A', surJaune: '#111111',
  bouton: '#111111', surBouton: '#FFFFFF', boutonSurvol: '#333333', boutonPresse: '#000000',
  etoile: '#FFCF1A', etoileTrait: '#111111', etoileVide: '#767676',
  erreur: '#C22A1C', erreurFond: '#FCE9E6', ok: '#17794A', voile: 'rgba(0,0,0,0.5)',
};
export const PALETTES = { sombre, clair };
export type Couleur = keyof typeof sombre;

const variables = (p: typeof sombre) => Object.entries(p).map(([k, v]) => `--a-${k}:${v}`).join(';');
// Web : chaque couleur est une variable CSS, donc tout l'écran suit le téléphone en direct, sans rien redessiner.
// data-mode="sombre" sur <html> force le mode sombre (carte story).
export const CSS_COULEURS =
  `:root{color-scheme:dark;${variables(sombre)}}` +
  `@media (prefers-color-scheme: light){:root:not([data-mode="sombre"]){color-scheme:light;${variables(clair)}}}`;
export const VARIABLES = Object.fromEntries(Object.keys(sombre).map((k) => [k, `var(--a-${k})`])) as Record<Couleur, string>;
