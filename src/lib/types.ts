export type Ville = { id: number; nom: string; region: string | null; pays: string };
export type Fiche = {
  id: string; nom: string | null; insta: string | null; region: string | null;
  recuperee?: boolean; // vrai ou faux au sens large : voir identite.ts
  ville: Ville | null;
};
export type Stats = { fiche_id: string; moyenne: number; nb: number; nb_total?: number };
export type Avis = {
  id: string; note: number; texte: string | null; created_at: string; author_id: string; fiche_id: string;
  masque: boolean;
  auteur: { pseudo: string } | null;
  reponse?: { texte: string } | null;
  fiche?: Pick<Fiche, 'id' | 'nom' | 'insta'> | null;
};

export const SELECT_FICHE = 'id, nom, insta, region, recuperee, ville:villes(id, nom, region, pays)'; // à lire avec lireFiches (identite.ts)
// Clé étrangère explicite : depuis la v3, la table utiles relie aussi avis et profiles.
export const SELECT_AVIS = 'id, note, texte, created_at, author_id, fiche_id, masque, auteur:profiles!avis_author_id_fkey(pseudo)';

// Une fiche a un nom, un @Insta ou les deux.
export const nomDe = (f: Pick<Fiche, 'nom' | 'insta'>) => f.nom ?? `@${f.insta}`;
