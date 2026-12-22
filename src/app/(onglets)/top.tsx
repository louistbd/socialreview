import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { BoutonIcone, C, Ecran, Erreur, F, Groupe, Monogramme, Puce, Squelette, SqueletteLigne, T, Vide, virgule } from '@/components/ui';
import { QUALITES, ROLES, topDuMois, type LigneTop } from '@/lib/api';
import { estRole, ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { nomDe } from '@/lib/types';

const MOIS_COURANT = new Date().toLocaleDateString('fr-CA', { month: 'long' });

const maintenant = new Date();
const MOIS = maintenant.toLocaleDateString('fr-CA', { month: 'long' });
const prochain = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 1);
const JOURS = Math.ceil((prochain.getTime() - maintenant.getTime()) / 86400000);
const PROCHAIN = prochain.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
const qualitesDe = (l: LigneTop, n = 3) => l.qualites.slice(0, n).map((q) => QUALITES[q].toLowerCase()).join(', ');

export default function Top() {
  const noter = useOuvrirNoter();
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

  const [premier, deux, trois, ...reste] = top ?? [];

  return (
    <Ecran plein titre="Top du mois" onRefresh={charger}
      droite={<BoutonIcone nom="plus" label="Noter quelqu'un" onPress={() => noter()} fond />}
      sousTitre={
        <View style={{ gap: 12, marginTop: 4 }}>
          <ScrollView ref={puces} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="Rôle du top"
            style={{ marginHorizontal: -4, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}>
            {ORDRE_ROLES.map((r) => (
              <View key={r} onLayout={(e) => { if (r === role) puces.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 24), animated: false }); }}>
                <Puce titre={ROLES[r]} seule choisie={r === role} onPress={() => { if (r !== role) { setTop(null); router.setParams({ role: r }); } }} />
              </View>
            ))}
          </ScrollView>
          <PuceVille ville={ville} onChoix={(v) => { setTop(null); choisirVille(v); }} />
          <Text style={T.doux}>
            Les personnes les mieux notées dans ce rôle en {MOIS}. Palmarès figé le {PROCHAIN}, dans {JOURS} {JOURS > 1 ? 'jours' : 'jour'}.
          </Text>
        </View>
      }>
      <Erreur texte={erreur} />
      <Text accessibilityRole="header" style={T.section}>Top {PLURIEL_ROLE[role]} · {ville?.nom ?? 'Monde'}</Text>

      {top === null ? (
        <>
          <View style={{ backgroundColor: C.carte, borderRadius: 22, padding: 20, gap: 14, alignItems: 'center' }}>
            <Squelette h={72} l={72} rond={36} /><Squelette h={24} l="50%" /><Squelette h={40} l="30%" />
          </View>
          <Groupe>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Groupe>
        </>
      ) : !premier ? (
        <Vide icone="trophee" titre={`Le top des ${PLURIEL_ROLE[role]} de ${MOIS_COURANT} se joue encore`}
          texte={`Pour y entrer : récupère ta fiche, active « Apparaître dans le top » dans Moi, et reçois au moins 5 avis comme ${ROLES[role].toLowerCase()}, de 5 personnes différentes, dans le mois. Il n'y a pas de classement des pires.`}
          action="Noter quelqu'un" onAction={() => noter()} />
      ) : (
        <>
          <Premier l={premier} />
          {deux && (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Podium l={deux} />
              {trois ? <Podium l={trois} /> : <View style={{ flex: 1 }} />}
            </View>
          )}
          {reste.length > 0 && <Groupe>{reste.map((l) => <Rang key={l.fiche_id} l={l} />)}</Groupe>}
          <Text style={[T.mention, { textAlign: 'center' }]}>Seules les personnes qui l'ont accepté apparaissent ici.</Text>
        </>
      )}
    </Ecran>
  );
}

const ouvrir = (l: LigneTop) => () => router.push(`/fiche/${l.fiche_id}`);
const label = (l: LigneTop) => `${l.rang}${l.rang === 1 ? 're' : 'e'} place : ${nomDe(l)}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`;

// Le n°1 : grande carte, sa note, ses qualités et son meilleur avis.
function Premier({ l }: { l: LigneTop }) {
  const nom = nomDe(l);
  return (
    <Pressable onPress={ouvrir(l)} accessibilityRole="link" accessibilityLabel={label(l)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { backgroundColor: C.carte, borderRadius: 22, padding: 20, gap: 14, borderWidth: 1, borderColor: C.accentFond },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icone nom="trophee" taille={18} couleur={C.accent} plein />
        <Text style={[T.label, { color: C.accent }]}>N° 1{l.ville ? ` à ${l.ville}` : ''}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Monogramme nom={nom} taille={72} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={T.titre} numberOfLines={2}>{nom}</Text>
          {l.nom && l.insta && <Text style={T.doux} numberOfLines={1}>@{l.insta}</Text>}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: F.demi, fontSize: 44, lineHeight: 50, letterSpacing: -1.5, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <View style={{ gap: 4 }}>
          <Etoiles valeur={l.moyenne} taille={18} />
          <Text style={T.doux}>{l.nb} avis ce mois-ci</Text>
        </View>
      </View>
      {l.qualites.length > 0 && <Text style={[T.doux, { color: C.texte }]}>{qualitesDe(l)}</Text>}
      {l.meilleur_avis?.texte && (
        <View style={{ borderLeftWidth: 2, borderLeftColor: C.accent, paddingLeft: 12, gap: 4 }}>
          <Text style={T.corps} numberOfLines={3}>« {l.meilleur_avis.texte} »</Text>
          <Text style={T.mention}>{l.meilleur_avis.pseudo}, {ROLES[l.meilleur_avis.role].toLowerCase()}</Text>
        </View>
      )}
    </Pressable>
  );
}

function Podium({ l }: { l: LigneTop }) {
  const nom = nomDe(l);
  return (
    <Pressable onPress={ouvrir(l)} accessibilityRole="link" accessibilityLabel={label(l)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { flex: 1, backgroundColor: C.carte, borderRadius: 20, padding: 16, gap: 10, alignItems: 'center' },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <Text style={{ fontFamily: F.demi, fontSize: 22, color: C.doux }}>{l.rang}</Text>
      <Monogramme nom={nom} taille={52} />
      <Text style={[T.label, { fontFamily: F.demi, textAlign: 'center' }]} numberOfLines={2}>{nom}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontFamily: F.demi, fontSize: 17, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={l.moyenne} taille={11} />
      </View>
      <Text style={[T.mention, { textAlign: 'center' }]} numberOfLines={1}>{l.nb} avis</Text>
    </Pressable>
  );
}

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
      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <Text style={{ fontFamily: F.demi, fontSize: 16, color: C.texte }}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={l.moyenne} taille={10} />
      </View>
    </Pressable>
  );
}
