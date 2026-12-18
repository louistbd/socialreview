// COPIE TEMPORAIRE de src/lib/api.ts du pôle Fonctions (branche claude/fonctions-v3-e8e3cc, état du 2026-12-18 soir,
// avec repartitionDe et compte_recent), pour coder contre le vrai contrat avant la fusion. À la fusion :
// remplacer `@/lib/api-faux` par `@/lib/api` dans les imports, puis supprimer ce fichier. Ne pas modifier ici.
//
// Appels v3 à la base (pôle Fonctions). Contrat : docs/produit/v3-cahier-des-charges.md.
// Chaque fonction lève l'erreur Supabase en cas d'échec : messageErreur(e) la traduit (voir ERREURS_V3).
//
// Écarts au contrat (signalés au Pilotage) :
// - topDuMois(villeId?, mois?) : `mois` vaut 'AAAA-MM' (ou 'AAAA-MM-JJ') ; sans ville, c'est le top monde.
//   Une ville n'a de top qu'à partir de 3 fiches éligibles : sinon la liste est vide.
// - palmaresDe renvoie `ville: null` pour le top monde.
// - En plus du contrat : SELECT_AVIS_V3, type AvisV3, ERREURS_V3, et pour l'admin
//   aSurveiller(), exclureDuTop(), figerPalmares(). File de l'admin : signalements en attente triés
//   par `conteste` décroissant puis `created_at` (une contestation est un signalement avec conteste = true).
// - Demandes du Pilotage après le contrat : `compte_recent` sur l'avis (compte de moins de 7 jours : avis visible,
//   à griser, hors de la moyenne), repartitionDe(ficheId). La vue fiche_stats change : `nb` compte les avis
//   pris dans la moyenne, `nb_total` tous les avis visibles, et `moyenne` est nulle si aucun avis n'est compté.
import { supabase } from './supabase';
import { SELECT_AVIS, type Avis } from './types';

export type Relation = 'ami' | 'coloc' | 'collegue' | 'etudes' | 'date' | 'ex' | 'famille' | 'voisin' | 'client' | 'autre';
export const RELATIONS: Record<Relation, string> = {
  ami: 'Ami·e', coloc: 'Coloc', collegue: 'Collègue', etudes: "Camarade d'études", date: 'Date', ex: 'Ex',
  famille: 'Famille', voisin: 'Voisin·e', client: 'Client·e / prestataire', autre: 'Autre',
};

export type Qualite = 'drole' | 'fiable' | 'genereux' | 'ponctuel' | 'bon_conseil' | 'ecoute' | 'honnete'
  | 'respectueux' | 'motivant' | 'creatif' | 'calme' | 'bon_vivant';
export const QUALITES: Record<Qualite, string> = {
  drole: 'Drôle', fiable: 'Fiable', genereux: 'Généreux·se', ponctuel: 'Ponctuel·le', bon_conseil: 'De bon conseil',
  ecoute: "À l'écoute", honnete: 'Honnête', respectueux: 'Respectueux·se', motivant: 'Motivant·e',
  creatif: 'Créatif·ve', calme: 'Calme', bon_vivant: 'Bon vivant',
};
export const MAX_QUALITES = 3;

// Codes d'erreur v3, à ajouter à erreurs.ts (fichier de la session Interface).
export const ERREURS_V3: Record<string, string> = {
  relation_requise: 'Dis comment tu connais cette personne.',
  auto_utile: 'Tu ne peux pas trouver ton propre avis utile.',
  raison_requise: 'Explique en quelques mots pourquoi tu contestes cet avis.',
  charte_requise: "Coche « J'ai lu et j'accepte la charte ».",
};
export const MOTIFS_V3: [RegExp, string][] = [
  [/avis_qualites_check/i, 'Choisis au plus 3 qualités dans la liste.'],
  [/avis_relation_check/i, 'Choisis comment tu connais cette personne dans la liste.'],
];

// Un avis lu avec SELECT_AVIS_V3. Un avis à 2 ★ ou moins n'est visible des autres qu'à partir de
// visible_le (created_at + 24 h) ; son auteur le voit et peut le modifier avant.
// compte_recent : l'auteur a un compte de moins de 7 jours ; l'avis s'affiche grisé et ne compte pas.
export type AvisV3 = Avis & {
  relation: Relation; qualites: Qualite[]; visible_le: string; nb_utiles: number; mon_utile: boolean;
  compte_recent: boolean;
};
export const SELECT_AVIS_V3 = `${SELECT_AVIS}, relation, qualites, visible_le, nb_utiles, mon_utile, compte_recent`;
// Lu dans la vue fiche_stats.
export type StatsV3 = { fiche_id: string; moyenne: number | null; nb: number; nb_total: number };
export const enAttente = (a: Pick<AvisV3, 'visible_le'>) => new Date(a.visible_le).getTime() > Date.now();

