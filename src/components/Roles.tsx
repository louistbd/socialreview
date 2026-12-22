import { Pressable, Text, View } from 'react-native';
import { ROLES, type Role } from '@/lib/api';
import { AIDE_ROLE, ORDRE_ROLES } from '@/lib/roles';
import { Icone, type NomIcone } from './Icone';
import { C, F, T, useOrdi } from './ui';

export const ICONE_ROLE: Record<Role, NomIcone> = {
  coloc: 'canape', proprio: 'cle', vendeur: 'etiquette', acheteur: 'sac', prestataire: 'outil', equipe: 'equipe',
};

// Les six rôles en tuiles : ce qu'on peut noter sur Avisé, d'un coup d'œil. Toucher une tuile commence l'avis.
export function TuilesRoles({ onChoix }: { onChoix: (r: Role) => void }) {
  const ordi = useOrdi();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {ORDRE_ROLES.map((r) => (
        <Pressable key={r} onPress={() => onChoix(r)} accessibilityRole="button" accessibilityLabel={`Noter : ${ROLES[r]}. ${AIDE_ROLE[r]}`}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            { flexGrow: 1, flexBasis: ordi ? '30%' : '45%', minHeight: 124, padding: 12, gap: 4, borderRadius: 18, backgroundColor: C.carte },
            (pressed || hovered) && { backgroundColor: C.haute }, pressed && { transform: [{ scale: 0.98 }] },
          ]}>
          <View style={{ marginBottom: 6 }}><Icone nom={ICONE_ROLE[r]} taille={26} couleur={C.accent} /></View>
          <Text style={[T.label, { fontFamily: F.demi, letterSpacing: -0.3 }]}>{ROLES[r]}</Text>
          <Text style={T.mention}>{AIDE_ROLE[r]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
