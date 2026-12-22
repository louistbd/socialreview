import { Platform } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from './ui';

// Le minimum d'icônes, dessinées en trait de 1,75 px sur une grille de 24.
// En attendant le jeu d'icônes du pôle Identité ; mêmes noms à garder si on les remplace.
export type NomIcone =
  | 'retour' | 'lieu' | 'coche' | 'alerte' | 'bouclier' | 'accueil' | 'chercher' | 'plus' | 'moi' | 'fermer'
  | 'chevron' | 'partager' | 'utile' | 'plusOptions' | 'drapeau' | 'bloquer' | 'trophee' | 'lien' | 'bas' | 'repondre'
  | 'balance' | 'canape' | 'cle' | 'etiquette' | 'sac' | 'outil' | 'equipe';

// Décoratives : les lecteurs d'écran les ignorent (le texte à côté dit tout).
const cache = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

export function Icone({ nom, taille = 20, couleur = C.doux, plein }: { nom: NomIcone; taille?: number; couleur?: string; plein?: boolean }) {
  const trait = { stroke: couleur, strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const rempli = plein ? { ...trait, fill: couleur } : trait;
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" style={{ flexShrink: 0 }} {...cache}>
      {nom === 'retour' && <Path d="M15 18l-6-6 6-6" {...trait} strokeWidth={2.25} />}
      {nom === 'chevron' && <Path d="M9.5 6l6 6-6 6" {...trait} strokeWidth={2} />}
      {nom === 'bas' && <Path d="M6 9.5l6 6 6-6" {...trait} strokeWidth={2} />}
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
      {nom === 'accueil' && <Path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" {...rempli} />}
      {nom === 'chercher' && (
        <>
          <Circle cx={10.75} cy={10.75} r={6.25} {...trait} strokeWidth={plein ? 2.4 : 1.9} />
          <Path d="M15.5 15.5L20 20" {...trait} strokeWidth={plein ? 2.4 : 1.9} />
        </>
      )}
      {nom === 'plus' && <Path d="M12 5v14M5 12h14" {...trait} strokeWidth={2.4} />}
      {nom === 'moi' && (
        <>
          <Circle cx={12} cy={8.5} r={4} {...rempli} />
          <Path d="M4.5 20.5c.8-3.9 3.8-6 7.5-6s6.7 2.1 7.5 6z" {...rempli} />
        </>
      )}
      {nom === 'fermer' && <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...trait} strokeWidth={2.1} />}
      {nom === 'partager' && (
        <>
          <Path d="M12 3.5v11M8 7.5l4-4 4 4" {...trait} />
          <Path d="M6 11.5H5.5A1.5 1.5 0 0 0 4 13v6a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-6a1.5 1.5 0 0 0-1.5-1.5H18" {...trait} />
        </>
      )}
      {nom === 'utile' && (
        <Path d="M7.5 10.5v9.5H5a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1zM7.5 10.5L11 3.6c1.4 0 2.4 1.2 2.1 2.6l-.6 3.3h5.4a2 2 0 0 1 2 2.4l-1.3 6.4a2 2 0 0 1-2 1.7H7.5" {...rempli} />
      )}
      {nom === 'plusOptions' && (
        <>
          <Circle cx={5.5} cy={12} r={1.6} fill={couleur} />
          <Circle cx={12} cy={12} r={1.6} fill={couleur} />
          <Circle cx={18.5} cy={12} r={1.6} fill={couleur} />
        </>
      )}
      {nom === 'drapeau' && <Path d="M5.5 21V4.5M5.5 4.5h11l-2.2 4 2.2 4h-11" {...trait} />}
      {nom === 'bloquer' && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...trait} />
          <Path d="M6 6l12 12" {...trait} />
        </>
      )}
      {nom === 'trophee' && (
        <>
          <Path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z" {...rempli} />
          <Path d="M7.5 6H4.5c0 3 1.3 4.5 3.4 4.8M16.5 6h3c0 3-1.3 4.5-3.4 4.8M12 14v3.5M8.5 20.5h7M9.5 17.5h5v3h-5z" {...trait} />
        </>
      )}
      {nom === 'lien' && (
        <>
          <Path d="M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L11.6 6.7" {...trait} />
          <Path d="M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.5-1.5" {...trait} />
        </>
      )}
      {nom === 'repondre' && <Path d="M10 8.5L5 13l5 4.5M5.5 13H14a5 5 0 0 1 5 5v1" {...trait} />}
      {nom === 'balance' && (
        <>
          <Path d="M12 4v16M7.5 20h9M5 7h14M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z" {...trait} />
        </>
      )}
      {/* Les six rôles. */}
      {nom === 'canape' && <Path d="M6 11V8a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 18 8v3M3.5 12.5a1.75 1.75 0 0 1 3.5 0V14h10v-1.5a1.75 1.75 0 0 1 3.5 0V18h-17zM6 18v1.75M18 18v1.75" {...trait} />}
      {nom === 'cle' && (
        <>
          <Circle cx={8} cy={15.5} r={4} {...trait} />
          <Path d="M11 12.5l8.5-8.5M15.5 8l3 3M13 10.5l1.75 1.75" {...trait} />
        </>
      )}
      {nom === 'etiquette' && (
        <>
          <Path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h6.3l8 8a1.5 1.5 0 0 1 0 2.1l-5.7 5.7a1.5 1.5 0 0 1-2.1 0l-8-8z" {...trait} />
          <Circle cx={8.5} cy={8.5} r={1.2} fill={couleur} />
        </>
      )}
      {nom === 'sac' && <Path d="M5.5 8h13l1 12h-15zM8.75 10.5V7a3.25 3.25 0 0 1 6.5 0v3.5" {...trait} />}
      {nom === 'outil' && <Path d="M19.7 7.2l-3.1 3.1-2.9-2.9 3.1-3.1a5 5 0 0 0-6.4 6.4L4.3 16.8a2 2 0 0 0 2.9 2.9l6.1-6.1a5 5 0 0 0 6.4-6.4z" {...trait} />}
      {nom === 'equipe' && (
        <>
          <Circle cx={9} cy={8.5} r={3.25} {...trait} />
          <Path d="M3 19.5c.5-3.5 2.9-5.25 6-5.25s5.5 1.75 6 5.25zM15.5 5.6a3.1 3.1 0 0 1 0 5.9M17.5 14.7c1.9.7 3.1 2.3 3.5 4.8" {...trait} />
        </>
      )}
    </Svg>
  );
}
