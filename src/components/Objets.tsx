import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { Role } from '@/lib/api';

// Un objet par rôle, dessiné comme les visages : des aplats et un trait noir, sur une tuile de couleur. Sans la tuile, le trait
// noir disparaît en mode sombre. Décoratif, la phrase est à côté.
const N = '#111111';
const rond = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const trait = { stroke: N, strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

// Une assiette vue de côté, posée en (0, y), de 48 de large : la même que dans la présentation.
export const ASSIETTE = 'M0 0H48Q46 7.5 34 8.5H14Q2 7.5 0 0Z';

const DESSINS: Record<Role, ReactNode> = {
  coloc: (
    <>
      <Path d="M20 20Q19 13 24 13T28 8" fill="none" {...trait} stroke="#8C8C8C" />
      <Path d="M15 26Q18 19 24 22Q28 16 33 21Q42 18 45 26Z" fill="#FF5A36" {...trait} />
      {[[8, 26, '#FFFFFF'], [11, 35.5, '#93D3F3'], [7, 45, '#FFFFFF']].map(([x, y, c]) => <G key={y} x={x as number} y={y as number}><Path d={ASSIETTE} fill={c as string} {...trait} /></G>)}
      <Path d="M4 56.5H60" fill="none" {...trait} />
    </>
  ),
  proprio: (
    <G rotation={-38} originX={32} originY={32}>
      <Path d={`M26 27.5H57Q59 27.5 59 29.5V33L55 37L51 33.5L47 37L43 33.5H26Z`} fill="#93D3F3" {...trait} />
      <Path d={`${rond(17, 30.5, 13)}${rond(12.5, 30.5, 4)}`} fill="#93D3F3" fillRule="evenodd" {...trait} />
    </G>
  ),
  vendeur: (
    <>
      <Path d={`${rond(16, 42, 11.5)}${rond(48, 42, 11.5)}`} fill="#FFFFFF" {...trait} />
      <Path d="M16 42L25 24H43L31 42H16M25 24L31 42M43 24L48 42M43 24L41.5 17H48" fill="none" {...trait} stroke="#FF5A36" strokeWidth={4} />
      <Path d="M20 20.5H29.5M41.5 16.5H49" fill="none" {...trait} strokeWidth={4} />
    </>
  ),
  acheteur: (
    <>
      <G rotation={-9} originX={32} originY={32}><Path d="M10 17H56V41H10Z" fill="#17965A" {...trait} /></G>
      <G rotation={5} originX={32} originY={32}>
        <Path d="M8 23H56V49H8Z" fill="#7FD6A6" {...trait} />
        <Path d={rond(32, 36, 7)} fill="#FFFFFF" {...trait} />
        <Path d="M14 29.5V29.6M50 42.5V42.6" fill="none" {...trait} strokeWidth={4} />
      </G>
    </>
  ),
  prestataire: (
    <>
      <Path d="M3 14H38V46H3Z" fill="#FF9AC1" {...trait} />
      <Path d="M38 23H50Q53 23 54.5 26L60 36V46H38Z" fill="#FFFFFF" {...trait} />
      <Path d="M43 28H49.5L53.5 36H43Z" fill="#93D3F3" {...trait} />
      <Path d={`${rond(15, 47, 6.5)}${rond(48, 47, 6.5)}`} fill={N} />
      <Path d={`${rond(15, 47, 2.2)}${rond(48, 47, 2.2)}`} fill="#FFFFFF" />
    </>
  ),
  equipe: (
    <>
      <Path d={rond(32, 32, 24)} fill="#FF9A2B" {...trait} />
      <Path d="M32 8V56M8 32H56M15 15Q27 32 15 49M49 15Q37 32 49 49" fill="none" {...trait} />
    </>
  ),
};

const TUILES: Record<Role, string> = {
  coloc: '#FFCF1A', proprio: '#FF9AC1', vendeur: '#93D3F3', acheteur: '#FF9A2B', prestataire: '#7FD6A6', equipe: '#5AA5F2',
};

// `taille` : une tuile carrée. Sans elle, la tuile prend la largeur de sa case.
export const Objet = ({ role, taille }: { role: Role; taille?: number }) => (
  <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden
    style={[{ flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: TUILES[role] }, taille ? { width: taille, height: taille } : { alignSelf: 'stretch', height: 92 }]}>
    <Svg width={taille ? taille * 0.74 : 66} height={taille ? taille * 0.74 : 66} viewBox="0 0 64 64">{DESSINS[role]}</Svg>
  </View>
);
