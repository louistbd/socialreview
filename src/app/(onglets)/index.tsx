import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import { Bouton, BoutonIcone, C, Ecran, Erreur, F, Groupe, Ligne, Monogramme, Section, Squelette, T, useMarge, useOrdi, Vide, virgule } from '@/components/ui';
import { aLaUne, topDuMois, type AvisALaUne, type AvisV3, type LigneTop, type Role } from '@/lib/api';
import { ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { CONTACT } from '@/lib/textes';

const MOIS_COURANT = new Date().toLocaleDateString('fr-CA', { month: 'long' });

const DEPARTS: { role: Role; titre: string; detail: string }[] = [
  { role: 'proprio', titre: 'Note ton proprio', detail: 'Répond-il vite ? Répare-t-il ce qui casse ?' },
  { role: 'coloc', titre: 'Note un coloc', detail: 'Le ménage, le calme, le loyer payé à temps.' },
  { role: 'vendeur', titre: 'Note un vendeur', detail: 'Marketplace, Kijiji : était-ce conforme ?' },
];

// « À la une » arrive à plat ; la carte d'avis attend la forme d'un avis.
const versAvis = (a: AvisALaUne): AvisV3 => ({
  id: a.id, note: a.note, texte: a.texte, role: a.role, relation: a.relation, qualites: a.qualites, created_at: a.created_at,
  visible_le: a.created_at, author_id: '', fiche_id: a.fiche_id, masque: false, auteur: { pseudo: a.pseudo },
  nb_utiles: 0, mon_utile: false, compte_recent: false,
});

export default function Accueil() {
  const { session } = useSession();
  const ordi = useOrdi();
  const { width } = useWindowDimensions();
  const etroit = width < 360;
  const marge = useMarge();
  const noter = useOuvrirNoter();
  const [ville, choisirVille] = useVilleAccueil();
  // Le n° 1 de chaque rôle ; les rôles qui ont un n° 1 passent devant.
  const [premiers, setPremiers] = useState<{ role: Role; l: LigneTop | null }[] | null>(null);
  const [une, setUne] = useState<AvisALaUne[] | null>(null);
  const [aSaFiche, setASaFiche] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const uid = session?.user.id;

  const charger = useCallback(async () => {
    if (ville === undefined) return;
    let e: Error | null = null;
    const garde = <T,>(p: Promise<T[]>) => p.catch((x) => { e = x; return [] as T[]; });
    const [t, u, f] = await Promise.all([
      Promise.all(ORDRE_ROLES.map((r) => garde(topDuMois(r, ville?.id)))), garde(aLaUne(ville?.id)),
      uid ? supabase.from('fiches').select('id', { count: 'exact', head: true }).eq('owner_id', uid) : null,
    ]);
    setErreur(e ? messageErreur(e) : null);
    const p = ORDRE_ROLES.map((role, i) => ({ role, l: t[i][0] ?? null }));
    setPremiers([...p.filter((x) => x.l), ...p.filter((x) => !x.l)]);
    setUne(u);
    setASaFiche(!!f?.count);
  }, [ville, uid]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  // Rien à montrer dans cette ville : trois départs concrets plutôt que des cadres vides. La ville se change dans Top.
  const desert = !!premiers && !!une && !une.length && premiers.every((p) => !p.l);

  return (
    <Ecran plein onRefresh={charger}>
      {!ordi && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <Logo taille={26} />
          <BoutonIcone nom="plus" label="Noter quelqu'un" onPress={() => noter()} fond />
        </View>
      )}

      <View style={{ gap: 10, paddingTop: ordi ? 0 : 12 }}>
        {/* Tirets insécables : « bouche-à-oreille » ne se coupe jamais. */}
        <Text accessibilityRole="header" style={[T.grand, etroit && { fontSize: 26, lineHeight: 32, letterSpacing: -0.6 }]}>{'Le bouche\u2011à\u2011oreille, signé.'}</Text>
        <Text style={[T.corps, { color: C.doux }]}>Avant de signer un bail, d'acheter ou d'engager quelqu'un, vois ce qu'en disent ceux qui l'ont croisé.</Text>
      </View>

      <Pressable onPress={() => router.navigate('/chercher')} accessibilityRole="search" accessibilityLabel="Chercher un nom ou un @"
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 18, borderRadius: 16, backgroundColor: C.carte, borderWidth: 1, borderColor: C.bord },
          (pressed || hovered) && { backgroundColor: C.haute },
        ]}>
        <Icone nom="chercher" couleur={C.doux} />
        <Text style={[T.corps, { color: C.doux }]}>Chercher un nom ou un @</Text>
      </Pressable>
      <Bouton titre="Noter quelqu'un" icone="plus" onPress={() => noter()} />

      <Erreur texte={erreur} />

      {desert ? (
        <>
          <Section titre="Par qui commencer ?" />
          <Groupe>
            {DEPARTS.map((d) => (
              <Ligne key={d.role} titre={d.titre} detail={d.detail} gauche={<Icone nom="plus" couleur={C.accent} />} onPress={() => noter(undefined, d.role)} />
            ))}
          </Groupe>
        </>
      ) : (<>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <Text accessibilityRole="header" style={T.section}>Ce mois-ci</Text>
        <PuceVille ville={ville} onChoix={(v) => { setPremiers(null); setUne(null); choisirVille(v); }} />
      </View>
      {premiers === null ? (
        <View style={{ backgroundColor: C.carte, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Squelette h={52} l={52} rond={26} /><View style={{ flex: 1, gap: 8 }}><Squelette h={14} l="40%" /><Squelette h={18} l="70%" /></View>
        </View>
      ) : (
        // Un top par rôle : on fait défiler les rôles du bout du doigt.
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={(ordi ? 300 : width * 0.78) + 12} decelerationRate="fast"
          accessibilityLabel="Le n° 1 de chaque rôle" style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingHorizontal: marge }}>
          {premiers.map(({ role, l }) => <CartePremier key={role} role={role} l={l} ville={ville?.nom} largeur={ordi ? 300 : width * 0.78} />)}
        </ScrollView>
      )}

      <Section titre="À la une" />
      <Text style={[T.doux, { marginTop: -8 }]}>Les bons avis récents, sur des personnes qui ont choisi d'apparaître dans le top.</Text>
      {une === null ? (
        <View style={{ gap: 12, paddingVertical: 8 }}><Squelette h={14} l="60%" /><Squelette h={14} l="90%" /><Squelette h={14} l="75%" /></View>
      ) : une.length === 0 ? (
        <Vide icone="utile" titre="Rien à la une pour l'instant" texte="Les bons avis des personnes qui ont rejoint le top apparaîtront ici." />
      ) : (
        <View>{une.map((a) => <AvisCard key={a.id} plat avis={versAvis(a)} fiche={{ id: a.fiche_id, nom: a.nom, insta: a.insta }} />)}</View>
      )}
      </>)}

      {!aSaFiche && (
        <View style={{ marginTop: 24, padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text accessibilityRole="header" style={T.section}>On parle de toi sur Avisé ?</Text>
          <Text style={[T.doux, { color: C.texte }]}>
            {uid ? 'Récupère ta fiche' : 'Crée un compte pour trouver ta fiche'} : tu verras chaque avis, tu pourras y répondre, en contester un ou la faire retirer.
          </Text>
          {/* Sans compte, les fiches non récupérées sont invisibles : on passe d'abord par l'inscription. */}
          <Bouton titre={uid ? 'Récupérer ma fiche' : 'Créer mon compte'} variante="secondaire"
            onPress={() => (uid ? router.navigate('/chercher') : router.push('/connexion?mode=inscription'))} />
        </View>
      )}

      {/* Sans compte, la voie pour faire retirer une fiche (Juridique, risques-v3 n° 19). */}
      {!uid && (
        <Text style={[T.mention, { textAlign: 'center', marginTop: 16 }]} selectable>
          Une fiche te concerne ? Écris-nous : {CONTACT}
        </Text>
      )}
    </Ecran>
  );
}

