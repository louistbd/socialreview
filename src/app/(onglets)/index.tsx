import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import { Bouton, BoutonIcone, C, Ecran, Erreur, F, Monogramme, Section, Squelette, T, useOrdi, Vide, virgule } from '@/components/ui';
import { aLaUne, topDuMois, type AvisALaUne, type AvisV3, type LigneTop } from '@/lib/api';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { CONTACT } from '@/lib/textes';

const MOIS_COURANT = new Date().toLocaleDateString('fr-CA', { month: 'long' });

// « À la une » arrive à plat ; la carte d'avis attend la forme d'un avis.
const versAvis = (a: AvisALaUne): AvisV3 => ({
  id: a.id, note: a.note, texte: a.texte, relation: a.relation, qualites: a.qualites, created_at: a.created_at,
  visible_le: a.created_at, author_id: '', fiche_id: a.fiche_id, masque: false, auteur: { pseudo: a.pseudo },
  nb_utiles: 0, mon_utile: false, compte_recent: false,
});

export default function Accueil() {
  const { session } = useSession();
  const ordi = useOrdi();
  const etroit = useWindowDimensions().width < 360;
  const noter = useOuvrirNoter();
  const [ville, choisirVille] = useVilleAccueil();
  const [premier, setPremier] = useState<LigneTop | null | undefined>(undefined);
  const [une, setUne] = useState<AvisALaUne[] | null>(null);
  const [aSaFiche, setASaFiche] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const uid = session?.user.id;

  const charger = useCallback(async () => {
    if (ville === undefined) return;
    let e: Error | null = null;
    const garde = <T,>(p: Promise<T[]>) => p.catch((x) => { e = x; return [] as T[]; });
    const [t, u, f] = await Promise.all([
      garde(topDuMois(ville?.id)), garde(aLaUne(ville?.id)),
      uid ? supabase.from('fiches').select('id', { count: 'exact', head: true }).eq('owner_id', uid) : null,
    ]);
    setErreur(e ? messageErreur(e) : null);
    setPremier(t[0] ?? null);
    setUne(u);
    setASaFiche(!!f?.count);
  }, [ville, uid]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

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
        <Text style={[T.corps, { color: C.doux }]}>Des avis signés, écrits par des gens qui connaissent vraiment la personne.</Text>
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

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <Text accessibilityRole="header" style={T.section}>Ce mois-ci</Text>
        <PuceVille ville={ville} onChoix={(v) => { setPremier(undefined); setUne(null); choisirVille(v); }} />
      </View>
      {premier === undefined ? (
        <View style={{ backgroundColor: C.carte, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Squelette h={52} l={52} rond={26} /><View style={{ flex: 1, gap: 8 }}><Squelette h={14} l="40%" /><Squelette h={18} l="70%" /></View>
        </View>
      ) : premier ? (
        <Pressable onPress={() => router.navigate('/top')} accessibilityRole="link"
          accessibilityLabel={`N° 1 du mois : ${nomDe(premier)}, ${virgule(premier.moyenne)} sur 5. Voir tout le top`}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            { backgroundColor: C.carte, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' },
            (pressed || hovered) && { backgroundColor: C.haute },
          ]}>
          <Monogramme nom={nomDe(premier)} taille={52} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={[T.mention, { color: C.accent }]}>N° 1{premier.ville ? ` à ${premier.ville}` : ''}</Text>
            <Text style={[T.label, { fontFamily: F.demi, fontSize: 17 }]} numberOfLines={1}>{nomDe(premier)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[T.doux, { color: C.texte, fontFamily: F.demi }]}>{virgule(premier.moyenne)}</Text>
              <Etoiles valeur={premier.moyenne} taille={12} />
            </View>
          </View>
          <Text style={[T.doux, { color: C.accent, fontFamily: F.moyen }]}>Tout le top</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => router.navigate('/top')} accessibilityRole="link"
          style={({ pressed }) => [{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: C.carte }, pressed && { backgroundColor: C.haute }]}>
          <Icone nom="trophee" couleur={C.accent} />
          <Text style={[T.doux, { flex: 1 }]}>Le top de {MOIS_COURANT} se joue encore{ville ? ` à ${ville.nom}` : ''}. Voir comment y entrer.</Text>
          <Icone nom="chevron" taille={18} couleur={C.faible} />
        </Pressable>
      )}

      <Section titre="À la une" />
      <Text style={[T.doux, { marginTop: -8 }]}>Les bons avis récents, sur des personnes qui ont récupéré leur fiche.</Text>
      {une === null ? (
        <View style={{ gap: 12, paddingVertical: 8 }}><Squelette h={14} l="60%" /><Squelette h={14} l="90%" /><Squelette h={14} l="75%" /></View>
      ) : une.length === 0 ? (
        <Vide icone="utile" titre="Rien à la une pour l'instant" texte={`Dès qu'une personne${ville ? ` de ${ville.nom}` : ''} reçoit un avis de 4 étoiles ou plus, il apparaît ici.`} />
      ) : (
        <View>{une.map((a) => <AvisCard key={a.id} plat avis={versAvis(a)} fiche={{ id: a.fiche_id, nom: a.nom, insta: a.insta }} />)}</View>
      )}

      {!aSaFiche && (
        <View style={{ marginTop: 24, padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text accessibilityRole="header" style={T.section}>On parle de toi sur Avisé ?</Text>
          <Text style={[T.doux, { color: C.texte }]}>
            {uid ? 'Récupère ta fiche' : 'Crée un compte pour trouver ta fiche'} : tu verras chaque avis, tu pourras y répondre et en contester un si besoin.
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
