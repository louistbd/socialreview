import { Platform } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from './ui';

// Le minimum d'icônes, dessinées en trait de 1,75 px sur une grille de 24.
export type NomIcone = 'retour' | 'instagram' | 'lieu' | 'coche' | 'alerte' | 'bouclier';

// Décoratives : les lecteurs d'écran les ignorent (le texte à côté dit tout).
const cache = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

export function Icone({ nom, taille = 20, couleur = C.doux }: { nom: NomIcone; taille?: number; couleur?: string }) {
  const trait = { stroke: couleur, strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" {...cache}>
      {nom === 'retour' && <Path d="M15 18l-6-6 6-6" {...trait} strokeWidth={2.25} />}
      {nom === 'instagram' && (
        <>
          <Rect x={3.5} y={3.5} width={17} height={17} rx={5} {...trait} />
          <Circle cx={12} cy={12} r={3.8} {...trait} />
          <Circle cx={17.1} cy={6.9} r={1.1} fill={couleur} />
        </>
      )}
      {nom === 'lieu' && (
        <>
          <Path d="M12 21s-6.5-5.7-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.3 12 21 12 21z" {...trait} />
          <Circle cx={12} cy={9.8} r={2.3} {...trait} />
        </>
      )}
      {nom === 'coche' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...trait} strokeWidth={2.25} />}
      {nom === 'alerte' && (
        <>
          <Circle cx={12} cy={12} r={9} {...trait} />
          <Path d="M12 7.5v5.5" {...trait} />
          <Circle cx={12} cy={16.4} r={1.1} fill={couleur} />
        </>
      )}
      {nom === 'bouclier' && <Path d="M12 3l7 3v5.5c0 4.4-3 8.2-7 9.5-4-1.3-7-5.1-7-9.5V6l7-3z" {...trait} />}
    </Svg>
  );
}
