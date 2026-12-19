// Appels v3 à la base (pôle Fonctions). Contrat : docs/produit/v3-cahier-des-charges.md.
// Chaque fonction lève l'erreur Supabase en cas d'échec : messageErreur(e) la traduit (voir ERREURS_V3).
//
// Écarts au contrat (signalés au Pilotage) :
// - topDuMois(villeId?, mois?) : `mois` vaut 'AAAA-MM' (ou 'AAAA-MM-JJ') ; sans ville, c'est le top monde.
//   Une ville n'a de top qu'à partir de 3 fiches éligibles : sinon la liste est vide.
// - palmaresDe renvoie `ville: null` pour le top monde.
// - En plus du contrat : SELECT_AVIS_V3, type AvisV3, ERREURS_V3, et pour l'admin
//   aSurveiller(), exclureDuTop(), figerPalmares(). File de l'admin : signalements en attente triés
//   par `priorite` décroissante puis `created_at` (2 : motif « info privée » ou « danger », 1 : autre
//   contestation, 0 : signalement). Une contestation est un signalement avec conteste = true et motif_contestation.
// - contester(avisId, motif, raison?) remplace contester(avisId, raison) : motif dans MOTIFS_CONTESTATION,
//   raison obligatoire seulement pour « autre ».
// - Demandes du Pilotage après le contrat : `compte_recent` sur l'avis (compte de moins de 7 jours : afficher
//   « Nouveau compte » ; ces avis comptent dans la moyenne de la fiche mais pas dans le top du mois),
//   repartitionDe(ficheId), `nb_total` dans fiche_stats (égal à `nb`).
// - Arbitrages juridiques : `date` et `ex` remplacés par `perso` ; fiches.dans_le_top vaut false par défaut,
//   y compris à la récupération (la personne l'active avec reglerTop) ; expulser(userId) et expulses() (admin) ;
//   un e-mail expulsé ne peut plus servir à s'inscrire ; archives() (admin) : retraits de la modération, gardés 1 an.
import { supabase } from './supabase';
import { SELECT_AVIS, type Avis } from './types';

export type Relation = 'ami' | 'coloc' | 'collegue' | 'etudes' | 'perso' | 'famille' | 'voisin' | 'client' | 'autre';
export const RELATIONS: Record<Relation, string> = {
  ami: 'Ami·e', coloc: 'Coloc', collegue: 'Collègue', etudes: "Camarade d'études", perso: 'Relation perso',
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
  expulse: 'Ton compte a été exclu par la modération.',
  email_banni: 'Cette adresse e-mail ne peut plus être utilisée sur Avisé.',
  info_privee: 'Pas de numéro de téléphone ni d’adresse : retire-les de ton texte.',
};
export const MOTIFS_V3: [RegExp, string][] = [
  [/avis_qualites_check/i, 'Choisis au plus 3 qualités dans la liste.'],
  [/avis_relation_check/i, 'Choisis comment tu connais cette personne dans la liste.'],
  [/motif_contestation_check/i, 'Choisis un motif dans la liste.'],
];

// Un avis lu avec SELECT_AVIS_V3. Un avis à 2 ★ ou moins n'est visible des autres qu'à partir de
// visible_le (created_at + 24 h) ; son auteur le voit et peut le modifier avant.
// compte_recent : l'auteur a un compte de moins de 7 jours (« Nouveau compte ») ; l'avis ne compte pas pour le top.
export type AvisV3 = Avis & {
  relation: Relation; qualites: Qualite[]; visible_le: string; nb_utiles: number; mon_utile: boolean;
  compte_recent: boolean;
};
export const SELECT_AVIS_V3 = `${SELECT_AVIS}, relation, qualites, visible_le, nb_utiles, mon_utile, compte_recent`;
// Lu dans la vue fiche_stats : tous les avis visibles (nb = nb_total).
export type StatsV3 = { fiche_id: string; moyenne: number; nb: number; nb_total: number };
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

export type MotifContestation = 'faux' | 'pas_moi' | 'prive' | 'insultant' | 'autre';
export const MOTIFS_CONTESTATION: Record<MotifContestation, string> = {
  faux: 'Ce qui est dit est faux', pas_moi: 'Je ne connais pas cette personne',
  prive: 'Il révèle une info privée', insultant: 'Il est insultant', autre: 'Autre raison',
};
// Réservé à la propriétaire de la fiche. La raison n'est obligatoire que pour « autre ».
export const contester = async (avisId: string, motif: MotifContestation, raison?: string): Promise<void> =>
  ok(await supabase.rpc('contester', { p_avis_id: avisId, p_motif: motif, p_raison: raison ?? null }));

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

// Le top est désactivé par défaut : la personne l'active elle-même (Loi 25, art. 9.1).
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

// Les 10 demi-étoiles (0,5 à 5) avec leur nombre d'avis visibles, 0 compris : pour l'histogramme.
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

// Bannit un compte : il ne note, ne vote, ne signale, ne conteste ni ne répond plus ; ses avis sont masqués.
export const expulser = async (userId: string): Promise<void> =>
  ok(await supabase.rpc('expulser', { p_user_id: userId }));

// L'expulsion reste après la suppression du compte : le pseudo est gardé dans la ligne.
export type Expulse = { user_id: string; created_at: string; profil: { pseudo: string } | null };
export const expulses = async (): Promise<Expulse[]> => {
  const rows = ok(await supabase.from('expulsions').select('user_id, created_at, pseudo')
    .order('created_at', { ascending: false })) as { user_id: string; created_at: string; pseudo: string | null }[];
  return rows.map((r) => ({ user_id: r.user_id, created_at: r.created_at, profil: r.pseudo ? { pseudo: r.pseudo } : null }));
};

// Retraits de la modération (avis avec sa réponse, ou fiche avec ses avis), effacés après 1 an.
export type Archive = {
  id: string; type: 'avis' | 'fiche'; objet_id: string; contenu: Record<string, unknown>;
  signalement: Record<string, unknown> | null; retire_le: string;
};
export const archives = async (): Promise<Archive[]> =>
  ok(await supabase.from('archives').select('id, type, objet_id, contenu, signalement, retire_le')
    .order('retire_le', { ascending: false })) as Archive[];
