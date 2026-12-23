import { useEffect, useState } from 'react';
import { Animated, Platform, View } from 'react-native';
import { useMoinsDeMouvement } from './ui';
import { Vignette } from './Visage';

export type Carte = { nom: string; note: number; sous: string };

// Trois vignettes tenues comme des cartes à jouer. À l'ouverture, elles s'écartent ; c'est le seul mouvement de l'accueil.
// `hauteur` : la place libre à l'écran, pour rapetisser sur un petit téléphone.
export function Eventail({ cartes, largeur, hauteur }: { cartes: [Carte, Carte, Carte]; largeur: number; hauteur: number }) {
  const moins = useMoinsDeMouvement();
  const [ouvre] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (moins) return ouvre.setValue(1);
    const a = Animated.spring(ouvre, { toValue: 1, delay: 250, speed: 9, bounciness: 9, useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [moins, ouvre]);
  const centre = Math.max(84, Math.min(142, largeur * 0.39, (hauteur - 16) / 1.4)), cote = centre * 0.88, ecart = Math.min(largeur / 2 - cote / 2, centre * 0.9);
  const place = (sens: number) => ({
    position: 'absolute' as const, left: largeur / 2 - cote / 2, bottom: 6,
    transform: [
      { translateX: ouvre.interpolate({ inputRange: [0, 1], outputRange: [0, sens * ecart] }) },
      { translateY: ouvre.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) },
      { rotate: ouvre.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${sens * 7}deg`] }) },
    ],
  });
  const [gauche, milieu, droite] = cartes;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Trois exemples inventés : ${cartes.map((c) => `${c.nom}, ${c.sous.toLowerCase()}, ${String(c.note).replace('.', ',')} sur 5`).join(' ; ')}`}
      style={{ width: largeur, height: centre * 1.4 + 16, justifyContent: 'flex-end', alignItems: 'center' }}>
      <Animated.View style={place(-1)}><Vignette {...gauche} largeur={cote} /></Animated.View>
      {/* Rangées de gauche à droite : chacune cache un bout de la précédente, jamais une note ni un nom. */}
      <View style={{ marginBottom: 8 }}><Vignette {...milieu} largeur={centre} /></View>
      <Animated.View style={place(1)}><Vignette {...droite} largeur={cote} /></Animated.View>
    </View>
  );
}
