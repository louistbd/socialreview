import { Platform } from 'react-native';
import type { VilleCourte } from '@/components/ChoixVille';
import type { Qualite, Role } from './api';
import type { Fiche } from './types';

// L'avis en cours d'écriture : un retour arrière, une session expirée ou un rechargement de la page ne le perd pas.
// Un seul à la fois, dans cet onglet seulement (rien ne reste sur l'appareil une fois l'onglet fermé), et rendu
// uniquement au compte qui l'a écrit.
export type Brouillon = {
  uid: string; chemin: string; // l'adresse de Noter, avec sa fiche et son rôle
  fiche: Fiche | null; nouvelle: boolean; retrouvee: boolean; nom: string; insta: string; ville: VilleCourte | null; adulte: boolean; commerce: boolean;
  note: number; role: Role | null; qualites: Qualite[]; texte: string; chargeDe: Role | null; i: number;
  voulu?: Role | null; // le rôle touché avant le nom : il retire l'étape du rôle
};
const CLE = 'avise.brouillon';
let enMemoire: string | null = null;
const onglet = () => { try { return Platform.OS === 'web' && typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; } };

export function garderBrouillon(b: Brouillon | null) {
  enMemoire = b && JSON.stringify(b);
  try { if (enMemoire) onglet()?.setItem(CLE, enMemoire); else onglet()?.removeItem(CLE); } catch { /* stockage interdit ou plein : la mémoire suffit */ }
}
export function lireBrouillon(uid: string | undefined, chemin: string): Brouillon | null {
  try {
    const b = JSON.parse(enMemoire ?? onglet()?.getItem(CLE) ?? 'null') as Brouillon | null;
    return b && b.uid === uid && b.chemin === chemin ? b : null;
  } catch { return null; }
}
