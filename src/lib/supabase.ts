import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { stockage } from './stockage';

// Sans fichier .env, createClient arrête toute l'appli : on démarre quand même, et _layout explique quoi faire.
export const CONFIGUREE = !!process.env.EXPO_PUBLIC_SUPABASE_URL && !!process.env.EXPO_PUBLIC_SUPABASE_KEY;

// Un réseau qui ne répond plus ne bloque pas l'écran : après 20 s, l'envoi échoue et on peut réessayer.
const DELAI_MAX = 20000;
const demander: typeof fetch = async (adresse, options) => {
  const arret = new AbortController();
  const minuteur = setTimeout(() => arret.abort(), DELAI_MAX);
  const signal = options?.signal;
  if (signal?.aborted) arret.abort(); else signal?.addEventListener('abort', () => arret.abort());
  try { return await fetch(adresse, { ...options, signal: arret.signal }); } finally { clearTimeout(minuteur); }
};

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://a-remplir.invalid',
  process.env.EXPO_PUBLIC_SUPABASE_KEY || 'a-remplir',
  { auth: { storage: stockage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }, global: { fetch: demander } },
);

// Sur téléphone, on ne rafraîchit la session que quand l'appli est au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) =>
    s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh());
}
