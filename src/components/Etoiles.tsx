import { useContext, useEffect, useId, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, Platform, View } from 'react-native';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';
import { C, SurJaune, useMoinsDeMouvement } from './ui';

// L'étoile Avisé : cinq branches, angles adoucis par un trait arrondi.
const ETOILE = 'M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.12L12 16.88l-5.5 2.89 1.05-6.12L3.1 9.3l6.15-.9z';
const natif = Platform.OS !== 'web';

// Une étoile remplie à `part` (0 à 1) : contour vide, et le jaune coupé à la bonne largeur par-dessus.
function Etoile({ part, taille, noir }: { part: number; taille: number; noir?: boolean }) {
  const id = useId().replace(/:/g, '');
  const trait = taille >= 28 ? 1.4 : 1.8;
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Defs><ClipPath id={id}><Rect x={0} y={0} width={24 * part} height={24} /></ClipPath></Defs>
      <Path d={ETOILE} fill={noir ? '#FFFFFF' : 'none'} stroke={noir ? '#111111' : C.etoileVide} strokeWidth={trait} strokeLinejoin="round" />
      {part > 0 && <Path d={ETOILE} fill={noir ? '#111111' : C.etoile} stroke={noir ? '#111111' : C.etoileTrait} strokeWidth={trait} strokeLinejoin="round" clipPath={`url(#${id})`} />}
    </Svg>
  );
}

const virgule = (n: number) => String(n).replace('.', ',');
const remplissage = (valeur: number, n: number) => Math.max(0, Math.min(1, valeur - n + 1));

// Lecture seule sans onChange (au dixième : 4,6 remplit 60 % de la 5e étoile).
// Avec onChange : toucher, glisser le doigt, flèches du clavier, ou balayage du lecteur d'écran.
// `demi` : pas de 0,5 (moitié gauche d'une étoile = n − 0,5).
// `seule` : une seule étoile pleine, à côté d'une note écrite en chiffres. Sur le jaune, les étoiles sont noires.
export function Etoiles({ valeur, onChange, taille = 18, demi, seule, noir: force, contour }: {
  valeur: number; onChange?: (n: number) => void; taille?: number; demi?: boolean; seule?: boolean; noir?: boolean; contour?: string;
}) {
  const jaune = useContext(SurJaune);
  const noir = force ?? jaune;
  if (seule) return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Etoile part={1} taille={taille} noir={noir} /></View>;
  if (!onChange) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={`${virgule(valeur)} sur 5`} style={{ flexDirection: 'row', gap: taille / 8 }}>
        {[1, 2, 3, 4, 5].map((n) => <Etoile key={n} part={remplissage(valeur, n)} taille={taille} noir={noir} />)}
      </View>
    );
  }
  return <Saisie valeur={valeur} onChange={onChange} taille={taille} pas={demi ? 0.5 : 1} noir={noir} contour={contour} />;
}

function Saisie({ valeur, onChange, taille, pas, noir, contour }: { valeur: number; onChange: (n: number) => void; taille: number; pas: number; noir: boolean; contour?: string }) {
  const moins = useMoinsDeMouvement();
  const [focus, setFocus] = useState(false);
  const case_ = taille + Math.round(taille * 0.3); // largeur d'une étoile et de son espace : zone tactile ≥ 44 px
  const [echelles] = useState(() => [1, 2, 3, 4, 5].map(() => new Animated.Value(1)));
  const precedente = useRef(valeur);

  // Petit rebond sur l'étoile qui vient d'être donnée.
  useEffect(() => {
    const n = Math.ceil(valeur);
    if (moins || n < 1 || valeur === precedente.current) { precedente.current = valeur; return; }
    precedente.current = valeur;
    const e = echelles[n - 1];
    e.setValue(1.18);
    Animated.spring(e, { toValue: 1, speed: 22, bounciness: 10, useNativeDriver: natif }).start();
  }, [valeur, moins, echelles]);

  const borne = (v: number) => Math.min(5, Math.max(pas, v));
  const depuisX = (x: number) => {
    const v = x / case_;
    const n = Math.floor(v);
    return borne(pas === 0.5 ? (v - n < 0.5 ? n + 0.5 : n + 1) : n + 1);
  };
  // L'anneau de focus ne sert qu'au clavier : un toucher l'enlève, une flèche le remet.
  const toucher = (e: GestureResponderEvent) => {
    setFocus(false);
    const v = depuisX(e.nativeEvent.locationX);
    if (v !== valeur) onChange(v);
  };
  const clavier = (e: { nativeEvent: { key: string }; preventDefault?: () => void }) => {
    const k = e.nativeEvent.key;
    const v = k === 'ArrowRight' || k === 'ArrowUp' ? borne(valeur + pas) : k === 'ArrowLeft' || k === 'ArrowDown' ? borne(valeur - pas)
      : k === 'Home' ? pas : k === 'End' ? 5 : null;
    if (v === null) return;
    e.preventDefault?.();
    setFocus(true);
    onChange(v);
  };

  return (
    <View
      // Le glissement horizontal note ; un geste vertical est rendu au défilement de la page.
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={toucher}
      onResponderMove={toucher}
      onResponderTerminationRequest={() => true}
      accessible focusable
      accessibilityRole="adjustable"
      accessibilityLabel="Ta note"
      accessibilityValue={{ min: 0, max: 5, now: valeur, text: valeur ? `${virgule(valeur)} sur 5` : 'Pas encore de note' }}
      aria-valuemin={0} aria-valuemax={5} aria-valuenow={valeur} aria-valuetext={valeur ? `${virgule(valeur)} sur 5` : 'Pas encore de note'}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(borne(valeur + (e.nativeEvent.actionName === 'increment' ? pas : -pas)))}
      // Sur le web, l'anneau ne s'affiche que pour le clavier (:focus-visible), pas au clic.
      onFocus={(e) => setFocus(Platform.OS !== 'web' || !!(e.target as unknown as Element)?.matches?.(':focus-visible'))}
      onBlur={() => setFocus(false)}
      {...({ onKeyDown: clavier } as object)}
      style={[
        { flexDirection: 'row', borderRadius: 12, borderWidth: 2, borderColor: focus ? contour ?? (noir ? '#111111' : C.accent) : 'transparent' },
        Platform.OS === 'web' && ({ outlineWidth: 0, cursor: 'pointer', touchAction: 'pan-y', userSelect: 'none' } as object),
      ]}>
      {[1, 2, 3, 4, 5].map((n, i) => (
        <Animated.View key={n} pointerEvents="none"
          style={{ width: case_, height: case_, alignItems: 'center', justifyContent: 'center', transform: [{ scale: echelles[i] }] }}>
          <Etoile part={remplissage(valeur, n)} taille={taille} noir={noir} />
        </Animated.View>
      ))}
    </View>
  );
}
