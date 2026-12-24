import { lireFiches, mesFiches } from './identite';
import { supabase } from './supabase';
import type { Fiche } from './types';

// Ma fiche, avec mon choix pour le top : lue par Moi et par Réglages. `data` vide si je n'en ai pas.
export type MaFiche = Fiche & { dans_le_top?: boolean };
export async function lireMaFiche(uid: string): Promise<{ data: MaFiche | null; error: { message: string } | null }> {
  const { data, error } = await mesFiches(uid);
  if (error || !data?.length) return { data: null, error };
  const r = await lireFiches((select) => supabase.from('fiches').select(`${select}, dans_le_top`).eq('id', data[0]).maybeSingle());
  return { data: r.data as unknown as MaFiche | null, error: r.error };
}
