import { Pressable, Text, View } from 'react-native';
import { C } from './ui';

// Une étoile remplie à `part` (0 à 1) : une étoile grise, et par-dessus une étoile dorée coupée à la bonne largeur.
function Etoile({ part, taille }: { part: number; taille: number }) {
  const glyphe = { fontSize: taille, lineHeight: taille * 1.15, width: taille, textAlign: 'center' as const };
  return (
    <View style={{ width: taille }}>
      <Text style={[glyphe, { color: C.etoileVide }]}>★</Text>
      <View style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: taille * part, overflow: 'hidden' }}>
        <Text style={[glyphe, { color: C.etoile }]}>★</Text>
      </View>
    </View>
  );
}

const virgule = (n: number) => String(n).replace('.', ',');

// Lecture seule sans onChange (remplissage exact : 4,6 remplit 60 % de la 5e étoile).
// Avec onChange : étoiles entières, ou demi-étoiles avec `demi` (moitié gauche = n − 0,5).
export function Etoiles({ valeur, onChange, taille = 18, demi }: {
  valeur: number; onChange?: (n: number) => void; taille?: number; demi?: boolean;
}) {
  const etoiles = [1, 2, 3, 4, 5].map((n) => <Etoile key={n} part={Math.max(0, Math.min(1, valeur - n + 1))} taille={taille} />);
  if (!onChange) {
    return (
      <View accessible accessibilityLabel={`${virgule(valeur)} sur 5`} style={{ flexDirection: 'row', gap: taille / 8 }}>
        {etoiles}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: taille / 6 }} accessibilityLabel={`Note : ${virgule(valeur)} sur 5`}>
      {etoiles.map((e, i) => {
        const n = i + 1;
        const zones = demi ? [n - 0.5, n] : [n];
        return (
          <View key={n}>
            {e}
            <View style={{ position: 'absolute', inset: 0, flexDirection: 'row' }}>
              {zones.map((v) => (
                <Pressable key={v} onPress={() => onChange(v)} style={{ flex: 1 }} hitSlop={4}
                  accessibilityRole="button" accessibilityLabel={`${virgule(v)} étoile${v >= 2 ? 's' : ''}`}
                  accessibilityState={{ selected: v === valeur }} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
