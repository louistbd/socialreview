import { Text, View } from 'react-native';
import { couleurDe, initialesDe } from '@/lib/avatar';
import { C, F } from './ui';

// Un rond de couleur et les initiales. `anneau` : l'anneau jaune du n° 1 du mois, et de personne d'autre.
// Toujours à côté du nom écrit : les lecteurs d'écran l'ignorent.
export function Avatar({ nom, taille = 44, anneau }: { nom: string; taille?: number; anneau?: boolean }) {
  const rond = (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleurDe(nom), alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ fontFamily: F.demi, fontSize: Math.max(12, Math.round(taille * 0.38)), lineHeight: Math.round(taille * 0.5), color: '#FFFFFF' }}>{initialesDe(nom)}</Text>
    </View>
  );
  if (!anneau) return rond;
  const bord = Math.max(2, Math.round(taille / 24));
  return <View style={{ padding: bord + 1, borderWidth: bord, borderColor: C.jaune, borderRadius: taille }}>{rond}</View>;
}
