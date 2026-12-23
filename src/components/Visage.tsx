import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { motif, tenueDe, visage, type Forme, type Humeur } from '@/lib/visage';
import { Etoiles } from './Etoiles';
import { F, virgule } from './ui';

// Les portraits dessinés (src/lib/visage.ts). Décoratifs : le nom est toujours écrit à côté.
const CACHE = { accessible: false, importantForAccessibility: 'no-hide-descendants' as const, accessibilityElementsHidden: true, 'aria-hidden': true };

export const Formes = ({ formes }: { formes: Forme[] }) => formes.map((f, i) => (
  <Path key={i} d={f.d} fill={f.fond ?? 'none'} stroke={f.trait} strokeWidth={f.epais} strokeLinecap="round" strokeLinejoin="round" opacity={f.opacite} />
));

// Le buste seul, sans fond : posé derrière un comptoir ou sur une couleur.
export const Buste = ({ nom, taille, humeur }: { nom: string; taille: number; humeur?: Humeur }) => (
  <View {...CACHE}><Svg width={taille} height={taille} viewBox="0 0 100 100"><Formes formes={visage(nom, { humeur }).formes} /></Svg></View>
);

// En rond, dans une liste.
export function Trombine({ nom, taille = 48 }: { nom: string; taille?: number }) {
  const { tenue, formes } = visage(nom);
  return (
    <View {...CACHE} style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: tenue.fond, overflow: 'hidden', flexShrink: 0 }}>
      <Svg width={taille} height={taille} viewBox="9 2 82 82"><Formes formes={formes} /></Svg>
    </View>
  );
}

// La vignette sans son nom ni sa note : le nom est écrit à côté.
export function Portrait({ nom, largeur }: { nom: string; largeur: number }) {
  const { tenue, formes } = visage(nom);
  const cadre = Math.max(2.5, largeur * 0.045), dedans = largeur - 2 * cadre;
  return (
    <View {...CACHE} style={{ padding: cadre, borderRadius: largeur * 0.12, backgroundColor: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.3)', flexShrink: 0 }}>
      <View style={{ borderRadius: largeur * 0.08, overflow: 'hidden', backgroundColor: tenue.fond }}>
        <Svg width={dedans} height={dedans * 1.15} viewBox="0 0 100 115"><Formes formes={motif(nom)} /><G transform="translate(-5 6) scale(1.1)"><Formes formes={formes} /></G></Svg>
      </View>
    </View>
  );
}

// Le fond d'une fiche ou d'une carte : la couleur et le motif de la personne, de bord à bord.
export const Motif = ({ nom, largeur, hauteur }: { nom: string; largeur: number; hauteur: number }) => (
  <View {...CACHE} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: largeur, height: hauteur, backgroundColor: tenueDe(nom).fond }}>
    <Svg width={largeur} height={hauteur} viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice"><Formes formes={motif(nom)} /></Svg>
  </View>
);

// La vignette : cadre blanc, portrait, note dans le coin, nom sur la bande noire. C'est l'image d'Avisé.
export function Vignette({ nom, largeur, note, sous, couronne, humeur, style }: {
  nom: string; largeur: number; note?: number; sous?: string; couronne?: boolean; humeur?: Humeur; style?: StyleProp<ViewStyle>;
}) {
  const { tenue, formes } = visage(nom, { couronne, humeur });
  const u = largeur / 100, cadre = Math.max(3, 4.5 * u), dedans = largeur - 2 * cadre, bande = (sous ? 27 : 20) * u, image = dedans * 1.06;
  return (
    <View style={[{ width: largeur, padding: cadre, borderRadius: 9 * u, backgroundColor: '#FFFFFF', boxShadow: '0 1px 4px rgba(0,0,0,0.28)' }, style]}>
      <View style={{ borderRadius: 5.5 * u, overflow: 'hidden', backgroundColor: tenue.fond }}>
        <View {...CACHE}>
          <Svg width={dedans} height={image} viewBox="0 0 100 106">
            <Formes formes={motif(nom)} />
            <G transform="translate(-1 5) scale(1.02)"><Formes formes={formes} /></G>
          </Svg>
        </View>
        <View style={{ minHeight: bande, paddingHorizontal: 6 * u, paddingVertical: 2.5 * u, backgroundColor: '#111111', justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.gros, fontSize: Math.max(12, 14 * u), lineHeight: Math.max(14, 16 * u), color: '#FFFFFF' }}>{nom}</Text>
          {sous && <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.moyen, fontSize: Math.max(12, 8.4 * u), lineHeight: Math.max(14, 10.4 * u), color: '#FFFFFF' }}>{sous}</Text>}
        </View>
        {note !== undefined && (
          <View style={{ position: 'absolute', top: 0, left: 0, flexDirection: 'row', alignItems: 'center', gap: 2 * u, paddingLeft: 5 * u, paddingRight: 6 * u, height: 23 * u, backgroundColor: '#FFCF1A', borderBottomRightRadius: 6 * u }}>
            <Text allowFontScaling={false} style={{ fontFamily: F.gros, fontSize: 21 * u, lineHeight: 23 * u, color: '#111111', fontVariant: ['tabular-nums'] }}>{virgule(note)}</Text>
            <Etoiles valeur={5} taille={11 * u} seule noir />
          </View>
        )}
      </View>
    </View>
  );
}

// Une place libre, comme dans un album : le contour, et un point d'interrogation.
export const PlaceLibre = ({ largeur }: { largeur: number }) => (
  <View {...CACHE} style={{ width: largeur, height: largeur * 1.3, borderRadius: largeur * 0.09, borderWidth: 2, borderStyle: 'dashed', borderColor: '#111111', alignItems: 'center', justifyContent: 'center' }}>
    <Text allowFontScaling={false} style={{ fontFamily: F.gros, fontSize: largeur * 0.5, lineHeight: largeur * 0.55, color: '#111111' }}>?</Text>
  </View>
);
