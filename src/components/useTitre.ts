import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

// Le titre de l'onglet du navigateur. Le layout racine s'en charge pour les écrans fixes ; une fiche donne le sien.
export function poserTitre(titre?: string) {
  if (typeof document !== 'undefined') document.title = titre ? `${titre} · Avisé` : 'Avisé : lis les avis avant de dire oui';
}
export const useTitre = (titre: string) => useFocusEffect(useCallback(() => { poserTitre(titre); }, [titre]));
