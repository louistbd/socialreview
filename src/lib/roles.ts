import type { Qualite, Role, statsParRole } from './api';
import { QUALITES_PAR_ROLE } from './api';

// Textes d'interface des rôles (v4). Les codes et libellés viennent d'api.ts.
// Une même fiche ne se note que dans 2 rôles au plus par auteur (relecture Qualité v4 : contre le harcèlement).
export const MAX_ROLES = 2;
export const ORDRE_ROLES: Role[] = ['coloc', 'proprio', 'vendeur', 'acheteur', 'prestataire', 'equipe'];

// Ce qu'on choisit dans « Tu notes qui ? » et dans Noter : une phrase qu'on dirait, sans masculin ni féminin à accorder.
export const PHRASE_ROLE: Record<Role, string> = {
  coloc: 'On a vécu ensemble',
  proprio: 'Je louais son logement',
  vendeur: 'Je lui ai acheté un truc',
  acheteur: 'Je lui ai vendu un truc',
  prestataire: "J'ai payé pour son travail",
  equipe: 'On était dans la même équipe',
};
export const EXEMPLE_ROLE: Record<Role, string> = {
  coloc: 'En coloc, même pour un été',
  proprio: 'Un appart, une chambre, un garage',
  vendeur: 'Un vélo, un canapé, un téléphone',
  acheteur: 'Venue au rendez-vous ou pas, prix discuté dix fois ou non',
  prestataire: 'Déménagement, ménage, cours, plomberie',
  equipe: 'Un projet, des études, un club de sport',
};

// « 4,6 en coloc », « Avis comme proprio ».
export const COMME_ROLE: Record<Role, string> = {
  coloc: 'en coloc', proprio: 'comme proprio', vendeur: 'pour ses ventes', acheteur: 'pour ses achats', prestataire: 'pour son travail', equipe: 'en équipe',
};
export const questionNote = (r: Role, prenom: string) => ({
  coloc: `${prenom} en coloc, c'était comment ?`, proprio: `${prenom} comme proprio, c'était comment ?`,
  vendeur: `Ton achat avec ${prenom}, ça s'est passé comment ?`, acheteur: `Ta vente avec ${prenom}, ça s'est passé comment ?`,
  prestataire: `Le travail fait par ${prenom}, c'était comment ?`, equipe: `${prenom} en équipe, c'était comment ?`,
})[r];

// « 2e place des colocs à Montréal ».
export const PLURIEL_ROLE: Record<Role, string> = {
  coloc: 'colocs', proprio: 'proprios', vendeur: 'ventes', acheteur: 'achats', prestataire: 'services', equipe: 'équipes',
};
export const estRole = (r: unknown): r is Role => typeof r === 'string' && (ORDRE_ROLES as string[]).includes(r);
export type StatRole = Awaited<ReturnType<typeof statsParRole>>[number];
// Les codes des qualités d'un rôle, dans l'ordre de la base.
export const qualitesDuRole = (r: Role) => Object.keys(QUALITES_PAR_ROLE[r]) as Qualite[];
