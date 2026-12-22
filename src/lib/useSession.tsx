import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { adminMoi } from './identite';
import { supabase } from './supabase';

export type Profil = { id: string; pseudo: string; admin: boolean };
type Etat = { session: Session | null; profil: Profil | null; loading: boolean };

const Ctx = createContext<Etat>({ session: null, profil: null, loading: true });
// Réseau muet : au-delà, on affiche l'appli avec ce qu'on sait. La session arrive ensuite si elle revient.
const ATTENTE_MAX = 8000;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat>({ session: null, profil: null, loading: true });

  useEffect(() => {
    let uid: string | null = null; // la personne connectée, connue avant son profil
    let profilLu = false;
    const recevoir = (session: Session | null) => {
      const id = session?.user.id ?? null;
      if (!session) {
        uid = null; profilLu = false;
        return setEtat({ session: null, profil: null, loading: false });
      }
      // Supabase redit « connecté » à chaque retour sur l'onglet et à chaque jeton renouvelé : rien n'a changé pour les
      // écrans, et un formulaire en cours ne doit pas se recharger.
      if (id === uid && profilLu) return;
      // La session est connue tout de suite : sinon, l'écran ouvert juste après la connexion se croit déconnecté.
      if (id !== uid) { uid = id; profilLu = false; setEtat({ session, profil: null, loading: true }); }
      // setTimeout : ne pas appeler Supabase directement dans onAuthStateChange (risque de blocage).
      setTimeout(async () => {
        const [{ data, error }, moi] = await Promise.all([
          supabase.from('profiles').select('id, pseudo').eq('id', session.user.id).maybeSingle(), adminMoi(session.user.id),
        ]);
        if (uid !== id) return; // déconnectée ou changée de compte entre-temps
        // Le compte a été supprimé sur un autre appareil : sa session vit encore un peu, mais plus rien ne marcherait.
        // Un envoi parti sans jeton (réseau faible) lit aussi un profil vide, mais admin_moi le refuse : là, on ne déconnecte pas.
        if (!data && !error && !moi.error) return void supabase.auth.signOut({ scope: 'local' });
        profilLu = !!data && !moi.error;
        setEtat({ session, profil: data && { ...data, admin: !!moi.data }, loading: false });
      }, 0);
    };
    supabase.auth.getSession().then(({ data }) => recevoir(data.session), () => recevoir(null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => recevoir(session));
    const minuteur = setTimeout(() => setEtat((e) => (e.loading ? { ...e, loading: false } : e)), ATTENTE_MAX);
    return () => { clearTimeout(minuteur); data.subscription.unsubscribe(); };
  }, []);

  return <Ctx.Provider value={etat}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
