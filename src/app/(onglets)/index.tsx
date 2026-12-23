import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { DemanderAvis } from '@/components/DemanderAvis';
import { ConsigneEssai, DonnerMonAvis, EtiquetteEssai } from '@/components/Essai';
import { Eventail, type Carte } from '@/components/Eventail';
import { Icone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import { TuilesRoles } from '@/components/Roles';
import { Action, Bouton, C, Ecran, Erreur, Info, MAX_TITRE, NIVEAU_2, Section, Squelette, T, useMarge, useOrdi, virgule } from '@/components/ui';
import { Vignette } from '@/components/Visage';
import { aLaUne, ROLES, topDuMois, type AvisALaUne, type AvisV3, type LigneTop, type Role } from '@/lib/api';
import { ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { lienNoteMoi, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { mesFiches } from '@/lib/identite';
import { presentationVue } from '@/lib/presentation';
import { VERSION_ESSAI } from '@/lib/reglages';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

// Des personnes inventées, et c'est écrit dessous.
const CARTES: [Carte, Carte, Carte] = [
  { nom: 'Inès', note: 3.8, sous: 'Proprio' }, { nom: 'Sacha', note: 4.6, sous: 'Coloc' }, { nom: 'Léa', note: 4.9, sous: 'Vente' },
];
// Tant qu'il n'y a pas de vrai avis à montrer : à quoi ça ressemble.
const EXEMPLE: AvisV3 = {
  id: 'exemple', note: 4.5, texte: 'Un an ensemble. Loyer payé le 1er, et la vaisselle faite avant que j’en parle. Par contre, trompette le dimanche.', role: 'coloc', relation: 'coloc',
  qualites: ['propre', 'paie_a_temps'], created_at: '', visible_le: '', author_id: '', fiche_id: '', masque: false, auteur: { pseudo: 'sam_k' },
  nb_utiles: 0, mon_utile: false, compte_recent: false,
};

// « À la une » arrive à plat ; la carte d'avis attend la forme d'un avis.
const versAvis = (a: AvisALaUne): AvisV3 => ({
  id: a.id, note: a.note, texte: a.texte, role: a.role, relation: a.relation, qualites: a.qualites, created_at: a.created_at,
  visible_le: a.created_at, author_id: '', fiche_id: a.fiche_id, masque: false, auteur: { pseudo: a.pseudo },
  nb_utiles: 0, mon_utile: false, compte_recent: false,
});

export default function Accueil() {
  const { session, loading } = useSession();
  const ordi = useOrdi();
  const { width } = useWindowDimensions();
  const marge = useMarge();
  const noter = useOuvrirNoter();
  const [ville, choisirVille] = useVilleAccueil();
  // Le n° 1 de chaque rôle, s'il y en a un.
  const [premiers, setPremiers] = useState<{ role: Role; l: LigneTop | null }[] | null>(null);
  const [une, setUne] = useState<AvisALaUne[] | null>(null);
  const [tout, setTout] = useState(false);
  const [maFiche, setMaFiche] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [aSaFiche, setASaFiche] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [demande, setDemande] = useState(false);
  const uid = session?.user.id;

  // Première visite sur cet appareil : la présentation d'abord. Seulement quand l'accueil est à l'écran : sous un lien
  // ouvert directement, il est monté lui aussi, et la présentation cacherait la fiche demandée.
  const [accueilli, setAccueilli] = useState(false);
  useFocusEffect(useCallback(() => {
    let ici = true;
    presentationVue().then((vue) => { if (!ici) return; if (vue) setAccueilli(true); else router.push('/bienvenue'); });
    return () => { ici = false; };
  }, []));

  const charger = useCallback(async () => {
    if (ville === undefined) return;
    let e: Error | null = null;
    const garde = <T,>(p: Promise<T[]>) => p.catch((x) => { e = x; return [] as T[]; });
    const [t, u, f] = await Promise.all([
      Promise.all(ORDRE_ROLES.map((r) => garde(topDuMois(r, ville?.id)))), garde(aLaUne(ville?.id)),
      uid ? mesFiches(uid) : null,
    ]);
    setErreur(e ? messageErreur(e) : null);
    setPremiers(ORDRE_ROLES.map((role, i) => ({ role, l: t[i][0] ?? null })));
    setUne(u);
    setASaFiche(!!f?.data?.length);
    setMaFiche(f?.data?.[0] ?? null);
  }, [ville, uid]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  // Seulement les rôles qui ont un n° 1 : pas de place vide à l'accueil (elles sont dans Top).
  const numeros1 = (premiers ?? []).filter((p): p is { role: Role; l: LigneTop } => !!p.l);
  const charge = !!premiers && !!une;
  const desert = charge && !une.length && !numeros1.length;
  const visite = !loading && !session;
  const largeur = Math.min(ordi ? width - 248 : width, 600 + 2 * marge) - 2 * marge;

  const bandeau = (
    // Le temps de lire la session, le contenu reste caché : sinon le titre change sous les yeux.
    <View style={{ gap: 16, opacity: loading || !accueilli ? 0 : 1 }}>
      {!ordi && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, alignItems: 'center', gap: 10 }}><Logo taille={26} /><EtiquetteEssai /></View>
          {visite && <Action titre="Se connecter" onPress={() => router.push('/connexion')} />}
        </View>
      )}
      <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE}
        style={[T.grand, { color: C.surJaune }, width < 360 && { fontSize: 36, lineHeight: 36 }]}>
        {visite ? 'Avant d\'emménager avec Sacha, regarde sa note.' : 'Tu cherches qui\u00a0?'}
      </Text>
      {visite && (
        <View style={{ gap: 4 }}>
          {/* La clé : l'éventail s'ouvre quand on le voit, pas derrière la présentation. */}
          <Eventail key={String(accueilli)} cartes={CARTES} largeur={largeur} />
          <Text style={[T.mention, { color: C.surJaune, textAlign: 'center' }]}>Trois personnes inventées. Les vraies notes viennent de gens qui ont connu la personne.</Text>
        </View>
      )}
      <View style={{ gap: 10 }}>
        <Pressable onPress={() => router.navigate('/chercher?saisir=1')} accessibilityRole="link" accessibilityLabel="Chercher un nom ou un @"
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: C.surJaune },
            pressed && { opacity: 0.8 },
          ]}>
          <Icone nom="chercher" couleur={C.surJaune} taille={22} />
          <Text style={[T.corps, { color: '#454545', flex: 1 }]}>Un nom ou un @</Text>
        </Pressable>
        {/* Sur ordinateur, « Noter quelqu'un » est déjà dans la barre latérale. */}
        {!ordi && <Bouton titre="Noter quelqu'un" onPress={() => noter()} />}
      </View>
    </View>
  );

  const roles = (
    <>
      <Section titre="Tu veux noter qui ?" premiere={premiers !== null && !numeros1.length} />
      <TuilesRoles onChoix={(r) => noter(undefined, r)} />
    </>
  );
  const podium = (premiers === null || numeros1.length > 0) && (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
        <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Les n° 1 du mois</Text>
        <PuceVille ville={ville} onChoix={(v) => { setPremiers(null); setUne(null); choisirVille(v); }} />
      </View>
      {premiers === null ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>{[0, 1].map((i) => <Squelette key={i} h={176} l={132} rond={12} />)}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Le n° 1 de chaque rôle"
          style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingHorizontal: marge, paddingVertical: 6 }}>
          {numeros1.map(({ role, l }) => (
            <Pressable key={role} onPress={() => router.navigate(`/top?role=${role}`)} accessibilityRole="link"
              accessibilityLabel={`Top ${PLURIEL_ROLE[role]} : n° 1, ${nomDe(l)}, ${virgule(l.moyenne)} sur 5. Voir tout le top`}
              style={({ pressed }) => pressed && { transform: [{ scale: 0.97 }] }}>
              <Vignette nom={nomDe(l)} note={l.moyenne} sous={`${ROLES[role]}, ${l.nb} avis`} largeur={140} couronne />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </>
  );
  const avis = une === null ? (
    <View style={{ gap: 12, paddingVertical: 24 }}><Squelette h={14} l="60%" /><Squelette h={14} l="90%" /><Squelette h={14} l="75%" /></View>
  ) : une.length > 0 ? (
    <>
      <Section titre="Les derniers avis" />
      {(tout ? une : une.slice(0, 4)).map((a) => <AvisCard key={a.id} avis={versAvis(a)} fiche={{ id: a.fiche_id, nom: a.nom, insta: a.insta }} />)}
      {!tout && une.length > 4 && <Bouton titre="Voir plus d'avis" variante="secondaire" onPress={() => setTout(true)} />}
      <Text style={T.mention}>De bons avis, sur des gens qui ont accepté d'être dans le top.</Text>
    </>
  ) : visite && (
    <>
      <Section titre="Un avis, c'est ça" />
      <AvisCard apercu exemple avis={EXEMPLE} fiche={{ id: '', nom: 'Sacha', insta: null }} />
      <Text style={T.mention}>Toujours inventé, comme la trompette.</Text>
    </>
  );

  const toi = !loading && (visite ? (
    <>
      <Section titre="Et si on parle de toi ?" />
      <Text style={T.corps}>Tu peux répondre à chaque avis, le contester ou faire retirer ta fiche. On te note comme coloc ou comme vendeur, jamais sur ta vie privée. Et il n'y a pas de classement des pires.</Text>
      <Bouton titre="Créer mon compte" variante="secondaire" onPress={() => router.push('/connexion?mode=inscription')} />
      {/* Sans compte, la voie pour faire retirer une fiche (Juridique, risques-v3 n° 19). */}
      <Action titre="Faire retirer une fiche qui parle de moi" onPress={() => router.push('/retrait')} />
    </>
  ) : !aSaFiche && charge ? (
    <>
      <Section titre="Et toi, tu as combien ?" />
      <Text style={T.corps}>Cherche ton nom. Si quelqu'un t'a noté, la fiche est à toi : tu pourras répondre, contester un avis ou la supprimer.</Text>
      <Bouton titre="Chercher mon nom" variante="secondaire" onPress={() => router.navigate('/chercher?saisir=1')} />
      <Action titre="Demander mon premier avis" onPress={() => setDemande(true)} />
      <DemanderAvis visible={demande} onClose={() => setDemande(false)} />
    </>
  ) : desert && !!maFiche ? (
    // Peu de monde ici, et j'ai ma fiche : la suite évidente est de me faire noter.
    <>
      <Section titre="Et toi, tu as combien ?" />
      <Text style={T.corps}>Envoie ton lien à {VERSION_ESSAI ? 'un autre testeur' : "un coloc ou à quelqu'un à qui tu as vendu"} : il tombe directement sur l'écran pour te noter.</Text>
      <Bouton titre="Envoyer mon lien" icone="partager" variante="secondaire" onPress={async () => {
        const url = lienNoteMoi(maFiche);
        setInfo(suitePartage(await partager(MESSAGE_NOTE_MOI, url), url, 'Lien copié. Colle-le dans un message.'));
      }} />
      <Info texte={info} />
    </>
  ) : null);

  return (
    <Ecran plein onRefresh={charger} bandeau={bandeau}>
      <ConsigneEssai />
      <Erreur texte={erreur} />
      {podium}
      {numeros1.length > 0 ? <>{avis}{roles}</> : <>{roles}{avis}</>}
      {toi}
      <View style={{ gap: 8, marginTop: 28 }}>
        <Action titre="Revoir comment ça marche" onPress={() => router.push('/bienvenue')} />
        <DonnerMonAvis />
      </View>
    </Ecran>
  );
}
