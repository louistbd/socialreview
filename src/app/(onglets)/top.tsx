import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Podium } from '@/components/Podium';
import { Bouton, C, Ecran, Erreur, F, Groupe, Monogramme, NIVEAU_2, Puce, Section, Squelette, T, useMarge, useOrdi, virgule } from '@/components/ui';
import { QUALITES, ROLES, topDuMois, type LigneTop, type Role } from '@/lib/api';
import { estRole, ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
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
  const lieu = ville?.nom ?? 'Partout';

  const choix = ORDRE_ROLES.map((r) => (
    <View key={r} onLayout={(e) => { if (r === role) puces.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - marge), animated: false }); }}>
      <Puce titre={ROLES[r]} seule choisie={r === role} onPress={() => { if (r !== role) { setTop(null); router.setParams({ role: r }); } }} />
    </View>
  ));

  return (
    <Ecran plein titre="Top du mois" onRefresh={charger}
      sousTitre={
        <View style={{ gap: 12 }}>
          <Text style={[T.corps, { color: C.doux }]}>
            Les personnes les mieux notées, rôle par rôle. On repart de zéro chaque mois : il reste {JOURS} {JOURS > 1 ? 'jours' : 'jour'} en {MOIS}.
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
        </View>
      }>
      <Erreur texte={erreur} />

      <View style={{ backgroundColor: C.carte, borderRadius: 22, paddingTop: 16, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 24 }}>
          <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { flexGrow: 1, flexShrink: 1, flexBasis: 150 }]}>Podium des {PLURIEL_ROLE[role]}</Text>
          <PuceVille ville={ville} onChoix={(v) => { setTop(null); choisirVille(v); }} />
        </View>
        {top === null ? (
          <View accessible accessibilityRole="progressbar" accessibilityLabel="Chargement" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 16 }}>
            {[64, 92, 44].map((h) => <View key={h} style={{ flex: 1, alignItems: 'center', gap: 12 }}><Squelette h={56} l={56} rond={28} /><Squelette h={h} /></View>)}
          </View>
        ) : <View style={{ paddingHorizontal: 16 }}><Podium lignes={podium} /></View>}
      </View>

      {top && podium.length === 0 && !erreur && (
        <>
          <View style={{ gap: 6, marginTop: 8 }}>
            <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Les trois places sont à prendre</Text>
            <Text style={T.doux}>{lieu}, {MOIS} : personne n'est encore classé dans ce rôle.</Text>
          </View>
          <Entrer role={role} />
          <Bouton titre={session ? 'Aller à ma fiche' : 'Créer mon compte'} onPress={() => (session ? router.navigate('/moi') : router.push('/connexion?mode=inscription'))} />
          <Bouton titre="Noter quelqu'un" variante="secondaire" onPress={() => noter(undefined, role)} />
        </>
      )}

      {podium.length > 0 && (
        <>
          {meilleur?.texte && (
            <Pressable onPress={ouvrir(podium[0])} accessibilityRole="link" accessibilityLabel={`Avis sur ${nomDe(podium[0])} : ${meilleur.texte}. Signé ${meilleur.pseudo}`}
              style={({ pressed }) => [{ backgroundColor: C.accentFond, borderRadius: 20, padding: 18, gap: 8 }, pressed && { opacity: 0.7 }]}>
              <Text style={[T.label, { fontFamily: F.demi }]}>Ce qu'on dit de {nomDe(podium[0])}</Text>
              <Text style={T.corps} numberOfLines={4}>«&nbsp;{meilleur.texte}&nbsp;»</Text>
              <Text style={[T.doux, { color: C.texte }]}>Signé {meilleur.pseudo}</Text>
            </Pressable>
          )}
          {reste.length > 0 && <Groupe>{reste.map((l) => <Rang key={l.fiche_id} l={l} />)}</Groupe>}
          <Section titre="Pour y entrer" />
          <Entrer role={role} />
          {!ordi && <Bouton titre="Noter quelqu'un" icone="plus" onPress={() => noter(undefined, role)} />}
        </>
      )}
    </Ecran>
  );
}

// Les trois conditions, dans l'ordre où on les remplit.
function Entrer({ role }: { role: Role }) {
  const etapes: [string, string][] = [
    ['Récupère ta fiche', 'Cherche ton nom, puis touche «\u00a0C\'est toi\u00a0?\u00a0».'],
    ['Accepte d\'apparaître', 'Dans Moi, active «\u00a0Apparaître dans le top\u00a0». Sans ton accord, tu n\'apparais jamais dans le classement.'],
    ['Reçois 5 avis dans le mois', `De 5 personnes différentes, comme ${ROLES[role].toLowerCase()}. Les comptes de moins de 7 jours ne comptent pas.`],
  ];
  return (
    <>
      <Groupe>
        {etapes.map(([titre, detail], i) => (
          <View key={titre} style={{ flexDirection: 'row', gap: 14, padding: 16 }}>
            <Text style={{ width: 22, textAlign: 'center', fontFamily: F.demi, fontSize: 20, lineHeight: 24, color: C.accent }}>{i + 1}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[T.label, { fontFamily: F.demi }]}>{titre}</Text>
              <Text style={T.doux}>{detail}</Text>
            </View>
          </View>
        ))}
      </Groupe>
      <Text style={T.mention}>Le top d'une ville s'ouvre dès que 3 personnes y remplissent ces conditions. Il n'y a pas de classement des pires.</Text>
    </>
  );
}

const ouvrir = (l: LigneTop) => () => router.push(`/fiche/${l.fiche_id}`);
const label = (l: LigneTop) => `${l.rang}${l.rang === 1 ? 're' : 'e'} place : ${nomDe(l)}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`;

function Rang({ l }: { l: LigneTop }) {
  const nom = nomDe(l);
  return (
    <Pressable onPress={ouvrir(l)} accessibilityRole="link" accessibilityLabel={label(l)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, minHeight: 64 },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <Text style={{ width: 26, textAlign: 'center', fontFamily: F.demi, fontSize: 18, color: C.faible }}>{l.rang}</Text>
      <Monogramme nom={nom} taille={40} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={[T.label, { fontFamily: F.demi }]} numberOfLines={1}>{nom}</Text>
        <Text style={T.mention} numberOfLines={1}>{[`${l.nb} avis`, qualitesDe(l, 2)].filter(Boolean).join(', ')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Text style={{ fontFamily: F.demi, fontSize: 16, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={l.moyenne} taille={13} seule />
      </View>
    </Pressable>
  );
}
