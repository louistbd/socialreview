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
//   un courriel expulsé ne peut plus servir à s'inscrire ; archives() (admin) : retraits de la modération, gardés 1 an.
//
// v4 (docs/produit/v4-roles.md) : on note quelqu'un dans un rôle. Écarts au contrat v4 :
// - Formes v3 gardées pour que l'interface actuelle compile : topDuMois(villeId?, mois?) (dépréciée, top des colocs),
//   qualitesDe(ficheId) et repartitionDe(ficheId) sans rôle (tous les avis qui ont un rôle). Le rôle y est facultatif.
// - Qualite et QUALITES couvrent les codes v3 et v4 (libellés pour l'affichage) ; pour choisir, QUALITES_PAR_ROLE.
// - noterV3, RELATIONS et les messages de relation sont retirés (relecture v4) : on note avec noterV4.
// - 2 rôles au plus par auteur et par fiche (erreur trop_de_roles) ; l'auteur lit et supprime ses anciens avis sans rôle.
// - L'avis porte `role` dans SELECT_AVIS_V3 (pas de SELECT_AVIS_V4) ; LigneTop, MeilleurAvis, Badge, AvisALaUne aussi.
import { supabase } from './supabase';
import { SELECT_AVIS, type Avis } from './types';

// Colonne héritée de la v3, à ne pas afficher : 'coloc', 'client' ou 'autre' pour un avis v4 ; les autres valeurs
// ne restent que sur les anciens avis sans rôle.
export type Relation = 'ami' | 'coloc' | 'collegue' | 'etudes' | 'perso' | 'famille' | 'voisin' | 'client' | 'autre';

// v4 : les rôles et leurs qualités (mêmes codes que private.qualites_du_role en base).
export type Role = 'coloc' | 'proprio' | 'vendeur' | 'acheteur' | 'prestataire' | 'equipe';
export const ROLES: Record<Role, string> = {
  coloc: 'Coloc', proprio: 'Proprio', vendeur: 'Vendeur(se)', acheteur: 'Acheteur(se)', prestataire: 'Prestataire',
  equipe: 'Coéquipier(ère)',
};
export const QUALITES_PAR_ROLE: Record<Role, Record<string, string>> = {
  coloc: {
    propre: 'Propre', paie_a_temps: 'Paie à temps', respecte_le_calme: 'Respecte le calme', partage_bien: 'Partage bien',
    communique_bien: 'Communique bien', fiable: 'Fiable',
  },
  proprio: {
    repond_vite: 'Répond vite', repare_vite: 'Répare vite', respecte_le_bail: 'Respecte le bail', honnete: 'Honnête',
    respecte_l_intimite: "Respecte l'intimité", prix_juste: 'Prix juste',
  },
  vendeur: {
    conforme_annonce: "Conforme à l'annonce", honnete_etat: "Honnête sur l'état", ponctuel: 'Ponctuel(le)',
    prix_respecte: 'Prix respecté', sympathique: 'Sympathique',
  },
  acheteur: { ponctuel: 'Ponctuel(le)', paie_comme_convenu: 'Paie comme convenu', tient_parole: 'Tient parole', poli: 'Poli(e)' },
  prestataire: {
    travail_soigne: 'Travail soigné', ponctuel: 'Ponctuel(le)', respecte_le_devis: 'Respecte le devis',
    bon_conseil: 'Bon conseil', communique_bien: 'Communique bien',
  },
  equipe: {
    fait_sa_part: 'Fait sa part', fiable: 'Fiable', ponctuel: 'Ponctuel(le)', bonnes_idees: 'Bonnes idées',
    bonne_ambiance: 'Bonne ambiance',
  },
};

// Codes v3 (anciens avis) et v4, avec leur libellé pour l'affichage.
export type Qualite = 'drole' | 'fiable' | 'genereux' | 'ponctuel' | 'bon_conseil' | 'ecoute' | 'honnete'
  | 'respectueux' | 'motivant' | 'creatif' | 'calme' | 'bon_vivant'
  | 'propre' | 'paie_a_temps' | 'respecte_le_calme' | 'partage_bien' | 'communique_bien' | 'repond_vite'
  | 'repare_vite' | 'respecte_le_bail' | 'respecte_l_intimite' | 'prix_juste' | 'conforme_annonce' | 'honnete_etat'
  | 'prix_respecte' | 'sympathique' | 'paie_comme_convenu' | 'tient_parole' | 'poli' | 'travail_soigne'
  | 'respecte_le_devis' | 'fait_sa_part' | 'bonnes_idees' | 'bonne_ambiance';
