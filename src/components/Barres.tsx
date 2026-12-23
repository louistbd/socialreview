import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/lib/useSession';
import { haptique } from '@/lib/haptique';
import { EtiquetteEssai } from './Essai';
import { Icone, type NomIcone } from './Icone';
import { Logo } from './Logo';
import { Bouton, C, F, useOrdi } from './ui';
import { Trombine } from './Visage';
import { nbCourt, useNouveauxAvis } from './useNouveauxAvis';

type Onglet = { chemin: '/' | '/top' | '/chercher' | '/moi'; titre: string; icone: NomIcone };
const ONGLETS: Onglet[] = [
  { chemin: '/', titre: 'Accueil', icone: 'accueil' },
  { chemin: '/top', titre: 'Top', icone: 'trophee' },
  { chemin: '/chercher', titre: 'Chercher', icone: 'chercher' },
  { chemin: '/moi', titre: 'Moi', icone: 'moi' },
];

// Noter ouvre la feuille ; sans compte, on passe d'abord par la connexion.
export function useOuvrirNoter() {
  const { session } = useSession();
  return (fiche?: string, role?: string) => {
    haptique.leger();
    const q = [fiche && `fiche=${fiche}`, role && `role=${role}`].filter(Boolean).join('&');
    const chemin = `/noter${q ? `?${q}` : ''}` as const;
    router.push(session ? chemin : `/connexion?suite=${encodeURIComponent(chemin)}`);
  };
}

const actif = (chemin: string, o: Onglet) => (o.chemin === '/' ? chemin === '/' : chemin.startsWith(o.chemin));

function Item({ o, chemin, lateral, nouveaux = 0, pseudo }: { o: Onglet; chemin: string; lateral?: boolean; nouveaux?: number; pseudo?: string }) {
  const on = actif(chemin, o);
  const couleur = on ? C.texte : C.doux;
  return (
    <Pressable
      onPress={() => { if (!on) { haptique.choix(); router.navigate(o.chemin); } }}
      accessibilityRole={lateral ? 'link' : 'tab'} accessibilityState={{ selected: on }}
      {...((lateral ? { 'aria-current': on ? 'page' : undefined } : { 'aria-selected': on }) as object)} accessibilityLabel={nouveaux ? `${o.titre}, ${nouveaux} ${nouveaux > 1 ? 'nouveaux' : 'nouvel'} avis` : o.titre}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [pressed && { opacity: 0.7 }, lateral ? s.itemLateral : s.item, lateral && (on || hovered) && { backgroundColor: C.haute }]}>
      <View>
        {pseudo ? <Trombine nom={pseudo} taille={26} /> : <Icone nom={o.icone} taille={26} couleur={couleur} plein={on} />}
        {nouveaux > 0 && !lateral && <Pastille nb={nouveaux} style={s.pastilleOnglet} />}
      </View>
      <Text style={[lateral ? s.texteLateral : s.texte, { color: couleur, fontFamily: on ? F.demi : F.moyen }]}>{o.titre}</Text>
      {nouveaux > 0 && lateral && <Pastille nb={nouveaux} style={{ marginLeft: 'auto' }} />}
    </Pressable>
  );
}

const Pastille = ({ nb, style }: { nb: number; style: ViewStyle }) => (
  <View style={[s.pastille, style]}><Text style={s.pastilleTexte}>{nbCourt(nb)}</Text></View>
);

// Les onglets du bas (web sur téléphone ; sur iOS et Android, ce sont les onglets natifs).
export function BarreOnglets() {
  const chemin = usePathname();
  const { bottom } = useSafeAreaInsets();
  const nouveaux = useNouveauxAvis();
  const ordi = useOrdi();
  const { profil } = useSession();
  if (ordi) return null;
  return (
    <View accessibilityRole="tablist" style={[s.barre, { paddingBottom: Math.max(bottom, 6) }]}>
      {ONGLETS.map((o) => <Item key={o.chemin} o={o} chemin={chemin} {...(o.chemin === '/moi' && { nouveaux, pseudo: profil?.pseudo })} />)}
    </View>
  );
}

// Sur ordinateur : une barre latérale fixe, visible sur tous les écrans.
export function BarreLaterale() {
  const chemin = usePathname();
  const noter = useOuvrirNoter();
  const nouveaux = useNouveauxAvis();
  const { profil } = useSession();
  return (
    <View accessibilityRole="navigation" style={s.laterale}>
      <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" accessibilityLabel="Avisé, accueil" style={{ paddingHorizontal: 12, paddingVertical: 8, marginBottom: 20 }}>
        <Logo taille={26} />
        <View style={{ marginTop: 4 }}><EtiquetteEssai /></View>
      </Pressable>
      {ONGLETS.map((o) => <Item key={o.chemin} o={o} chemin={chemin} lateral {...(o.chemin === '/moi' && { nouveaux, pseudo: profil?.pseudo })} />)}
      <View style={{ marginTop: 20 }}>
        <Bouton titre="Noter quelqu'un" onPress={() => noter()} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  pastille: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.jaune, alignItems: 'center', justifyContent: 'center' },
  pastilleOnglet: { position: 'absolute', top: -6, left: 15, borderWidth: 2, borderColor: C.barre },
  pastilleTexte: { fontFamily: F.demi, fontSize: 12, lineHeight: 16, color: C.surJaune },
  barre: {
    flexDirection: 'row', backgroundColor: C.barre, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: C.bord,
    paddingTop: 6, justifyContent: 'center',
  },
  item: { flex: 1, maxWidth: 140, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 52 },
  texte: { fontSize: 11, lineHeight: 14, letterSpacing: 0.1 },
  laterale: { width: 248, paddingHorizontal: 16, paddingTop: 32, borderRightWidth: 1, borderRightColor: C.bord, backgroundColor: C.fond, gap: 4 },
  itemLateral: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingHorizontal: 12, borderRadius: 8 },
  texteLateral: { fontSize: 17, lineHeight: 22 },
});
