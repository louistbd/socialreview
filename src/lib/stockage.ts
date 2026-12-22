import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Un navigateur peut interdire tout stockage (cookies bloqués) ou le dire plein. Sans secours, chaque appel à la base
// échoue, car Supabase lit d'abord la session ici. On garde alors tout en mémoire, jusqu'au rechargement de la page.
const memoire = new Map<string, string>();
export const stockage = {
  getItem: async (cle: string): Promise<string | null> => memoire.get(cle) ?? AsyncStorage.getItem(cle).catch(() => null),
  setItem: async (cle: string, valeur: string): Promise<void> => {
    memoire.delete(cle);
    await AsyncStorage.setItem(cle, valeur).catch(() => { memoire.set(cle, valeur); });
  },
  removeItem: async (cle: string): Promise<void> => {
    memoire.delete(cle);
    await AsyncStorage.removeItem(cle).catch(() => {});
  },
};

function essayer() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  try { window.localStorage.setItem('avise.essai', '1'); window.localStorage.removeItem('avise.essai'); return true; } catch { return false; }
}
// À afficher là où on se connecte ; null quand tout va bien.
export const AVIS_STOCKAGE = essayer() ? null
  : "Ton navigateur empêche Avisé de garder ta connexion. Tout marche, mais il faudra te reconnecter si tu recharges ou fermes la page.";