const ok = <T>({ data, error }: { data: T; error: unknown }): T => {
  if (error) throw error;
  return data;
};

export type NoterV3 = {
  ficheId: string | null; nom: string | null; insta: string | null; villeId: number | null; adulte: boolean;
  note: number; texte: string | null; relation: Relation; qualites: Qualite[];
};
export const noterV3 = async (a: NoterV3): Promise<string> => ok(await supabase.rpc('noter_v3', {
  p_fiche_id: a.ficheId, p_nom: a.nom, p_insta: a.insta, p_ville_id: a.villeId, p_adulte: a.adulte,
  p_note: a.note, p_texte: a.texte, p_relation: a.relation, p_qualites: a.qualites,
}));

export const utile = async (avisId: string, oui: boolean): Promise<void> =>
  ok(await supabase.rpc('utile', { p_avis_id: avisId, p_oui: oui }));

export const contester = async (avisId: string, raison: string): Promise<void> =>
  ok(await supabase.rpc('contester', { p_avis_id: avisId, p_raison: raison }));

export type MeilleurAvis = {
  id: string; note: number; texte: string; relation: Relation; pseudo: string; created_at: string;
};
export type LigneTop = {
  rang: number; fiche_id: string; nom: string | null; insta: string | null; ville: string | null;
  moyenne: number; nb: number; score: number; qualites: Qualite[]; meilleur_avis: MeilleurAvis | null;
};
const jourDuMois = (mois?: string) => (mois ? `${mois.slice(0, 7)}-01` : undefined);

export const topDuMois = async (villeId?: number, mois?: string): Promise<LigneTop[]> =>
  ok(await supabase.rpc('top_du_mois', { p_ville_id: villeId ?? null, p_mois: jourDuMois(mois) ?? null }));

export const reglerTop = async (ficheId: string, oui: boolean): Promise<void> =>
  ok(await supabase.rpc('regler_top', { p_fiche_id: ficheId, p_oui: oui }));

export type Badge = { mois: string; ville: string | null; rang: number };
export const palmaresDe = async (ficheId: string): Promise<Badge[]> => {
  const rows = ok(await supabase.from('palmares').select('mois, rang, ville:villes(nom)')
    .eq('fiche_id', ficheId).order('mois', { ascending: false })) as unknown as
    { mois: string; rang: number; ville: { nom: string } | null }[];
  return rows.map((r) => ({ mois: r.mois, ville: r.ville?.nom ?? null, rang: r.rang }));
};

export type AvisALaUne = {
  id: string; note: number; texte: string; relation: Relation; qualites: Qualite[]; created_at: string;
  pseudo: string; fiche_id: string; nom: string | null; insta: string | null; ville: string | null;
};
export const aLaUne = async (villeId?: number): Promise<AvisALaUne[]> =>
  ok(await supabase.rpc('a_la_une', { p_ville_id: villeId ?? null }));

export const qualitesDe = async (ficheId: string): Promise<{ qualite: Qualite; nb: number }[]> =>
  ok(await supabase.rpc('qualites_de', { p_fiche_id: ficheId }));

// Les 10 demi-étoiles (0,5 à 5) avec leur nombre d'avis comptés, 0 compris : pour l'histogramme.
export const repartitionDe = async (ficheId: string): Promise<{ note: number; nb: number }[]> =>
  ok(await supabase.rpc('repartition_de', { p_fiche_id: ficheId }));

// Admin ------------------------------------------------------------------------------------------
export type ASurveiller = {
  fiche_id: string; nom: string | null; insta: string | null; ville: string | null;
  nb: number; nb_neufs: number; exclu: boolean;
};
export const aSurveiller = async (): Promise<ASurveiller[]> => ok(await supabase.rpc('a_surveiller'));

export const exclureDuTop = async (ficheId: string, exclure: boolean): Promise<void> =>
  ok(await supabase.rpc('exclure_du_top', { p_fiche_id: ficheId, p_exclure: exclure }));

// Fige le palmarès d'un mois ('AAAA-MM', par défaut le mois écoulé). La tâche planifiée le fait le 1er.
export const figerPalmares = async (mois?: string): Promise<void> =>
  ok(await supabase.rpc('figer_palmares', { p_mois: jourDuMois(mois) ?? null }));
