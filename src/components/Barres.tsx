import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/lib/useSession';
import { haptique } from '@/lib/haptique';
import { Avatar } from './Avatar';
import { EtiquetteEssai } from './Essai';
import { Icone, type NomIcone } from './Icone';
import { Logo } from './Logo';
import { C, F, T, useLargeurBarre } from './ui';
import { nbCourt, useNouveauxAvis } from './useNouveauxAvis';

// Les quatre écrans, et « Noter » au milieu, qui ouvre une feuille. Téléphone : en bas, des icônes seules. Tablette : à gauche,
// des icônes seules. Ordinateur : à gauche, avec les mots. Le nom est toujours là pour les lecteurs d'écran.
type Entree = { chemin: '/' | '/chercher' | '/top' | '/moi' | null; titre: string; icone: NomIcone };
const ENTREES: Entree[] = [
  { chemin: '/', titre: 'Accueil', icone: 'accueil' },
  { chemin: '/chercher', titre: 'Chercher', icone: 'chercher' },
  { chemin: null, titre: "Noter quelqu'un", icone: 'creer' },
  { chemin: '/top', titre: 'Top', icone: 'trophee' },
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

const actif = (chemin: string, e: Entree) => (e.chemin === '/' ? chemin === '/' : !!e.chemin && chemin.startsWith(e.chemin));

function Item({ e, mots, lateral }: { e: Entree; mots?: boolean; lateral?: boolean }) {
  const chemin = usePathname();
  const noter = useOuvrirNoter();
  const { profil } = useSession();
  const on = actif(chemin, e);
  const nouveaux = useNouveauxAvis(e.chemin === '/moi');
  const pseudo = e.chemin === '/moi' && profil?.pseudo;
  const role = !e.chemin ? 'button' : lateral ? 'link' : 'tab';
  return (
    <Pressable
      onPress={() => { if (!e.chemin) noter(); else if (!on) { haptique.choix(); router.navigate(e.chemin); } }}
      accessibilityRole={role} accessibilityState={{ selected: on }}
      {...((role === 'link' ? { 'aria-current': on ? 'page' : undefined } : role === 'tab' ? { 'aria-selected': on } : {}) as object)}
      accessibilityLabel={nouveaux ? `${e.titre}, ${nouveaux} ${nouveaux > 1 ? 'nouveaux' : 'nouvel'} avis` : e.titre}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [lateral ? s.itemLateral : s.item, lateral && !mots && { justifyContent: 'center', paddingHorizontal: 0 },
        lateral && hovered && { backgroundColor: C.haute }, pressed && { opacity: 0.6 }]}>
      <View>
        {pseudo ? <View style={[s.anneau, on && { borderColor: C.texte }]}><Avatar nom={pseudo} taille={26} /></View> : <Icone nom={e.icone} taille={27} couleur={C.texte} plein={on} />}
        {nouveaux > 0 && <Pastille nb={nouveaux} style={s.pastilleOnglet} />}
      </View>
      {mots && <Text style={[T.corps, on && { fontFamily: F.demi }]}>{e.titre}</Text>}
    </Pressable>
  );
}

const Pastille = ({ nb, style }: { nb: number; style: ViewStyle }) => (
  <View style={[s.pastille, style]}><Text allowFontScaling={false} style={s.pastilleTexte}>{nbCourt(nb)}</Text></View>
);

// Le bas du téléphone (web ; sur iOS et Android, ce sont les onglets natifs).
export function BarreOnglets() {
  const { bottom } = useSafeAreaInsets();
  if (useLargeurBarre()) return null;
  return (
    <View accessibilityRole="tablist" style={[s.barre, { paddingBottom: bottom }]}>
      {ENTREES.map((e) => <Item key={e.titre} e={e} />)}
    </View>
  );
}

// Tablette et ordinateur : la même barre, à gauche, sur tous les écrans.
export function BarreLaterale() {
  const largeur = useLargeurBarre();
  const mots = largeur > 100;
  return (
    <View accessibilityRole="navigation" style={[s.laterale, { width: largeur, paddingHorizontal: mots ? 12 : 10 }]}>
      <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" accessibilityLabel="Avisé, accueil"
        style={[{ minHeight: 48, justifyContent: 'center', marginBottom: 20, paddingHorizontal: mots ? 12 : 0 }, !mots && { alignItems: 'center' }]}>
        <Logo taille={mots ? 28 : 32} variante={mots ? 'complet' : 'symbole'} />
        {mots && <View style={{ marginTop: 4 }}><EtiquetteEssai /></View>}
      </Pressable>
      {ENTREES.map((e) => <Item key={e.titre} e={e} lateral mots={mots} />)}
    </View>
  );
}

const s = StyleSheet.create({
  pastille: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.pastille, alignItems: 'center', justifyContent: 'center' },
  pastilleOnglet: { position: 'absolute', top: -7, left: 16, borderWidth: 2, borderColor: C.fond },
  pastilleTexte: { fontFamily: F.demi, fontSize: 12, lineHeight: 16, color: '#FFFFFF' },
  anneau: { borderRadius: 16, borderWidth: 2, borderColor: 'transparent', margin: -1.5 },
  barre: { flexDirection: 'row', justifyContent: 'center', backgroundColor: C.fond, borderTopWidth: 1, borderTopColor: C.bord },
  item: { flex: 1, maxWidth: 140, alignItems: 'center', justifyContent: 'center', minHeight: 52 },
  laterale: { paddingTop: 24, borderRightWidth: 1, borderRightColor: C.bord, backgroundColor: C.fond, gap: 4 },
  itemLateral: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52, paddingHorizontal: 12, borderRadius: 10 },
});
