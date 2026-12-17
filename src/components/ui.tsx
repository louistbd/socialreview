import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import React, { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  TextInputProps, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icone, type NomIcone } from './Icone';

// Identité « Ambre nocturne » (voir DESIGN.md) : sombre uniquement, un seul accent, l'ambre = ce que tu donnes.
export const C = {
  fond: '#0E0E10', carte: '#1A1A1E', haute: '#24242A', bord: '#2E2E34',
  texte: '#F3F1EC', doux: '#A8A59E', faible: '#8C8982',
  accent: '#F5B53F', accentSurvol: '#F8C25E', accentPresse: '#DDA136', surAccent: '#1B1405',
  etoile: '#F5B53F', etoileVide: '#6F6C66', erreur: '#FF7B6E', ok: '#7FCF9C',
};

// Une police par graisse : sur Android, fontWeight ne choisit pas la graisse d'une police chargée.
export const F = {
  normal: 'InstrumentSans_400Regular', moyen: 'InstrumentSans_500Medium',
  demi: 'InstrumentSans_600SemiBold', gras: 'InstrumentSans_700Bold',
};
export const POLICES = {
  InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold,
};

// Échelle typographique (DESIGN.md).
export const T = StyleSheet.create({
  titre: { fontFamily: F.demi, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: C.texte },
  section: { fontFamily: F.demi, fontSize: 19, lineHeight: 24, letterSpacing: -0.2, color: C.texte },
  corps: { fontFamily: F.normal, fontSize: 16, lineHeight: 22, color: C.texte },
  label: { fontFamily: F.moyen, fontSize: 15, lineHeight: 20, color: C.texte },
  doux: { fontFamily: F.normal, fontSize: 14, lineHeight: 20, color: C.doux },
  mention: { fontFamily: F.normal, fontSize: 13, lineHeight: 18, color: C.faible },
});

const natif = Platform.OS !== 'web';

// Respecte « réduire les animations » du téléphone ou du navigateur.
export function useMoinsDeMouvement() {
  const [moins, setMoins] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMoins);
    const abo = AccessibilityInfo.addEventListener('reduceMotionChanged', setMoins);
    return () => abo.remove();
  }, []);
  return moins;
}

// Marge d'écran : 20 px sur les petits téléphones, 24 px au-delà.
export const useMarge = () => (useWindowDimensions().width < 375 ? 20 : 24);

export function Ecran({ children, large }: { children: ReactNode; large?: boolean }) {
  const marge = useMarge();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: C.fond }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ paddingHorizontal: marge, paddingTop: 8, paddingBottom: 48 + bottom, alignItems: 'center' }}>
      <View style={[s.colonne, large && { maxWidth: 1040 }]}>{children}</View>
    </ScrollView>
  );
}

export type EtatBouton = 'publie';
export function Bouton({ titre, onPress, secondaire, desactive, chargement, titreChargement, etat }: {
  titre: string; onPress: () => void; secondaire?: boolean; desactive?: boolean; chargement?: boolean;
  titreChargement?: string; etat?: EtatBouton;
}) {
  const off = desactive || chargement || !!etat;
  const plein = !secondaire && !desactive;
  const couleur = plein ? C.surAccent : desactive ? C.faible : C.texte;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off}
      accessibilityState={{ disabled: off, busy: chargement }}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.bouton, !plein && s.boutonSec,
        hovered && !off && { backgroundColor: plein ? C.accentSurvol : C.haute },
        pressed && { backgroundColor: plein ? C.accentPresse : C.haute, transform: [{ scale: 0.985 }] },
      ]}>
      {etat === 'publie' ? (
        <View style={s.rangee}><Icone nom="coche" couleur={couleur} /><Text style={[s.boutonTxt, { color: couleur }]}>Publié</Text></View>
      ) : chargement ? (
        <View style={s.rangee}><ActivityIndicator color={couleur} />{titreChargement && <Text style={[s.boutonTxt, { color: couleur }]}>{titreChargement}</Text>}</View>
      ) : (
        <Text style={[s.boutonTxt, { color: couleur }]}>{titre}</Text>
      )}
    </Pressable>
  );
}

