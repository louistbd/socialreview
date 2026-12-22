import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Sans fichier .env, createClient arrête toute l'appli : on démarre quand même, et _layout explique quoi faire.
export const CONFIGUREE = !!process.env.EXPO_PUBLIC_SUPABASE_URL && !!process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://a-remplir.invalid',
  process.env.EXPO_PUBLIC_SUPABASE_KEY || 'a-remplir',
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } },
);

// Sur téléphone, on ne rafraîchit la session que quand l'appli est au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) =>
    s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh());
}
