import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { stockage } from './stockage';

// Sans fichier .env, createClient arrête toute l'appli : on démarre quand même, et _layout explique quoi faire.
export const CONFIGUREE = !!process.env.EXPO_PUBLIC_SUPABASE_URL && !!process.env.EXPO_PUBLIC_SUPABASE_KEY;

// Un réseau qui ne répond plus ne bloque pas l'écran : après 20 s, l'envoi échoue et on peut réessayer.
const DELAI_MAX = 20000;
const essayer: typeof fetch = async (adresse, options) => {
  const arret = new AbortController();
  const minuteur = setTimeout(() => arret.abort(), DELAI_MAX);
  const signal = options?.signal;
  if (signal?.aborted) arret.abort(); else signal?.addEventListener('abort', () => arret.abort());
  try { return await fetch(adresse, { ...options, signal: arret.signal }); } finally { clearTimeout(minuteur); }
};

// Deux personnes au même instant : la base a tout annulé pour l'une des deux (même fiche créée, ou effacements qui se croisent).
// Rien n'a été écrit, on renvoie donc sans risque, après une courte attente au hasard pour ne plus se croiser.
const CROISES = /40P01|fiches_insta_key/;
const demander: typeof fetch = async (adresse, options) => {
  for (let renvois = 0; ; renvois++) {
    const r = await essayer(adresse, options);
    if (r.status < 400 || renvois === 3 || !CROISES.test(await r.clone().text())) return r;
    await new Promise((suite) => setTimeout(suite, 100 + Math.random() * 400));
  }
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
