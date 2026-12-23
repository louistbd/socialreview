import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import type { LigneTop } from '@/lib/api';
import { nomDe } from '@/lib/types';
import { F, useMoinsDeMouvement, virgule } from './ui';
import { PlaceLibre, Vignette } from './Visage';

const MARCHE: Record<number, number> = { 1: 84, 2: 56, 3: 36 };
const ARRIVEE: Record<number, number> = { 3: 0, 2: 140, 1: 280 };

export type SurPodium = { nom: string; note: number; sous?: string };

// Le podium : 2, 1, 3 sur trois marches noires, posé en bas du jaune. Une place libre reste dessinée, comme dans un album.
export function Podium({ lignes, largeur }: { lignes: LigneTop[]; largeur: number }) {
  const vide = lignes.length === 0;
  return (
    <View accessible={vide} accessibilityRole={vide ? 'image' : undefined} accessibilityLabel={vide ? 'Podium vide : trois places à prendre' : undefined}
      style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
      {[2, 1, 3].map((rang) => {
        const l = lignes[rang - 1];
        const place = <Place rang={rang} largeur={largeur} p={l && { nom: nomDe(l), note: l.moyenne, sous: `${l.nb} avis` }} />;
        return l ? (
          <Pressable key={l.fiche_id} onPress={() => router.push(`/fiche/${l.fiche_id}`)} accessibilityRole="link"
            accessibilityLabel={`${rang === 1 ? '1re' : `${rang}e`} place : ${nomDe(l)}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`}
            style={({ pressed }) => pressed && { opacity: 0.8 }}>{place}</Pressable>
        ) : <View key={rang}>{place}</View>;
      })}
    </View>
  );
}

// Une marche et sa vignette. La marche monte, puis la vignette se pose dessus : la 3e d'abord, la 1re en dernier.
export function Place({ rang, largeur, p, libre = true }: { rang: number; largeur: number; p?: SurPodium; libre?: boolean }) {
  const moins = useMoinsDeMouvement();
  const [monte] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (moins) return monte.setValue(1);
    const a = Animated.spring(monte, { toValue: 1, delay: ARRIVEE[rang], speed: 14, bounciness: 7, useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [moins, monte, rang]);
  const un = rang === 1;
  const colonne = largeur / 3, carte = Math.min(un ? 136 : 116, colonne - 10);
  return (
    <View style={{ width: colonne, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={{ marginBottom: -4, transform: [{ translateY: monte.interpolate({ inputRange: [0, 1], outputRange: [MARCHE[rang] + 40, 0] }) }, { rotate: rang === 2 ? '-3deg' : rang === 3 ? '3deg' : '0deg' }] }}>
        {p ? <Vignette nom={p.nom} note={p.note} sous={p.sous} largeur={carte} couronne={un} /> : libre ? <PlaceLibre largeur={carte - 8} /> : null}
      </Animated.View>
      <View style={{ alignSelf: 'stretch', height: MARCHE[rang], backgroundColor: '#111111', alignItems: 'center', justifyContent: 'center', marginTop: p ? 0 : 14 }}>
        <Text allowFontScaling={false} style={{ fontFamily: F.gros, fontSize: un ? 52 : 36, lineHeight: un ? 54 : 38, color: un ? '#FFCF1A' : '#FFFFFF' }}>{rang}</Text>
      </View>
    </View>
  );
}
