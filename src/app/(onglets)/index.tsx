import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { DemanderAvis } from '@/components/DemanderAvis';
import { Etoiles } from '@/components/Etoiles';
import { ConsigneEssai, DonnerMonAvis, EtiquetteEssai } from '@/components/Essai';
import { Icone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import { ICONE_ROLE, TuilesRoles } from '@/components/Roles';
import { Action, Bouton, C, Ecran, Erreur, F, Groupe, Info, Ligne, MAX_TITRE, Monogramme, NIVEAU_2, Points, Section, Squelette, T, useMarge, useOrdi, Vide, virgule } from '@/components/ui';
import { aLaUne, ROLES, topDuMois, type AvisALaUne, type AvisV3, type LigneTop, type Role } from '@/lib/api';
import { ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { lienNoteMoi, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { mesFiches } from '@/lib/identite';
import { VERSION_ESSAI } from '@/lib/reglages';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

// Montré tant qu'on n'a pas de compte : en un coup d'œil, qui est noté, comme quoi, et par qui. Personne inventée,
// et c'est écrit au-dessus.
const EXEMPLE: AvisV3 = {
  id: 'exemple', note: 4.5, texte: 'Un an de coloc sans accroc. Loyer payé le 1er, cuisine toujours propre.', role: 'coloc', relation: 'coloc',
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
  const largeur = width * 0.78;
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

  // Seulement les rôles qui ont un n° 1 : pas de cadre vide. Rien du tout dans cette ville : les rôles à noter.
  const numeros1 = (premiers ?? []).filter((p): p is { role: Role; l: LigneTop } => !!p.l);
  const desert = !!premiers && !!une && !une.length && !numeros1.length;
  const visite = !loading && !session;
  // La colonne de droite n'existe que si elle a quelque chose à dire.
  const deuxColonnes = ordi && width >= 1200 && (visite || !aSaFiche);

  const exemple = visite && (
    <View style={{ gap: 10, marginTop: deuxColonnes ? 0 : 16 }}>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Un exemple d'avis</Text>
      <AvisCard apercu exemple avis={EXEMPLE} fiche={{ id: '', nom: 'Camille Exemple', insta: null }} />
    </View>
  );
  // Ce qui rassure la personne qui lit, et celle dont on parle. Seulement des règles que l'appli applique vraiment.
  const juste = visite && (
    <View style={{ gap: 18, marginTop: 24 }}>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Fait pour être juste</Text>
      <Points points={[
        ['balance', 'On note un rôle, pas une personne', 'Coloc, proprio, vendeur… Jamais la vie privée.'],
        ['repondre', 'La personne a son mot à dire', 'Elle peut répondre, contester un avis ou faire retirer sa fiche.'],
        ['trophee', 'Pas de classement des pires', "Le top ne montre que des gens qui l'ont accepté."],
      ]} />
    </View>
  );
  const taFiche = !aSaFiche && !loading && (
    <View style={{ marginTop: deuxColonnes && !visite ? 0 : 16, padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>On parle de toi sur Avisé ?</Text>
      <Text style={[T.doux, { color: C.texte }]}>
        {uid ? 'Récupère ta fiche' : 'Crée un compte pour trouver ta fiche'}{'\u00a0'}: tu verras chaque avis, tu pourras y répondre, en contester un ou la faire retirer.
      </Text>
      {/* Sans compte, les fiches non récupérées sont invisibles : on passe d'abord par l'inscription. */}
      <Bouton titre={uid ? 'Récupérer ma fiche' : 'Créer mon compte'} variante="secondaire"
        onPress={() => (uid ? router.navigate('/chercher') : router.push('/connexion?mode=inscription'))} />
      {!!uid && <Action titre="Personne ne t'a noté ? Demande un avis" onPress={() => setDemande(true)} />}
      <DemanderAvis visible={demande} onClose={() => setDemande(false)} />
    </View>
  );
  // Peu de monde ici, et j'ai ma fiche : la suite évidente est de me faire noter.
  const monLien = desert && !!uid && !!maFiche && (
    <View style={{ marginTop: 16, padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Et toi, on te note comment ?</Text>
      <Text style={[T.doux, { color: C.texte }]}>Envoie ton lien à {VERSION_ESSAI ? 'un autre testeur' : "un coloc ou à quelqu'un à qui tu as vendu"}. Il ouvre directement l'écran pour te noter.</Text>
      <Bouton titre="Envoyer mon lien" icone="partager" variante="secondaire" onPress={async () => {
        const url = lienNoteMoi(maFiche);
        setInfo(suitePartage(await partager(MESSAGE_NOTE_MOI, url), url, 'Lien copié. Colle-le dans un message.'));
      }} />
      <Info texte={info} />
    </View>
  );
  // Sans compte, la voie pour faire retirer une fiche (Juridique, risques-v3 n° 19).
  const contact = !uid && (
    <Pressable onPress={() => router.push('/retrait')} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
      <Text style={[T.mention, { textAlign: 'center', textDecorationLine: 'underline' }]}>Une fiche parle de toi ? Demande son retrait</Text>
    </Pressable>
  );

  const principal = (
    <>
      {!ordi && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, alignItems: 'center', gap: 10 }}><Logo taille={26} /><EtiquetteEssai /></View>
          {visite && <Action titre="Se connecter" onPress={() => router.push('/connexion')} />}
        </View>
      )}

      {/* Le temps de lire la session, le titre reste caché : sinon il change sous les yeux. */}
      <View style={{ gap: 10, paddingTop: ordi ? 0 : 8, opacity: loading ? 0 : 1 }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE}
          style={[visite ? T.grand : T.titre, width < 360 && { fontSize: 27, lineHeight: 33, letterSpacing: -0.6 }]}>
          {visite ? 'Coloc, proprio, vendeur\u00a0: lis les avis avant de dire oui.' : 'Avec qui vas-tu faire affaire\u00a0?'}
        </Text>
        {visite && <Text style={[T.corps, { color: C.doux }]}>Ici, on raconte comment ça s'est passé avec quelqu'un. Chaque avis est signé, et la personne peut répondre.</Text>}
      </View>

      <ConsigneEssai />
      <Pressable onPress={() => router.navigate('/chercher?saisir=1')} accessibilityRole="link" accessibilityLabel="Chercher un nom ou un @"
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 18, borderRadius: 16, backgroundColor: C.carte, borderWidth: 1, borderColor: C.bordChamp },
          (pressed || hovered) && { backgroundColor: C.haute },
        ]}>
        <Icone nom="chercher" couleur={C.accent} />
        <Text style={[T.corps, { color: C.doux, flex: 1 }]}>Chercher un nom ou un @</Text>
      </Pressable>
      {/* Sur ordinateur, « Noter quelqu'un » est déjà dans la barre latérale. */}
      {!ordi && <Bouton titre="Noter quelqu'un" icone="plus" onPress={() => noter()} />}

      <Erreur texte={erreur} />
      {!deuxColonnes && exemple}
      {!deuxColonnes && juste}

      {desert ? (
        <>
          <Section titre="Tu as eu affaire à qui ?" />
          <TuilesRoles onChoix={(r) => noter(undefined, r)} />
          {monLien}
        </>
      ) : (<>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 16 }}>
          <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Les n° 1 du mois</Text>
          <PuceVille ville={ville} onChoix={(v) => { setPremiers(null); setUne(null); choisirVille(v); }} />
        </View>
        {premiers === null ? (
          <View style={{ backgroundColor: C.carte, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Squelette h={52} l={52} rond={26} /><View style={{ flex: 1, gap: 8 }}><Squelette h={14} l="40%" /><Squelette h={18} l="70%" /></View>
          </View>
        ) : numeros1.length === 0 ? (
          <Groupe><Ligne titre="Le podium est encore vide" detail="Vois comment y entrer." gauche={<Icone nom="trophee" couleur={C.accent} />} onPress={() => router.navigate('/top')} /></Groupe>
        ) : ordi ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {numeros1.map(({ role, l }) => <CartePremier key={role} role={role} l={l} largeur="48%" />)}
          </View>
        ) : (
          // Un top par rôle : on fait défiler les rôles du bout du doigt.
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={largeur + 12} decelerationRate="fast"
            accessibilityLabel="Le n° 1 de chaque rôle" style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingHorizontal: marge }}>
            {numeros1.map(({ role, l }) => <CartePremier key={role} role={role} l={l} largeur={numeros1.length === 1 ? width - 2 * marge : largeur} />)}
          </ScrollView>
        )}

        <Section titre="Avis récents" />
        {une === null ? (
          <View style={{ gap: 12, paddingVertical: 8 }}><Squelette h={14} l="60%" /><Squelette h={14} l="90%" /><Squelette h={14} l="75%" /></View>
        ) : une.length === 0 ? (
          <Vide icone="utile" titre="Pas encore d'avis à montrer ici" texte="On affiche les bons avis des personnes qui ont choisi d'apparaître dans le top." />
        ) : (
          <>
            {(tout ? une : une.slice(0, 4)).map((a) => <AvisCard key={a.id} avis={versAvis(a)} fiche={{ id: a.fiche_id, nom: a.nom, insta: a.insta }} />)}
            {!tout && une.length > 4 && <Bouton titre="Voir plus d'avis" variante="secondaire" onPress={() => setTout(true)} />}
            <Text style={T.mention}>De bons avis, sur des personnes qui ont choisi d'apparaître dans le top.</Text>
          </>
        )}
      </>)}
    </>
  );

  return (
    <Ecran plein large={deuxColonnes} onRefresh={charger}>
      {deuxColonnes ? (
        <View style={{ flexDirection: 'row', gap: 48, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0, gap: 16 }}>{principal}</View>
          <View style={{ width: 340, gap: 16 }}>{exemple}{juste}{taFiche}{contact}</View>
        </View>
      ) : <>{principal}{taFiche}{contact}</>}
      <DonnerMonAvis />
    </Ecran>
  );
}

