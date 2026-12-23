import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Podium } from '@/components/Podium';
import { Bouton, C, Ecran, Erreur, F, Groupe, Puce, Section, T, useMarge, useOrdi, virgule, LARGEUR_BARRE } from '@/components/ui';
import { Portrait, Trombine } from '@/components/Visage';
import { QUALITES, ROLES, topDuMois, type LigneTop } from '@/lib/api';
import { COMME_ROLE, estRole, ORDRE_ROLES } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

const qualitesDe = (l: LigneTop, n = 3) => l.qualites.slice(0, n).map((q) => QUALITES[q].toLowerCase()).join(', ');

export default function Top() {
  // Le top du mois suit l'heure de Montréal (la base) : à Paris, il ne change de mois qu'au matin du 1er.
  const maintenant = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
  const MOIS = maintenant.toLocaleDateString('fr-CA', { month: 'long' });
  // Aujourd'hui compris. En jours de calendrier : le jour du changement d'heure n'a pas 24 h.
  const JOURS = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0).getDate() - maintenant.getDate() + 1;
  const noter = useOuvrirNoter();
  const { session } = useSession();
  const marge = useMarge();
  const ordi = useOrdi();
  // Le rôle est dans l'adresse (/top?role=vendeur) : l'accueil y mène directement.
  const params = useLocalSearchParams<{ role?: string }>();
  const role = estRole(params.role) ? params.role : 'coloc';
  const [ville, choisirVille] = useVilleAccueil();
  // Venu de l'accueil avec un rôle du bout de la liste : la puce choisie doit être visible.
  const puces = useRef<ScrollViewInstance>(null);
  const [top, setTop] = useState<LigneTop[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (ville === undefined) return;
    try { setTop(await topDuMois(role, ville?.id)); setErreur(null); } catch (e) { setTop([]); setErreur(messageErreur(e as Error)); }
  }, [ville, role]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const podium = (top ?? []).slice(0, 3);
  const reste = (top ?? []).slice(3);
  const meilleur = podium[0]?.meilleur_avis;

  const choix = ORDRE_ROLES.map((r) => (
    <View key={r} onLayout={(e) => { if (r === role) puces.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - marge), animated: false }); }}>
      <Puce titre={ROLES[r]} seule choisie={r === role} onPress={() => { if (r !== role) { setTop(null); router.setParams({ role: r }); } }} />
    </View>
  ));

  const { width } = useWindowDimensions();
  const largeur = Math.min(ordi ? width - LARGEUR_BARRE : width, 600 + 2 * marge) - 2 * marge;
  const bandeau = (
    <View style={{ gap: 14 }}>
      <Text style={[T.corps, { color: C.surJaune }]}>
        Les mieux notés de la ville. Il reste {JOURS} {JOURS > 1 ? 'jours' : 'jour'} en {MOIS}, après on repart à zéro.
      </Text>
      {ordi ? (
        // À la souris, une liste qui défile de côté est pénible : tout tient sur deux lignes.
        <View accessibilityRole="radiogroup" accessibilityLabel="Rôle du top" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{choix}</View>
      ) : (
        <ScrollView ref={puces} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="Rôle du top"
          style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: marge }}>
          {choix}
        </ScrollView>
      )}
      <PuceVille ville={ville} onChoix={(v) => { setTop(null); choisirVille(v); }} />
      {/* Les marches se posent sur le bord du jaune. */}
      <View style={{ marginBottom: -24, minHeight: 270, justifyContent: 'flex-end' }}>
        {top === null ? <View accessible accessibilityRole="progressbar" accessibilityLabel="Chargement" /> : <Podium key={`${role} ${ville?.id}`} lignes={podium} largeur={largeur} />}
      </View>
    </View>
  );

  return (
    <Ecran plein titre="Top du mois" onRefresh={charger} bandeau={bandeau}>
      <Erreur texte={erreur} />

      {top && podium.length === 0 && !erreur && (
        <>
          <Section premiere titre="Les trois places sont libres" />
          <Text style={T.corps}>Personne n'est encore classé {COMME_ROLE[role]} {ville ? `à ${ville.nom}` : ''} en {MOIS}. Voilà comment y entrer.</Text>
          <Entrer />
          <Bouton titre={session ? 'Aller à ma fiche' : 'Créer mon compte'} onPress={() => (session ? router.navigate('/moi') : router.push('/connexion?mode=inscription'))} />
          <Bouton titre="Noter quelqu'un" variante="secondaire" onPress={() => noter(undefined, role)} />
        </>
      )}

      {podium.length > 0 && (
        <>
          {meilleur?.texte && (
            <Pressable onPress={ouvrir(podium[0])} accessibilityRole="link" accessibilityLabel={`Avis sur ${nomDe(podium[0])} : ${meilleur.texte}. Signé ${meilleur.pseudo}`}
              style={({ pressed }) => [{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }, pressed && { opacity: 0.7 }]}>
              <Portrait nom={nomDe(podium[0])} largeur={72} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[T.corps, { fontSize: 19, lineHeight: 26 }]} numberOfLines={5}>«&nbsp;{meilleur.texte}&nbsp;»</Text>
                <Text style={T.doux}>{meilleur.pseudo}, à propos de {nomDe(podium[0])}</Text>
              </View>
            </Pressable>
          )}
          {reste.length > 0 && <Groupe>{reste.map((l) => <Rang key={l.fiche_id} l={l} />)}</Groupe>}
          <Section titre="Pour y entrer" />
          <Entrer />
          {!ordi && <Bouton titre="Noter quelqu'un" onPress={() => noter(undefined, role)} />}
        </>
      )}
    </Ecran>
  );
}

