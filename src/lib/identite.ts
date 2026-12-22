import { supabase } from './supabase';
import { SELECT_FICHE } from './types';

// Ce que l'appli sait des identités : une fiche récupérée ou non, mes fiches, et si je suis admin. Seul fichier qui connaît
// les deux états de la base, avant et après la migration v6_identites. Quand elle sera appliquée partout : garder « après ».
type Reponse = { error: { code?: string } | null };
// Après : colonne ou fonction qui n'existe pas encore. Avant : colonne qu'on n'a plus le droit de lire.
const PAS_ENCORE = ['42703', 'PGRST202'], PLUS_PERMIS = ['42501'];
let ancienne = false; // retenu tant que l'appli est ouverte

async function selonBase<R extends Reponse>(apres: () => PromiseLike<R>, avant: () => PromiseLike<R>): Promise<R> {
  const vue = ancienne; // plusieurs lectures partent en même temps : chacune part de ce qu'elle a vu
  const r = await (vue ? avant() : apres());
  if (!(vue ? PLUS_PERMIS : PAS_ENCORE).includes(r.error?.code ?? '')) return r;
  ancienne = !vue;
  return vue ? apres() : avant();
}

type Filtre = <Q>(requete: Q) => Q;
type Filtrable = { eq: (c: string, v: unknown) => unknown; not: (c: string, op: string, v: unknown) => unknown };

// Lire des fiches : `select` donne les colonnes de Fiche, `recuperees` garde les fiches récupérées.
export const lireFiches = <R extends Reponse>(q: (select: string, recuperees: Filtre) => PromiseLike<R>): Promise<R> => selonBase(
  () => q(SELECT_FICHE, (r) => (r as Filtrable).eq('recuperee', true) as typeof r),
  // La colonne d'avant, lue sous le nouveau nom : vide si la fiche n'est pas récupérée.
  () => q(SELECT_FICHE.replace('recuperee', 'recuperee:owner_id'), (r) => (r as Filtrable).not('owner_id', 'is', null) as typeof r),
);

// Les identifiants de mes fiches, la plus ancienne d'abord.
export const mesFiches = (uid: string) => selonBase<{ data: string[] | null; error: { code?: string; message: string } | null }>(
  () => supabase.rpc('mes_fiches'),
  async () => {
    const { data, error } = await supabase.from('fiches').select('id').eq('owner_id', uid).order('created_at');
    return { data: data?.map((f) => f.id as string) ?? null, error };
  },
);

export const adminMoi = (uid: string) => selonBase<{ data: boolean | null; error: { code?: string } | null }>(
  () => supabase.rpc('admin_moi'),
  async () => {
    const { data, error } = await supabase.from('profiles').select('is_admin').eq('id', uid).maybeSingle();
    return { data: data?.is_admin ?? null, error };
  },
);
