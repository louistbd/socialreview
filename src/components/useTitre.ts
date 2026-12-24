import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

// Le titre de l'onglet du navigateur. Le layout racine s'en charge pour les écrans fixes ; une fiche donne le sien.
export function poserTitre(titre?: string) {
  if (typeof document !== 'undefined') document.title = titre ? `${titre} · Avisé` : 'Avisé : des avis sur les gens, comme sur les restos';
}
export const useTitre = (titre: string) => useFocusEffect(useCallback(() => { poserTitre(titre); }, [titre]));
