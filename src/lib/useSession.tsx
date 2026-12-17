import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';

export type Profil = { id: string; pseudo: string; is_admin: boolean };
type Etat = { session: Session | null; profil: Profil | null; loading: boolean };

const Ctx = createContext<Etat>({ session: null, profil: null, loading: true });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat>({ session: null, profil: null, loading: true });

  useEffect(() => {
    const charger = async (session: Session | null) => {
      if (!session) return setEtat({ session: null, profil: null, loading: false });
      const { data } = await supabase.from('profiles').select('id, pseudo, is_admin').eq('id', session.user.id).single();
      setEtat({ session, profil: data, loading: false });
    };
    supabase.auth.getSession().then(({ data }) => charger(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      // setTimeout : ne pas appeler Supabase directement dans ce callback (risque de blocage).
      setTimeout(() => charger(session), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <Ctx.Provider value={etat}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