export const QUALITES = {
  drole: 'Drôle', fiable: 'Fiable', genereux: 'Généreux(se)', ponctuel: 'Ponctuel(le)', bon_conseil: 'De bon conseil',
  ecoute: "À l'écoute", honnete: 'Honnête', respectueux: 'Respectueux(se)', motivant: 'Motivant(e)',
  creatif: 'Créatif(ve)', calme: 'Calme', bon_vivant: 'Bon vivant',
  ...Object.assign({}, ...Object.values(QUALITES_PAR_ROLE)),
} as Record<Qualite, string>;
export const MAX_QUALITES = 3;

// Codes d'erreur v3, à ajouter à erreurs.ts (fichier de la session Interface).
export const ERREURS_V3: Record<string, string> = {
  auto_utile: 'Tu ne peux pas trouver ton propre avis utile.',
  raison_requise: 'Explique en quelques mots pourquoi tu contestes cet avis.',
  charte_requise: "Coche « J'ai lu et j'accepte la charte ».",
  expulse: 'Ton compte a été exclu par la modération.',
  email_banni: 'Ce courriel ne peut plus servir à créer un compte sur Avisé.',
  info_privee: 'Pas de numéro de téléphone ni d’adresse : retire-les de ton texte.',
  role_requis: 'Dis à quel titre tu as croisé cette personne.',
  role_invalide: 'Choisis un titre dans la liste.',
  qualite_hors_role: 'Choisis des qualités qui vont avec ce titre.',
  trop_de_roles: 'Tu as déjà noté cette personne dans 2 rôles : modifie plutôt un de tes avis.',
};
export const MOTIFS_V3: [RegExp, string][] = [
  [/avis_qualites_check/i, 'Choisis au plus 3 qualités dans la liste.'],
  [/motif_contestation_check/i, 'Choisis un motif dans la liste.'],
  [/avis_role_check/i, 'Choisis un titre dans la liste.'],
];

// Un avis lu avec SELECT_AVIS_V3. Un avis à 2 ★ ou moins n'est visible des autres qu'à partir de
// visible_le (created_at + 24 h) ; son auteur le voit et peut le modifier avant.
// compte_recent : l'auteur a un compte de moins de 7 jours (« Nouveau compte ») ; l'avis ne compte pas pour le top.
// role : toujours lu par SELECT_AVIS_V3 ; null pour les anciens avis sans rôle, que seuls l'admin et leur auteur
// lisent (l'auteur peut le supprimer). Facultatif dans le
// type pour que les avis construits à la main par l'interface v3 compilent encore.
export type AvisV3 = Avis & {
  role?: Role | null; relation: Relation; qualites: Qualite[]; visible_le: string; nb_utiles: number; mon_utile: boolean;
  compte_recent: boolean;
};
export const SELECT_AVIS_V3 = `${SELECT_AVIS}, role, relation, qualites, visible_le, nb_utiles, mon_utile, compte_recent`;
// Lu dans la vue fiche_stats : tous les avis visibles (nb = nb_total).
export type StatsV3 = { fiche_id: string; moyenne: number; nb: number; nb_total: number };
export const enAttente = (a: Pick<AvisV3, 'visible_le'>) => new Date(a.visible_le).getTime() > Date.now();

const ok = <T>({ data, error }: { data: T; error: unknown }): T => {
  if (error) throw error;
  return data;
};

export type NoterV4 = {
  ficheId: string | null; nom: string | null; insta: string | null; villeId: number | null; adulte: boolean;
  note: number; texte: string | null; role: Role; qualites: string[];
};
// Un avis par auteur, par fiche et par rôle : renoter dans le même rôle modifie l'avis.
export const noterV4 = async (a: NoterV4): Promise<string> => ok(await supabase.rpc('noter_v4', {
  p_fiche_id: a.ficheId, p_nom: a.nom, p_insta: a.insta, p_ville_id: a.villeId, p_adulte: a.adulte,
  p_note: a.note, p_texte: a.texte, p_role: a.role, p_qualites: a.qualites,
}));

// Mon dernier avis, s'il porte sur une fiche de ce nom : celle qu'un envoi sans réponse a peut-être déjà créée.
export async function ficheDejaCreee(uid: string, role: Role, nom: string): Promise<string | null> {
  const [a] = ok(await supabase.from('avis').select('fiche_id, role, fiche:fiches(nom)').eq('author_id', uid)
    .order('created_at', { ascending: false }).limit(1)) as unknown as { fiche_id: string; role: Role; fiche: { nom: string | null } | null }[];
  return a?.role === role && a.fiche?.nom === nom ? a.fiche_id : null;
}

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

