import type { Qualite, Role, statsParRole } from './api';
import { QUALITES_PAR_ROLE } from './api';

// Textes d'interface des rôles (v4). Les codes et libellés viennent d'api.ts.
// Une même fiche ne se note que dans 2 rôles au plus par auteur (relecture Qualité v4 : contre le harcèlement).
export const MAX_ROLES = 2;
export const ORDRE_ROLES: Role[] = ['coloc', 'proprio', 'vendeur', 'acheteur', 'prestataire', 'equipe'];

// La ligne d'aide sous chaque puce de « À quel titre ? ».
export const AIDE_ROLE: Record<Role, string> = {
  coloc: 'Tu as vécu avec cette personne',
  proprio: 'Tu as été locataire chez cette personne',
  vendeur: 'Tu lui as acheté quelque chose',
  acheteur: 'Tu lui as vendu quelque chose',
  prestataire: 'Tu as payé ses services (déménagement, cours…)',
  equipe: "Même équipe de projet, d'études ou de sport",
};

// « Top colocs · Montréal » : un pluriel épicène, sans adjectif à accorder.
export const PLURIEL_ROLE: Record<Role, string> = {
  coloc: 'colocs', proprio: 'proprios', vendeur: 'vendeurs et vendeuses', acheteur: 'acheteurs et acheteuses',
  prestataire: 'prestataires', equipe: 'coéquipiers et coéquipières',
};
export const estRole = (r: unknown): r is Role => typeof r === 'string' && (ORDRE_ROLES as string[]).includes(r);
export type StatRole = Awaited<ReturnType<typeof statsParRole>>[number];
// Les codes des qualités d'un rôle, dans l'ordre de la base.
export const qualitesDuRole = (r: Role) => Object.keys(QUALITES_PAR_ROLE[r]) as Qualite[];