// Le n° 1 d'un rôle. Mène au top de ce rôle.
function CartePremier({ role, l, largeur }: { role: Role; l: LigneTop; largeur: number | '48%' }) {
  return (
    <Pressable onPress={() => router.navigate(`/top?role=${role}`)} accessibilityRole="link"
      accessibilityLabel={`Top ${PLURIEL_ROLE[role]} : n° 1, ${nomDe(l)}, ${virgule(l.moyenne)} sur 5. Voir tout le top`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { width: largeur, backgroundColor: C.carte, borderRadius: 20, padding: 16, gap: 14, flexDirection: 'row', alignItems: 'center' },
        (pressed || hovered) && { backgroundColor: C.haute },
      ]}>
      <Monogramme nom={nomDe(l)} taille={60} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icone nom={ICONE_ROLE[role]} taille={16} couleur={C.accent} />
          <Text style={[T.mention, { color: C.accent, fontFamily: F.moyen, flex: 1 }]} numberOfLines={1}>{ROLES[role]}</Text>
        </View>
        <Text style={[T.label, { fontFamily: F.demi, fontSize: 18, lineHeight: 23 }]} numberOfLines={1}>{nomDe(l)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={[T.doux, { color: C.texte, fontFamily: F.demi }]}>{virgule(l.moyenne)}</Text>
          <Etoiles valeur={l.moyenne} taille={13} seule />
          <Text style={T.mention}>{l.nb} avis</Text>
        </View>
      </View>
    </Pressable>
  );
}