// Champ de saisie : label toujours visible, et les états focus, valide, invalide, désactivé et chargement.
export function Champ({
  label, optionnel, icone, prefixe, aide, erreur, valide, chargement, max, style, multiline, editable = true, onFocus, onBlur, ...props
}: TextInputProps & {
  label: string; optionnel?: boolean; icone?: NomIcone; prefixe?: string; aide?: ReactNode; erreur?: string | null;
  valide?: boolean; chargement?: boolean; max?: number;
}) {
  const [focus, setFocus] = useState(false);
  const [hauteur, setHauteur] = useState(0);
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  // Sur le web, onContentSizeChange ne suit pas la saisie : on mesure la zone de texte nous-mêmes.
  useLayoutEffect(() => {
    if (!multiline || Platform.OS !== 'web' || !ref.current) return;
    const zone = ref.current as unknown as HTMLTextAreaElement;
    zone.style.height = 'auto';
    setHauteur(zone.scrollHeight);
  }, [multiline, props.value]);
  const longueur = typeof props.value === 'string' ? props.value.length : 0;
  const bordure = erreur ? C.erreur : focus ? C.accent : C.bord;
  return (
    <View style={{ gap: 8, opacity: editable ? 1 : 0.5 }}>
      <Text style={T.label}>
        {label}{optionnel && <Text style={{ color: C.faible, fontFamily: F.normal }}>  facultatif</Text>}
      </Text>
      <View style={[s.champ, { borderColor: bordure }, focus && !erreur && s.champFocus, multiline && s.champMulti]}>
        {icone && <View style={s.icone}><Icone nom={icone} couleur={focus ? C.accent : C.doux} /></View>}
        {prefixe && <Text style={[T.corps, { color: C.doux, marginLeft: icone ? -4 : 16 }]}>{prefixe}</Text>}
        <TextInput
          ref={ref} placeholderTextColor={C.faible} selectionColor={C.accent} cursorColor={C.accent}
          accessibilityLabel={label} editable={editable} multiline={multiline} maxLength={max ?? props.maxLength}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          onContentSizeChange={multiline ? (e) => setHauteur(e.nativeEvent.contentSize.height) : undefined}
          {...props}
          style={[
            s.saisie, (icone || prefixe) && { paddingLeft: prefixe ? 2 : 0 },
            multiline && { minHeight: 112, height: Math.min(Math.max(112, hauteur), 320), textAlignVertical: 'top', paddingTop: 15, paddingBottom: max ? 36 : 15 },
            style,
          ]}
        />
        {chargement && <ActivityIndicator color={C.doux} style={{ marginRight: 16 }} />}
        {!chargement && valide && !erreur && <View style={{ marginRight: 14 }}><Icone nom="coche" couleur={C.ok} /></View>}
        {max !== undefined && (
          <Text style={[T.mention, s.compteur, longueur >= max ? { color: C.erreur } : longueur >= max * 0.9 && { color: C.accent }]}
            accessibilityLabel={`${longueur} caractères sur ${max}`}>
            {longueur} / {max}
          </Text>
        )}
      </View>
      {erreur ? <Erreur texte={erreur} /> : aide ? (typeof aide === 'string' ? <Text style={T.mention}>{aide}</Text> : aide) : null}
    </View>
  );
}

// Case à cocher : toute la ligne se touche, et c'est une vraie case pour les lecteurs d'écran.
export function Case({ coche, onChange, label, aide }: { coche: boolean; onChange: (v: boolean) => void; label: string; aide?: string }) {
  const moins = useMoinsDeMouvement();
  const [echelle] = useState(() => new Animated.Value(1));
  const basculer = () => {
    onChange(!coche);
    if (moins) return;
    echelle.setValue(0.82);
    Animated.spring(echelle, { toValue: 1, speed: 28, bounciness: 9, useNativeDriver: natif }).start();
  };
  return (
    <Pressable onPress={basculer} accessibilityRole="checkbox" accessibilityState={{ checked: coche }} accessibilityLabel={label}
      accessibilityHint={aide} style={({ pressed }) => [s.case, pressed && { opacity: 0.8 }]}>
      <Animated.View style={[s.boite, coche && s.boiteCochee, { transform: [{ scale: echelle }] }]}>
        {coche && <Icone nom="coche" taille={16} couleur={C.surAccent} />}
      </Animated.View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={T.corps}>{label}</Text>
        {aide && <Text style={T.mention}>{aide}</Text>}
      </View>
    </Pressable>
  );
}

export const Erreur = ({ texte }: { texte: string | null }) =>
  texte ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.rangee, { alignItems: 'flex-start', gap: 8 }]}>
      <View style={{ marginTop: 1 }}><Icone nom="alerte" taille={18} couleur={C.erreur} /></View>
      <Text style={[T.doux, { color: C.erreur, flex: 1 }]}>{texte}</Text>
    </View>
  ) : null;

export const Titre = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={T.titre}>{children}</Text>;
export const Doux = ({ children }: { children: ReactNode }) => <Text style={T.doux}>{children}</Text>;
export const Carte = ({ children }: { children: ReactNode }) => <View style={s.carte}>{children}</View>;

const s = StyleSheet.create({
  colonne: { width: '100%', maxWidth: 560, gap: 16 },
  rangee: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bouton: { backgroundColor: C.accent, paddingHorizontal: 20, borderRadius: 14, alignItems: 'center', justifyContent: 'center', minHeight: 56 },
  boutonSec: { backgroundColor: C.carte },
  boutonTxt: { fontFamily: F.demi, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  champ: { flexDirection: 'row', alignItems: 'center', minHeight: 52, backgroundColor: C.carte, borderRadius: 14, borderWidth: 1 },
  champFocus: { backgroundColor: C.haute },
  champMulti: { alignItems: 'stretch' },
  icone: { paddingLeft: 16, paddingRight: 10 },
  saisie: {
    flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 16, fontSize: 16, color: C.texte, fontFamily: F.normal,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : null),
  },
  compteur: { position: 'absolute', right: 14, bottom: 10 },
  case: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', minHeight: 44, paddingVertical: 10 },
  boite: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: C.doux, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  boiteCochee: { backgroundColor: C.accent, borderColor: C.accent },
  carte: { backgroundColor: C.carte, borderRadius: 16, padding: 16, gap: 8 },
});
