// TEMPORAIRE (v4, pôle Interface) : le contrat v4 d'api.ts en attendant la version des Fonctions.
// La base en ligne est déjà en v4 (migration 20261219100000_v4_roles) : on appelle ses vraies fonctions, avec ses codes.
// À la fusion de leur branche : remplacer '@/lib/api-faux' par '@/lib/api', puis supprimer ce fichier.
import { supabase } from './supabase';
import * as v3 from './api';

export { contester, MAX_QUALITES, MOTIFS_CONTESTATION, reglerTop, utile, type MotifContestation } from './api';

export type Role = 'coloc' | 'proprio' | 'vendeur' | 'acheteur' | 'prestataire' | 'equipe';
export const ROLES: Record<Role, string> = {
  coloc: 'Coloc', proprio: 'Proprio', vendeur: 'Vendeur·se', acheteur: 'Acheteur·se',
  prestataire: 'Prestataire', equipe: 'Coéquipier·ère',
};

export type Qualite =
  | 'propre' | 'paie_a_temps' | 'respecte_le_calme' | 'partage_bien' | 'communique_bien' | 'fiable'
  | 'repond_vite' | 'repare_vite' | 'respecte_le_bail' | 'honnete' | 'respecte_l_intimite' | 'prix_juste'
  | 'conforme_annonce' | 'honnete_etat' | 'ponctuel' | 'prix_respecte' | 'sympathique'
  | 'paie_comme_convenu' | 'tient_parole' | 'poli'
  | 'travail_soigne' | 'respecte_le_devis' | 'bon_conseil'
  | 'fait_sa_part' | 'bonnes_idees' | 'bonne_ambiance';
export const QUALITES: Record<Qualite, string> = {
  propre: 'Propre', paie_a_temps: 'Paie à temps', respecte_le_calme: 'Respecte le calme', partage_bien: 'Partage bien',
  communique_bien: 'Communique bien', fiable: 'Fiable', repond_vite: 'Répond vite', repare_vite: 'Répare vite',
  respecte_le_bail: 'Respecte le bail', honnete: 'Honnête', respecte_l_intimite: "Respecte l'intimité", prix_juste: 'Prix juste',
  conforme_annonce: "Conforme à l'annonce", honnete_etat: "Honnête sur l'état", ponctuel: 'Ponctuel·le', prix_respecte: 'Prix respecté',
  sympathique: 'Sympathique', paie_comme_convenu: 'Paie comme convenu', tient_parole: 'Tient parole', poli: 'Poli·e',
  travail_soigne: 'Travail soigné', respecte_le_devis: 'Respecte le devis', bon_conseil: 'De bon conseil',
  fait_sa_part: 'Fait sa part', bonnes_idees: 'Bonnes idées', bonne_ambiance: 'Bonne ambiance',
};
export const QUALITES_PAR_ROLE: Record<Role, Qualite[]> = {
  coloc: ['propre', 'paie_a_temps', 'respecte_le_calme', 'partage_bien', 'communique_bien', 'fiable'],
  proprio: ['repond_vite', 'repare_vite', 'respecte_le_bail', 'honnete', 'respecte_l_intimite', 'prix_juste'],
  vendeur: ['conforme_annonce', 'honnete_etat', 'ponctuel', 'prix_respecte', 'sympathique'],
  acheteur: ['ponctuel', 'paie_comme_convenu', 'tient_parole', 'poli'],
  prestataire: ['travail_soigne', 'ponctuel', 'respecte_le_devis', 'bon_conseil', 'communique_bien'],
  equipe: ['fait_sa_part', 'fiable', 'ponctuel', 'bonnes_idees', 'bonne_ambiance'],
};

// Un avis sans rôle (ancienne relation hors rôle) n'est lu que par l'admin : ici, role est toujours rempli.
export type AvisV4 = Omit<v3.AvisV3, 'relation' | 'qualites'> & { role: Role; qualites: Qualite[] };
export const SELECT_AVIS_V4 = `${v3.SELECT_AVIS_V3}, role`;

const ok = <T>({ data, error }: { data: T; error: unknown }): T => {
  if (error) throw error;
  return data;
};

export type NoterV4 = Omit<v3.NoterV3, 'relation' | 'qualites'> & { role: Role; qualites: Qualite[] };
export const noterV4 = async (a: NoterV4): Promise<string> => ok(await supabase.rpc('noter_v4', {
  p_fiche_id: a.ficheId, p_nom: a.nom, p_insta: a.insta, p_ville_id: a.villeId, p_adulte: a.adulte,
  p_note: a.note, p_texte: a.texte, p_role: a.role, p_qualites: a.qualites,
}));

export type StatRole = { role: Role; moyenne: number; nb: number };
export const statsParRole = async (ficheId: string): Promise<StatRole[]> =>
  (ok(await supabase.rpc('stats_par_role', { p_fiche_id: ficheId })) as StatRole[]).map((x) => ({ ...x, moyenne: Number(x.moyenne) }));
export const qualitesDe = async (ficheId: string, role?: Role): Promise<{ qualite: Qualite; nb: number }[]> =>
  ok(await supabase.rpc('qualites_de', { p_fiche_id: ficheId, p_role: role ?? null }));
export const repartitionDe = async (ficheId: string, role: Role): Promise<{ note: number; nb: number }[]> =>
  ok(await supabase.rpc('repartition_de', { p_fiche_id: ficheId, p_role: role }));

export type LigneTop = Omit<v3.LigneTop, 'qualites' | 'meilleur_avis'> & {
  role: Role; qualites: Qualite[]; meilleur_avis: (Omit<v3.MeilleurAvis, 'relation'> & { role: Role }) | null;
};
export const topDuMois = async (role: Role, villeId?: number, mois?: string): Promise<LigneTop[]> =>
  ok(await supabase.rpc('top_du_mois', { p_role: role, p_ville_id: villeId ?? null, p_mois: mois ? `${mois.slice(0, 7)}-01` : null }));

export type Badge = v3.Badge & { role: Role };
export const palmaresDe = async (ficheId: string): Promise<Badge[]> => {
  const rows = ok(await supabase.from('palmares').select('mois, rang, role, ville:villes(nom)')
    .eq('fiche_id', ficheId).order('mois', { ascending: false })) as unknown as
    { mois: string; rang: number; role: Role; ville: { nom: string } | null }[];
  return rows.map((r) => ({ mois: r.mois, ville: r.ville?.nom ?? null, role: r.role, rang: r.rang }));
};

export type AvisALaUne = Omit<v3.AvisALaUne, 'relation' | 'qualites'> & { role: Role; qualites: Qualite[] };
export const aLaUne = async (villeId?: number): Promise<AvisALaUne[]> =>
  ok(await supabase.rpc('a_la_une', { p_ville_id: villeId ?? null }));
