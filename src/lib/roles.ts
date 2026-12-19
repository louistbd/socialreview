import type { Role } from './api-faux';

// Textes d'interface des rôles (v4). Les codes et libellés viennent d'api.ts.
export const ORDRE_ROLES: Role[] = ['coloc', 'proprio', 'vendeur', 'acheteur', 'prestataire', 'equipe'];

// La ligne d'aide sous chaque puce de « À quel titre ? ».
export const AIDE_ROLE: Record<Role, string> = {
  coloc: 'Tu as vécu avec cette personne',
  proprio: 'Tu lui as loué un logement',
  vendeur: 'Tu lui as acheté quelque chose',
  acheteur: 'Tu lui as vendu quelque chose',
  prestataire: 'Tu as payé ses services (déménagement, cours…)',
  equipe: "Même équipe de projet, d'études ou de sport",
};

// « Top colocs · Montréal » : un pluriel épicène, sans adjectif à accorder.
export const PLURIEL_ROLE: Record<Role, string> = {
  coloc: 'colocs', proprio: 'proprios', vendeur: 'vendeur·ses', acheteur: 'acheteur·ses',
  prestataire: 'prestataires', equipe: 'coéquipier·ères',
};
export const estRole = (r: unknown): r is Role => typeof r === 'string' && (ORDRE_ROLES as string[]).includes(r);
