import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { ReactNode } from 'react';
import {
  ActivityIndicator, Appearance, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View,
} from 'react-native';

// Identité « Nuit blanche » : noir et blanc façon Uber/Instagram, la seule couleur est sur les étoiles.
const CLAIR = {
  fond: '#FFFFFF', carte: '#F3F3F3', texte: '#000000', doux: '#6B6B6B',
  accent: '#000000', surAccent: '#FFFFFF', bord: '#E8E8E8', erreur: '#D92D20', etoile: '#FFB800', etoileVide: '#D6D6D6',
};
const SOMBRE: typeof CLAIR = {
  fond: '#000000', carte: '#1C1C1E', texte: '#FFFFFF', doux: '#A0A0A0',
  accent: '#FFFFFF', surAccent: '#000000', bord: '#2C2C2E', erreur: '#FF6B5E', etoile: '#FFC400', etoileVide: '#48484A',
};
// ponytail: thème lu une fois au lancement (changer le mode du téléphone demande de relancer l'appli).
// Passer à un hook useColorScheme() quand les écrans seront refaits (chantier 3).
export const C = Appearance.getColorScheme() === 'dark' ? SOMBRE : CLAIR;

// Une police par graisse : sur Android, fontWeight ne choisit pas la graisse d'une police chargée.
export const F = {
  normal: 'InstrumentSans_400Regular', moyen: 'InstrumentSans_500Medium',
  demi: 'InstrumentSans_600SemiBold', gras: 'InstrumentSans_700Bold',
};
export const POLICES = {
  InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold,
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
  const couleur = secondaire ? C.texte : C.surAccent;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off}
      style={({ pressed }) => [s.bouton, secondaire && s.boutonSec, off && { opacity: 0.4 }, pressed && { opacity: 0.75 }]}>
      {chargement
        ? <ActivityIndicator color={couleur} />
        : <Text style={[s.boutonTxt, { color: couleur }]}>{titre}</Text>}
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
  texte ? <Text accessibilityRole="alert" style={{ color: C.erreur, fontFamily: F.moyen }}>{texte}</Text> : null;

export const Titre = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={s.titre}>{children}</Text>;
export const Doux = ({ children }: { children: ReactNode }) => <Text style={s.doux}>{children}</Text>;
export const Carte = ({ children }: { children: ReactNode }) => <View style={s.carte}>{children}</View>;

const s = StyleSheet.create({
  ecran: { padding: 20, paddingBottom: 48, alignItems: 'center' },
  colonne: { width: '100%', maxWidth: 560, gap: 16 },
  bouton: { backgroundColor: C.accent, paddingVertical: 15, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', minHeight: 52, justifyContent: 'center' },
  boutonSec: { backgroundColor: C.carte },
  boutonTxt: { fontFamily: F.demi, fontSize: 16 },
  label: { color: C.texte, fontFamily: F.demi, fontSize: 15 },
  champ: { backgroundColor: C.carte, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, fontSize: 16, color: C.texte, fontFamily: F.normal },
  titre: { fontSize: 28, fontFamily: F.gras, letterSpacing: -0.6, color: C.texte },
  doux: { color: C.doux, fontFamily: F.normal, fontSize: 14 },
  carte: { backgroundColor: C.carte, borderRadius: 16, padding: 16, gap: 8 },
});
