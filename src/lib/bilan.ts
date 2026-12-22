import type { AvisV3, Qualite, Role } from './api';
import { supabase } from './supabase';

// « Ton année » : la carte de fin d'année de la personne qui a récupéré sa fiche (docs/produit/idees.md, n° 12). Elle seule y
// est menée, et elle choisit de la partager. Avec moins de 3 avis dans un rôle, pas de note (guide de marque).
export const MIN_BILAN = 3;

// En décembre, l'année en cours ; en janvier, celle qui vient de finir ; sinon rien.
export const anneeDuBilan = (d: Date): number | null => (d.getMonth() === 11 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : null);

// Minuit à Montréal, le 1er janvier, est toujours à UTC-5.
const debut = (annee: number) => `${annee}-01-01T05:00:00Z`;
const CHAMPS = 'note, role, qualites, created_at';
type AvisDuBilan = Pick<AvisV3, 'note' | 'role' | 'qualites'>;

const lire = (ficheId: string, annee: number, champs: string, compte?: boolean) => supabase.from('avis')
  .select(champs, compte ? { count: 'exact', head: true } : undefined)
  .eq('fiche_id', ficheId).eq('masque', false).not('role', 'is', null).lte('visible_le', new Date().toISOString())
  .gte('created_at', debut(annee)).lt('created_at', debut(annee + 1));

// Une panne ici ne doit pas gêner Moi : on ne propose simplement pas la carte.
export const nbAvisDeLAnnee = async (ficheId: string, annee: number) => (await lire(ficheId, annee, 'id', true)).count ?? 0;

export type Bilan = { nb: number; role: Role; moyenne: number; nbDansLeRole: number; qualites: Qualite[] };
// Le rôle le plus noté de l'année : jamais de moyenne tous rôles confondus.
export function resumer(avis: AvisDuBilan[]): Bilan | null {
  const parRole = new Map<Role, AvisDuBilan[]>();
  for (const a of avis) if (a.role) parRole.set(a.role, [...(parRole.get(a.role) ?? []), a]);
  const premier = [...parRole].sort((x, y) => y[1].length - x[1].length)[0];
  if (!premier) return null;
  const [role, l] = premier;
  const comptes = new Map<Qualite, number>();
  for (const q of l.flatMap((a) => a.qualites)) comptes.set(q, (comptes.get(q) ?? 0) + 1);
  return {
    nb: avis.length, role, nbDansLeRole: l.length, moyenne: Math.round((l.reduce((s, a) => s + Number(a.note), 0) / l.length) * 10) / 10,
    qualites: [...comptes].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 3).map(([q]) => q),
  };
}

export async function bilanDeLAnnee(ficheId: string, annee: number): Promise<Bilan | null> {
  const { data, error } = await lire(ficheId, annee, CHAMPS);
  if (error) throw error;
  return resumer((data ?? []) as unknown as AvisDuBilan[]);
}