// Les trois conditions, dans l'ordre où on les remplit.
function Entrer() {
  const etapes: [string, string][] = [
    ['Récupère ta fiche', 'Cherche ton nom, puis touche «\u00a0C\'est toi\u00a0?\u00a0».'],
    ['Dis oui au top', 'Dans Moi, active «\u00a0Apparaître dans le top\u00a0». Sans ça, tu n\'es jamais classé.'],
    ['Reçois 5 avis dans le mois', 'De 5 personnes différentes, pour le même rôle. Les comptes de moins de 7 jours ne comptent pas.'],
  ];
  return (
    <>
      <View style={{ gap: 16 }}>
        {etapes.map(([titre, detail], i) => (
          <View key={titre} style={{ flexDirection: 'row', gap: 16 }}>
            <Text style={{ width: 24, textAlign: 'center', fontFamily: F.gros, fontSize: 38, lineHeight: 40, color: C.texte }}>{i + 1}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[T.corps, { fontFamily: F.demi }]}>{titre}</Text>
              <Text style={T.doux}>{detail}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text style={T.doux}>Il faut 3 personnes classées pour ouvrir le top d'une ville. Et il n'y a pas de classement des pires.</Text>
    </>
  );
}

const ouvrir = (l: LigneTop) => () => router.push(`/fiche/${l.fiche_id}`);
const label = (l: LigneTop) => `${l.rang}e place : ${nomDe(l)}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`;

function Rang({ l }: { l: LigneTop }) {
  const nom = nomDe(l);
  return (
    <Pressable onPress={ouvrir(l)} accessibilityRole="link" accessibilityLabel={label(l)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8, marginHorizontal: -8, paddingVertical: 10, minHeight: 64, borderRadius: 8 },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <Text style={{ width: 26, textAlign: 'center', fontFamily: F.gros, fontSize: 24, color: C.texte }}>{l.rang}</Text>
      <Trombine nom={nom} taille={44} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={[T.label, { fontFamily: F.demi }]} numberOfLines={1}>{nom}</Text>
        <Text style={T.mention} numberOfLines={1}>{[`${l.nb} avis`, qualitesDe(l, 2)].filter(Boolean).join(', ')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Text style={{ fontFamily: F.gros, fontSize: 24, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={l.moyenne} taille={16} seule />
      </View>
    </Pressable>
  );
}
