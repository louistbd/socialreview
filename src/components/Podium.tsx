import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { LigneTop } from '@/lib/api';
import { nomDe } from '@/lib/types';
import { Etoiles } from './Etoiles';
import { Icone } from './Icone';
import { C, F, Monogramme, T, virgule } from './ui';

const MARCHE: Record<number, number> = { 1: 92, 2: 64, 3: 44 };

// Le podium : 2, 1, 3 sur trois marches, la forme que tout le monde sait lire. Une place vide reste dessinée.
export function Podium({ lignes }: { lignes: LigneTop[] }) {
  const vide = lignes.length === 0;
  const place = (rang: number) => <Place key={rang} rang={rang} l={lignes[rang - 1]} />;
  return (
    <View accessible={vide} accessibilityRole={vide ? 'image' : undefined} accessibilityLabel={vide ? 'Podium vide : trois places à prendre' : undefined}
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {[2, 1, 3].map(place)}
    </View>
  );
}

function Place({ rang, l }: { rang: number; l?: LigneTop }) {
  const un = rang === 1;
  const taille = un ? 76 : 56;
  const marche = (
    <View style={{
      alignSelf: 'stretch', height: MARCHE[rang], borderTopLeftRadius: 14, borderTopRightRadius: 14, alignItems: 'center', paddingTop: 8,
      backgroundColor: un && l ? C.ambre : C.haute,
    }}>
      <Text allowFontScaling={false} style={{ fontFamily: F.demi, fontSize: un ? 34 : 24, lineHeight: un ? 40 : 28, color: un && l ? C.surAmbre : C.doux }}>{rang}</Text>
    </View>
  );
  const colonne = { flex: 1, minWidth: 0, alignItems: 'center' as const, gap: 6 };
  if (!l) {
    return (
      <View style={colonne}>
        <View style={{ width: taille, height: taille, borderRadius: taille / 2, borderWidth: 2, borderStyle: 'dashed', borderColor: C.bordChamp, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
          <Icone nom="moi" taille={taille * 0.42} couleur={C.faible} />
        </View>
        {marche}
      </View>
    );
  }
  const nom = nomDe(l);
  return (
    <Pressable onPress={() => router.push(`/fiche/${l.fiche_id}`)} accessibilityRole="link"
      accessibilityLabel={`${rang === 1 ? '1re' : `${rang}e`} place : ${nom}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`}
      style={({ pressed }) => [colonne, pressed && { opacity: 0.7 }]}>
      <Monogramme nom={nom} taille={taille} />
      <Text style={[T.label, { fontFamily: F.demi, textAlign: 'center' }, un && { fontSize: 18, lineHeight: 23 }]} numberOfLines={2}>{nom}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Text style={{ fontFamily: F.demi, fontSize: un ? 20 : 16, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={l.moyenne} taille={un ? 15 : 13} seule />
      </View>
      <Text style={[T.mention, { marginTop: -4, marginBottom: 4 }]}>{l.nb} avis</Text>
      {marche}
    </Pressable>
  );
}