// Signaler la réponse sous un avis. La base n'a pas de cible « réponse » : le signalement vise la fiche, avec cette marque
// au début du détail. Pas l'avis : 3 signalements masqueraient l'avis à cause de sa réponse.
export const MARQUE_REPONSE = '[Réponse]';
export const signalerReponse = async (a: { ficheId: string; uid: string; auteur: string; reponse: string; raison: string }): Promise<void> => {
  const cite = a.reponse.length > 180 ? `${a.reponse.slice(0, 180)}…` : a.reponse;
  ok(await supabase.from('signalements').insert({
    fiche_id: a.ficheId, motif: 'autre', reporter_id: a.uid,
    detail: `${MARQUE_REPONSE} sous l'avis de ${a.auteur} : « ${cite} » Raison : ${a.raison}`.slice(0, 500),
  }));
};

export type MeilleurAvis = {
  id: string; note: number; texte: string; role: Role; relation: Relation; pseudo: string; created_at: string;
};
export type LigneTop = {
  rang: number; fiche_id: string; nom: string | null; insta: string | null; ville: string | null; role: Role;
  moyenne: number; nb: number; score: number; qualites: Qualite[]; meilleur_avis: MeilleurAvis | null;
};
const jourDuMois = (mois?: string) => (mois ? `${mois.slice(0, 7)}-01` : undefined);

// Top du mois d'un rôle. Sans ville : top monde ; une ville n'a de top qu'à partir de 3 fiches éligibles.
export function topDuMois(role: Role, villeId?: number, mois?: string): Promise<LigneTop[]>;
/** @deprecated Forme v3 : renvoie le top des colocs. Passe le rôle en premier. */
export function topDuMois(villeId?: number, mois?: string): Promise<LigneTop[]>;
export async function topDuMois(a?: Role | number, b?: number | string, c?: string): Promise<LigneTop[]> {
  const [role, villeId, mois] = typeof a === 'string'
    ? [a, b as number | undefined, c]
    : ['coloc', a, b as string | undefined];
  return ok(await supabase.rpc('top_du_mois', { p_role: role, p_ville_id: villeId ?? null, p_mois: jourDuMois(mois) ?? null }));
}

// Le top est désactivé par défaut : la personne l'active elle-même (Loi 25, art. 9.1).
export const reglerTop = async (ficheId: string, oui: boolean): Promise<void> =>
  ok(await supabase.rpc('regler_top', { p_fiche_id: ficheId, p_oui: oui }));

// role : null pour un palmarès figé avant la v4.
export type Badge = { mois: string; ville: string | null; role: Role | null; rang: number };
export const palmaresDe = async (ficheId: string): Promise<Badge[]> => {
  const rows = ok(await supabase.from('palmares').select('mois, rang, role, ville:villes(nom)')
    .eq('fiche_id', ficheId).order('mois', { ascending: false })) as unknown as
    { mois: string; rang: number; role: Role | null; ville: { nom: string } | null }[];
  return rows.map((r) => ({ mois: r.mois, ville: r.ville?.nom ?? null, role: r.role, rang: r.rang }));
};

export type AvisALaUne = {
  id: string; note: number; texte: string; role: Role; relation: Relation; qualites: Qualite[]; created_at: string;
  pseudo: string; fiche_id: string; nom: string | null; insta: string | null; ville: string | null;
};
export const aLaUne = async (villeId?: number): Promise<AvisALaUne[]> =>
  ok(await supabase.rpc('a_la_une', { p_ville_id: villeId ?? null }));

// Note de la fiche rôle par rôle, les rôles les plus notés d'abord.
export const statsParRole = async (ficheId: string): Promise<{ role: Role; moyenne: number; nb: number }[]> =>
  ok(await supabase.rpc('stats_par_role', { p_fiche_id: ficheId }));

// Qualités les plus citées dans un rôle (sans rôle : dans tous les rôles).
export const qualitesDe = async (ficheId: string, role?: Role): Promise<{ qualite: Qualite; nb: number }[]> =>
  ok(await supabase.rpc('qualites_de', { p_fiche_id: ficheId, p_role: role ?? null }));

