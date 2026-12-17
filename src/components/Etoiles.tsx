import { Pressable, Text, View } from 'react-native';
import { C } from './ui';

// Lecture seule sans onChange (avec demi-étoile), sinon 5 étoiles cliquables.
export function Etoiles({ valeur, onChange, taille = 18 }: {
  valeur: number; onChange?: (n: number) => void; taille?: number;
}) {
  if (!onChange) {
    const pleines = Math.floor(valeur);
    const demi = valeur - pleines >= 0.5;
    return (
      <Text accessibilityLabel={`${valeur} sur 5`} style={{ color: C.etoile, fontSize: taille }}>
        {'★'.repeat(pleines)}{demi ? '½' : ''}
        <Text style={{ color: C.bord }}>{'★'.repeat(5 - pleines - (demi ? 1 : 0))}</Text>
      </Text>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="adjustable" accessibilityLabel={`Note : ${valeur} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} accessibilityRole="button" accessibilityLabel={`${n} étoile${n > 1 ? 's' : ''}`} hitSlop={6}>
          <Text style={{ fontSize: taille, color: n <= valeur ? C.etoile : C.bord }}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}
