import { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from './Avatar';
import { Etoiles } from './Etoiles';
import { C, MAX_TITRE, T, useMarge } from './ui';

// Le haut d'un profil (une fiche, Moi) : l'avatar, le nom, et une ou deux lignes dessous.
export function Profil({ nom, children }: { nom: string; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Avatar nom={nom} taille={76} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={[T.titre, { overflowWrap: 'anywhere' } as object]}>{nom}</Text>
        {children}
      </View>
    </View>
  );
}

// Les chiffres d'un profil, en colonnes : une note par rôle, jamais une moyenne de tout. Avec `onChoix`, ce sont aussi des
// onglets : toucher « Coloc » ne montre que ces avis.
export type Colonne<K extends string = string> = { cle: K; haut: string; etoile?: boolean; bas: string; label: string };
export function Colonnes<K extends string>({ colonnes, choisie, onChoix, label }: {
  colonnes: Colonne<K>[]; choisie?: K; onChoix?: (k: K) => void; label?: string;
}) {
  const marge = useMarge();
  const contenu = (c: Colonne<K>, on: boolean) => (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <Text maxFontSizeMultiplier={MAX_TITRE} style={T.titre}>{c.haut}</Text>
        {c.etoile && <Etoiles valeur={5} taille={17} seule />}
      </View>
      <Text style={[T.mention, on && { color: C.texte }]}>{c.bas}</Text>
    </>
  );
  const boite = { flexGrow: 1, minWidth: 84, minHeight: 64, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 10, paddingVertical: 8 };
  if (!onChoix) {
    return (
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.bord, marginHorizontal: -marge, paddingHorizontal: marge }}>
        {colonnes.map((c) => <View key={c.cle} accessible accessibilityLabel={c.label} style={boite}>{contenu(c, false)}</View>)}
      </View>
    );
  }
  return (
    <View style={{ marginHorizontal: -marge, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.bord }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: marge - 10 }}>
        {colonnes.map((c) => {
          const on = c.cle === choisie;
          return (
            <Pressable key={c.cle} onPress={() => onChoix(c.cle)} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={c.label}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [boite, hovered && !on && { backgroundColor: C.haute }, pressed && { opacity: 0.6 }]}>
              {contenu(c, on)}
              {on && <View style={{ position: 'absolute', left: 10, right: 10, bottom: 0, height: 2, backgroundColor: C.texte }} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
