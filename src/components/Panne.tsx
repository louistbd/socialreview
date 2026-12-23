import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text } from 'react-native';
import { A_QUI } from '@/lib/erreurs';
import { codePanne, morceauAbsent, peutRecharger } from '@/lib/panne';
import { Bouton, Ecran, T } from './ui';

// Un écran a planté. Sans ceci, la page reste vide. Le code dit où, sans rien de la personne : ni texte, ni fiche, ni compte.
export function Panne({ error, retry }: ErrorBoundaryProps) {
  const absent = morceauAbsent(error);
  const [attend, setAttend] = useState(Platform.OS === 'web' && absent);
  // Retenue tout de suite : en retirant l'écran, le routeur remet l'adresse de l'accueil.
  const [adresse] = useState(() => (Platform.OS === 'web' ? window.location.href : ''));
  // Une nouvelle version vient d'être mise en ligne pendant que la page était ouverte : la recharger suffit, une seule fois.
  // Dans l'effet, pas dans le rendu : React peut jeter un premier rendu, et l'unique essai serait perdu avec lui.
  useEffect(() => {
    if (!attend) return;
    const possible = peutRecharger();
    // Après le routeur, qui réécrit l'adresse. Si le rechargement ne part pas, l'écran s'affiche.
    if (possible) setTimeout(() => window.location.replace(adresse), 300);
    const minuteur = setTimeout(() => setAttend(false), possible ? 6000 : 0);
    return () => clearTimeout(minuteur);
  }, [attend, adresse]);
  if (attend) return null;
  return (
    <Ecran titre="Cet écran n'a pas pu s'ouvrir">
      <Text style={T.corps}>{absent ? 'Vérifie ta connexion, puis réessaie.' : "Ce n'est pas de ta faute. Réessaie : souvent, ça suffit."}</Text>
      <Bouton titre="Réessayer" onPress={() => (Platform.OS === 'web' ? window.location.replace(adresse) : retry())} />
      {Platform.OS === 'web' && <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={() => window.location.assign('/')} />}
      <Text style={T.doux}>Ça recommence ? Fais une capture de cet écran et envoie-la {A_QUI}, en disant ce que tu venais de toucher.</Text>
      <Text style={T.mention} selectable>Code : {codePanne(error)}</Text>
    </Ecran>
  );
}