// Les 10 demi-étoiles (0,5 à 5) avec leur nombre d'avis visibles dans un rôle, 0 compris : pour l'histogramme.
export const repartitionDe = async (ficheId: string, role?: Role): Promise<{ note: number; nb: number }[]> =>
  ok(await supabase.rpc('repartition_de', { p_fiche_id: ficheId, p_role: role ?? null }));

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
  id: string; type: 'avis' | 'fiche' | 'reponse'; objet_id: string; contenu: Record<string, unknown>;
  signalement: Record<string, unknown> | null; retire_le: string;
};
export const archives = async (): Promise<Archive[]> =>
  ok(await supabase.from('archives').select('id, type, objet_id, contenu, signalement, retire_le')
    .order('retire_le', { ascending: false })) as Archive[];

// v6 : droits des personnes ------------------------------------------------------------------------
// La migration v6_droits_personnes n'est peut-être pas encore appliquée : la fonction ou la table est alors inconnue.
export const pasEncoreEnBase = (e: unknown) => ['PGRST202', 'PGRST205', '42883', '42P01'].includes((e as { code?: string } | null)?.code ?? '');

export const mesDonnees = async (): Promise<unknown> => ok(await supabase.rpc('mes_donnees'));

export type MotifRetrait = 'pas_moi_accord' | 'faux' | 'info_privee' | 'danger' | 'autre';
export const MOTIFS_RETRAIT: Record<MotifRetrait, string> = {
  pas_moi_accord: 'Je ne veux pas de fiche', faux: 'Ce qui est dit est faux', info_privee: 'Elle révèle une info privée',
  danger: 'Elle me met en danger', autre: 'Autre raison',
};
export type DemanderRetrait = { nom: string; insta: string | null; lien: string; courriel: string; motif: MotifRetrait; message: string };
// Sans compte. La base ne dit jamais si la fiche existe : ne rien laisser croire à l'écran non plus.
export const demanderRetrait = async (d: DemanderRetrait): Promise<void> => ok(await supabase.rpc('demander_retrait', {
  p_nom: d.nom.trim() || null, p_insta: d.insta, p_lien: d.lien.trim() || null, p_courriel: d.courriel.trim(), p_motif: d.motif,
  p_message: d.message.trim() || null,
}));

// Admin.
export type DemandeRetrait = {
  id: string; nom: string | null; insta: string | null; lien: string | null; courriel: string; motif: MotifRetrait;
  message: string | null; created_at: string;
};
// Les dangers à part et d'abord : le formulaire est public, un flot de demandes ne doit pas les repousser hors de la liste.
// Vide tant que la table n'existe pas. `total` compte aussi celles qui ne tiennent pas à l'écran.
const RETRAITS_MAX = 100;
export const demandesRetrait = async () => {
  const lire = () => supabase.from('demandes_retrait').select('id, nom, insta, lien, courriel, motif, message, created_at', { count: 'exact' })
    .eq('statut', 'en_attente').order('created_at').limit(RETRAITS_MAX);
  const [dangers, autres] = await Promise.all([lire().eq('motif', 'danger'), lire().neq('motif', 'danger')]);
  const error = dangers.error ?? autres.error;
  if (error) return { data: [], total: 0, error: pasEncoreEnBase(error) ? null : error };
  return { data: [...(dangers.data ?? []), ...(autres.data ?? [])] as DemandeRetrait[], total: (dangers.count ?? 0) + (autres.count ?? 0), error: null };
};

// Les retours des testeurs sur Avisé (migration v7 de Sécurité) ----------------------------------------
let retours = false; // une fois ouverts, ils le restent
// Lire la table dit si elle existe, sans rien envoyer : on ne propose pas d'écrire un texte qui ne partirait pas.
export const retoursOuverts = async (): Promise<boolean> => {
  if (retours) return true;
  const { error } = await supabase.from('retours').select('id').limit(1);
  // Refusé (42501) : la table est là, réservée à l'admin.
  return (retours = !error || error.code === '42501');
};
export const envoyerRetour = async (texte: string, ecran: string, appareil: string): Promise<void> =>
  ok(await supabase.rpc('envoyer_retour', { p_texte: texte, p_ecran: ecran, p_appareil: appareil }));
export type Retour = { id: string; texte: string; ecran: string | null; appareil: string | null; pseudo: string | null; created_at: string; lu_le: string | null };
// Admin. null tant que la table n'existe pas.
export const lireRetours = async (): Promise<{ data: Retour[] | null; error: { message: string } | null }> => {
  const { data, error } = await supabase.from('retours').select('id, texte, ecran, appareil, pseudo, created_at, lu_le').order('created_at', { ascending: false }).limit(200);
  return pasEncoreEnBase(error) ? { data: null, error: null } : { data, error };
};
export const marquerRetourLu = async (id: string): Promise<void> => ok(await supabase.rpc('marquer_retour_lu', { p_id: id }));
