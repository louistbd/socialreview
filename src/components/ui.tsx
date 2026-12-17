import { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View,
} from 'react-native';

export const C = {
  fond: '#FFF8F4', carte: '#FFFFFF', texte: '#2B2024', doux: '#7A6A70',
  accent: '#E8505B', bord: '#EADDD7', erreur: '#B42318', etoile: '#F5A524',
};

export function Ecran({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ backgroundColor: C.fond }} contentContainerStyle={s.ecran} keyboardShouldPersistTaps="handled">
      <View style={s.colonne}>{children}</View>
    </ScrollView>
  );
}

export function Bouton({ titre, onPress, secondaire, desactive, chargement }: {
  titre: string; onPress: () => void; secondaire?: boolean; desactive?: boolean; chargement?: boolean;
}) {
  const off = desactive || chargement;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off}
      style={({ pressed }) => [s.bouton, secondaire && s.boutonSec, off && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}>
      {chargement
        ? <ActivityIndicator color={secondaire ? C.accent : '#fff'} />
        : <Text style={[s.boutonTxt, secondaire && { color: C.accent }]}>{titre}</Text>}
    </Pressable>
  );
}

export function Champ({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.doux} style={[s.champ, style]} accessibilityLabel={label} {...props} />
    </View>
  );
}

export const Erreur = ({ texte }: { texte: string | null }) =>
  texte ? <Text accessibilityRole="alert" style={{ color: C.erreur }}>{texte}</Text> : null;

export const Titre = ({ children }: { children: ReactNode }) => <Text style={s.titre}>{children}</Text>;
export const Doux = ({ children }: { children: ReactNode }) => <Text style={{ color: C.doux }}>{children}</Text>;
export const Carte = ({ children }: { children: ReactNode }) => <View style={s.carte}>{children}</View>;

const s = StyleSheet.create({
  ecran: { padding: 16, paddingBottom: 48, alignItems: 'center' },
  colonne: { width: '100%', maxWidth: 560, gap: 14 },
  bouton: { backgroundColor: C.accent, paddingVertical: 13, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  boutonSec: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.accent },
  boutonTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  label: { color: C.texte, fontWeight: '600' },
  champ: { backgroundColor: C.carte, borderWidth: 1, borderColor: C.bord, borderRadius: 10, padding: 12, fontSize: 16, color: C.texte },
  titre: { fontSize: 24, fontWeight: '800', color: C.texte },
  carte: { backgroundColor: C.carte, borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: C.bord },
});
