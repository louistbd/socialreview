import type { Role } from './api';

// L'avatar d'une personne : ses initiales sur une couleur. Les deux sortent du nom et de rien d'autre : pas de photo,
// rien à deviner sur la vraie personne. Texte blanc dessus : toutes les couleurs ont un contraste d'au moins 4,5.
export const COULEURS_AVATAR = ['#B23A16', '#B3265C', '#7D3FA8', '#3257C4', '#0B7285', '#1D7A46', '#8A5A00', '#5B6470'];
// Les tuiles des rôles, dans les mêmes couleurs.
export const COULEUR_ROLE: Record<Role, string> = {
  coloc: '#3257C4', proprio: '#1D7A46', vendeur: '#B23A16', acheteur: '#8A5A00', prestataire: '#7D3FA8', equipe: '#0B7285',
};

const net = (nom: string) => nom.trim().replace(/^@/, '').toLocaleLowerCase('fr').normalize('NFC');

export function couleurDe(nom: string): string {
  let h = 2166136261;
  for (const c of net(nom)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return COULEURS_AVATAR[((h ^ (h >>> 15)) >>> 0) % COULEURS_AVATAR.length];
}

// « Sacha Fictif » : SF. Un pseudo ou un @ : une seule lettre.
export function initialesDe(nom: string): string {
  const mots = nom.trim().split(/\s+/).map((m) => m.match(/\p{L}|\p{N}/u)?.[0]).filter((l): l is string => !!l);
  const [une, ...autres] = mots;
  return `${une ?? '?'}${autres.at(-1) ?? ''}`.toLocaleUpperCase('fr');
}
