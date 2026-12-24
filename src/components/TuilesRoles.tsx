import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { ROLES, type Role } from '@/lib/api';
import { COULEUR_ROLE } from '@/lib/avatar';
import { haptique } from '@/lib/haptique';
import { ORDRE_ROLES, PHRASE_ROLE, QUESTION_ROLE } from '@/lib/roles';
import { Icone } from './Icone';
import { C, T, useOrdi } from './ui';

// Les six rôles en tuiles : il y a toujours quelque chose à toucher, même quand personne n'a encore été noté.
// `noter` : la phrase dit comment on a connu la personne. Sans, elle dit ce qu'on apprend en lisant les avis.
// `haut` : la grille est le sujet de l'écran ; ses tuiles grandissent avec le téléphone.
export function TuilesRoles({ onRole, noter, choisi, label, haut }: { onRole: (r: Role) => void; noter?: boolean; choisi?: Role | null; label: string; haut?: boolean }) {
  const ordi = useOrdi();
  const { height } = useWindowDimensions();
  const mini = haut ? Math.max(104, Math.min(ordi ? 170 : 160, Math.round((height - 290) / 3))) : 92;
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {ORDRE_ROLES.map((r) => {
        const phrase = noter ? PHRASE_ROLE[r] : QUESTION_ROLE[r], on = choisi === r;
        return (
          <Pressable key={r} onPress={() => { haptique.choix(); onRole(r); }} accessibilityRole="button" accessibilityLabel={`${ROLES[r]}. ${phrase}`}
            {...(choisi !== undefined && ({ accessibilityState: { selected: on }, 'aria-pressed': on } as object))}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              { flexGrow: 1, flexBasis: ordi ? '31%' : '47%', minHeight: mini, padding: 9, gap: 8, borderRadius: 12, justifyContent: 'space-between', backgroundColor: COULEUR_ROLE[r] },
              { borderWidth: 3, borderColor: on ? C.texte : 'transparent' }, hovered && { opacity: 0.9 }, pressed && { opacity: 0.6 },
            ]}>
            {on && <View style={{ position: 'absolute', top: 7, right: 7 }}><Icone nom="coche" taille={22} couleur="#FFFFFF" /></View>}
            <Text style={[T.section, { color: '#FFFFFF' }]}>{ROLES[r]}</Text>
            <Text style={[T.mention, { color: '#FFFFFF' }]}>{phrase}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Une place libre du top : on voit la forme du classement avant qu'il se remplisse.
export const PlaceLibre = ({ rang }: { rang: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, minHeight: 68 }}>
    <Text style={[T.section, { width: 24, textAlign: 'center', color: C.faible }]}>{rang}</Text>
    <View style={{ width: 54, alignItems: 'center' }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.haute }} /></View>
    <Text style={[T.label, { color: C.faible }]}>Place à prendre</Text>
  </View>
);
