import { Platform } from 'react-native';

// Le dernier écran vu avant celui-ci, joint à « Donner mon avis sur Avisé ». Sans identifiant : /fiche, pas quelle fiche.
let actuel = '/', avant: string | null = null;
export function noterEcran(chemin: string) {
  const net = chemin.replace(/^(\/[^/]*).*/, '$1');
  if (net === actuel) return;
  avant = actuel; actuel = net;
}
export const ecranDOuJeViens = () => avant ?? actuel;

// Ordinateur ou téléphone, et le navigateur : rien qui reconnaisse la personne (ni version, ni modèle).
export function appareilDe(agent: string, tactile = false): string {
  // Un iPad se présente comme un Mac, mais il a un écran tactile.
  const mobile = /Mobi|Android|iPhone|iPad/.test(agent) || (tactile && /Macintosh/.test(agent));
  const navigateur = ([[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Instagram|FBA[NV]/, 'ouvert dans Instagram ou Facebook'],
    [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']] as [RegExp, string][]).find(([m]) => m.test(agent))?.[1] ?? 'autre navigateur';
  return `${mobile ? 'téléphone ou tablette' : 'ordinateur'}, ${navigateur}`;
}
export const monAppareil = () => (Platform.OS === 'web' ? appareilDe(navigator.userAgent, navigator.maxTouchPoints > 1)
  : `téléphone ou tablette, appli ${Platform.OS === 'ios' ? 'iPhone' : 'Android'}`);
