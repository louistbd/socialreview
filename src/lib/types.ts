export type Fiche = {
  id: string; nom: string; insta: string | null; region: string; owner_id: string | null;
};
export type Stats = { fiche_id: string; moyenne: number; nb: number };
export type Avis = {
  id: string; note: number; texte: string | null; created_at: string; author_id: string; fiche_id: string;
  auteur: { pseudo: string } | null;
  reponse?: { texte: string } | null;
  fiche?: Pick<Fiche, 'id' | 'nom' | 'insta'> | null;
};

export const SELECT_AVIS = 'id, note, texte, created_at, author_id, fiche_id, auteur:profiles(pseudo)';
