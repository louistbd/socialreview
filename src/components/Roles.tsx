import { Pressable, Text, View } from 'react-native';
import { ROLES, type Role } from '@/lib/api';
import { ORDRE_ROLES, PHRASE_ROLE } from '@/lib/roles';
import { Objet } from './Objets';
import { C, F, T, useOrdi } from './ui';

// Les six rôles, chacun avec son objet : ce qu'on peut noter sur Avisé, d'un coup d'œil. En toucher un commence l'avis.
export function TuilesRoles({ onChoix }: { onChoix: (r: Role) => void }) {
  const ordi = useOrdi();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6, marginHorizontal: -5 }}>
      {ORDRE_ROLES.map((r) => (
        <Pressable key={r} onPress={() => onChoix(r)} accessibilityRole="button" accessibilityLabel={`Noter : ${ROLES[r]}. ${PHRASE_ROLE[r]}`}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            { width: ordi ? '16.66%' : '33.33%', alignItems: 'center', gap: 6, padding: 5, borderRadius: 14 },
            hovered && { backgroundColor: C.haute }, pressed && { transform: [{ scale: 0.96 }] },
          ]}>
          <Objet role={r} />
          <Text style={[T.label, { fontFamily: F.demi, paddingBottom: 6 }]}>{ROLES[r]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
