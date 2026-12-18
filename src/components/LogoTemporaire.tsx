import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C, F } from './ui';

// REMPLACEMENT TEMPORAIRE de `Logo.tsx` (pôle Identité) : à remplacer par lui à la fusion.
// L'étoile Avisé et le nom, rien de plus.
export function LogoTemporaire({ taille = 22 }: { taille?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Avisé" style={{ flexDirection: 'row', alignItems: 'center', gap: taille * 0.3 }}>
      <Svg width={taille * 1.05} height={taille * 1.05} viewBox="0 0 24 24">
        <Path d="M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.12L12 16.88l-5.5 2.89 1.05-6.12L3.1 9.3l6.15-.9z"
          fill={C.accent} stroke={C.accent} strokeWidth={1.6} strokeLinejoin="round" />
      </Svg>
      <Text style={{ fontFamily: F.demi, fontSize: taille, lineHeight: taille * 1.2, letterSpacing: -taille * 0.03, color: C.texte }}>Avisé</Text>
    </View>
  );
}
