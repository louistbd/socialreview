import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

// Web : la touche Échap ferme l'écran, sauf si une feuille est ouverte par-dessus (elle se ferme alors toute seule).
// En capture : un champ de texte ne laisse pas remonter ses touches.
export function useEchap(fermer: () => void, actif = true) {
  useFocusEffect(useCallback(() => {
    if (!actif || Platform.OS !== 'web') return;
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]:not([data-ecran])')) fermer(); };
    document.addEventListener('keyup', touche, true);
    return () => document.removeEventListener('keyup', touche, true);
  }, [actif, fermer]));
}
