// Les deux palettes d'Avisé (voir DESIGN.md). Les écrans ne lisent pas ce fichier : ils passent par C (ui.tsx).
// `accent` sert au texte et aux icônes : il fonce en mode clair pour rester lisible. `ambre` est l'aplat (bouton,
// puce choisie, logo) : le même jaune partout, toujours avec `surAmbre` par-dessus.
const sombre = {
  fond: '#0E0E10', carte: '#1C1C21', haute: '#2A2A31', bord: '#36363E', bordChamp: '#75726B', barre: '#151518',
  texte: '#F3F1EC', doux: '#B3B0A8', faible: '#9C9992',
  accent: '#F5B53F', surAccent: '#1B1405', accentFond: '#2E2512',
  ambre: '#F5B53F', surAmbre: '#1B1405', accentSurvol: '#F8C25E', accentPresse: '#DDA136',
  etoile: '#F5B53F', etoileTrait: '#F5B53F', etoileVide: '#7A776F',
  erreur: '#FF7B6E', erreurFond: '#2E1917', ok: '#7FCF9C', voile: 'rgba(0,0,0,0.6)',
};
const clair: typeof sombre = {
  fond: '#F5F5F3', carte: '#FFFFFF', haute: '#E8E7E3', bord: '#DAD8D2', bordChamp: '#86837B', barre: '#FFFFFF',
  texte: '#17161A', doux: '#504D47', faible: '#625F58',
  accent: '#7F5000', surAccent: '#FFFFFF', accentFond: '#FFEFC9',
  ambre: '#F5B53F', surAmbre: '#1B1405', accentSurvol: '#F8C25E', accentPresse: '#DDA136',
  etoile: '#F7B32B', etoileTrait: '#A86C00', etoileVide: '#86837B',
  erreur: '#B3261E', erreurFond: '#FCE8E6', ok: '#1B7341', voile: 'rgba(0,0,0,0.45)',
};
export const PALETTES = { sombre, clair };
export type Couleur = keyof typeof sombre;

// Pastilles des personnes : la couleur de l'appli vient des gens. Les mêmes dans les deux modes, avec du blanc dessus.
export const TEINTES = ['#6B4FC0', '#1C7485', '#AD4E25', '#2C7A4B', '#B03A6B', '#776417', '#2F62B5', '#A84343'];
export const SUR_TEINTE = '#FFFFFF';

const variables = (p: typeof sombre) => Object.entries(p).map(([k, v]) => `--a-${k}:${v}`).join(';');
// Web : chaque couleur est une variable CSS, donc tout l'écran suit le téléphone en direct, sans rien redessiner.
// data-mode="sombre" sur <html> force le mode sombre (carte story).
export const CSS_COULEURS =
  `:root{color-scheme:dark;${variables(sombre)}}` +
  `@media (prefers-color-scheme: light){:root:not([data-mode="sombre"]){color-scheme:light;${variables(clair)}}}`;
export const VARIABLES = Object.fromEntries(Object.keys(sombre).map((k) => [k, `var(--a-${k})`])) as Record<Couleur, string>;
