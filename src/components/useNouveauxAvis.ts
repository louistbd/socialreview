import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { mesFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { derniereVisite } from '@/lib/visites';

// Le nombre d'avis arrivés sur ma fiche depuis ma dernière visite, pour la pastille de l'onglet Moi (même calcul que
// l'écran Moi). Relu à chaque changement d'écran : en quittant sa fiche, la pastille s'éteint.
export function useNouveauxAvis(actif = true): number {
  const { session } = useSession();
  const chemin = usePathname();
  const uid = actif ? session?.user.id : undefined;
  const [compte, setCompte] = useState<{ uid: string; nb: number } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let perime = false;
    (async () => {
      const { data: miennes, error } = await mesFiches(uid);
      if (error) return; // Base muette : on garde ce qui est affiché.
      let nb = 0;
      const fiche = miennes?.[0];
      if (fiche) {
        const visite = await derniereVisite(fiche);
        let q = supabase.from('avis').select('id', { count: 'exact', head: true }).eq('fiche_id', fiche).not('role', 'is', null)
          .eq('masque', false).lte('visible_le', new Date().toISOString());
        if (visite) q = q.gt('visible_le', visite);
        const r = await q;
        if (r.error) return;
        nb = r.count ?? 0;
      }
      if (!perime) setCompte({ uid, nb });
    })();
    return () => { perime = true; };
  }, [uid, chemin]);

  return uid && compte?.uid === uid ? compte.nb : 0;
}

export const nbCourt = (n: number) => (n > 9 ? '9+' : String(n));