// Le n° 1 d'un rôle, ou l'invitation quand son top se joue encore. Mène au top de ce rôle.
function CartePremier({ role, l, ville, largeur }: { role: Role; l: LigneTop | null; ville?: string; largeur: number }) {
  return (
    <Pressable onPress={() => router.navigate(`/top?role=${role}`)} accessibilityRole="link"
      accessibilityLabel={l ? `Top ${PLURIEL_ROLE[role]} : n° 1, ${nomDe(l)}, ${virgule(l.moyenne)} sur 5. Voir tout le top` : `Top ${PLURIEL_ROLE[role]} : se joue encore. Voir comment y entrer`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { width: largeur, minHeight: 112, backgroundColor: C.carte, borderRadius: 20, padding: 16, gap: 10 },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <Text style={[T.mention, { color: C.accent, fontFamily: F.moyen }]}>Top {PLURIEL_ROLE[role]}{ville ? ` · ${ville}` : ''}</Text>
      {l ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Monogramme nom={nomDe(l)} taille={44} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={[T.label, { fontFamily: F.demi, fontSize: 17 }]} numberOfLines={1}>{nomDe(l)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[T.doux, { color: C.texte, fontFamily: F.demi }]}>{virgule(l.moyenne)}</Text>
              <Etoiles valeur={l.moyenne} taille={12} />
              <Text style={T.mention}>{l.nb} avis</Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Icone nom="trophee" couleur={C.faible} />
          <Text style={[T.doux, { flex: 1 }]}>Le top des {PLURIEL_ROLE[role]} de {MOIS_COURANT} se joue encore. Voir comment y entrer.</Text>
        </View>
      )}
    </Pressable>
  );
}
