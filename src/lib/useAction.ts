import { useRef, useState } from 'react';
import { messageErreur } from './erreurs';

// Une action qui parle à la base : une seule à la fois (double touche), et son erreur en français.
// `faire` lève l'erreur Supabase en cas d'échec.
export function useAction() {
  const verrou = useRef(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const lancer = async (faire: () => Promise<unknown>): Promise<boolean> => {
    if (verrou.current) return false;
    verrou.current = true;
    setErreur(null); setEnCours(true);
    let ok = true;
    try { await faire(); } catch (e) { ok = false; setErreur(messageErreur(e as Error)); }
    verrou.current = false;
    setEnCours(false);
    return ok;
  };
  return { enCours, erreur, lancer, oublier: () => setErreur(null) };
}

// Pour les appels Supabase qui renvoient { error } au lieu de lever.
export async function sansErreur(appel: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await appel;
  if (error) throw error;
}
