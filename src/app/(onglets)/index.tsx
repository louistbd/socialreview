import { router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { DemanderAvis } from '@/components/DemanderAvis';
import { ConsigneEssai, DonnerMonAvis, EtiquetteEssai } from '@/components/Essai';
import { Logo } from '@/components/Logo';
import { TuLesConnais, useSuggestions } from '@/components/Suggestions';
import { TuilesRoles } from '@/components/TuilesRoles';
import { Bouton, BoutonIcone, C, DeuxBoutons, Ecran, Erreur, Groupe, Ligne, MAX_TITRE, Section, Squelette, SqueletteLigne, T, useMarge, useOrdi, virgule } from '@/components/ui';
import { aLaUne, ROLES, topDuMois, type AvisALaUne, type AvisV3, type LigneTop, type Role } from '@/lib/api';
import { messageErreur } from '@/lib/erreurs';
import { EXEMPLES } from '@/lib/exemples';
import { mesFiches } from '@/lib/identite';
import { recupereesSeulement } from '@/lib/reglages';
import { ORDRE_ROLES, PLURIEL_ROLE } from '@/lib/roles';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

// « À la une » arrive à plat ; la carte d'avis attend la forme d'un avis.
const versAvis = (a: AvisALaUne): AvisV3 => ({
  id: a.id, note: a.note, texte: a.texte, role: a.role, relation: a.relation, qualites: a.qualites, created_at: a.created_at,
  visible_le: a.created_at, author_id: '', fiche_id: a.fiche_id, masque: false, auteur: { pseudo: a.pseudo },
  nb_utiles: 0, mon_utile: false, compte_recent: false,
});

// L'accueil : à quoi sert Avisé (sans compte), les mieux notés du moment, puis un fil d'avis à lire, avec des gens à noter au milieu.
export default function Accueil() {
  const { session, loading } = useSession();
  const ordi = useOrdi();
  const marge = useMarge();
  const noter = useOuvrirNoter();
  // Les n° 1 de chaque rôle d'abord, puis les n° 2… ; une personne n'y est qu'une fois. Partout, sans ville : à choisir dans Top.
  const [premiers, setPremiers] = useState<{ role: Role; l: LigneTop }[] | null>(null);
  const gens = useSuggestions();
  const [une, setUne] = useState<AvisALaUne[] | null>(null);
  const [aSaFiche, setASaFiche] = useState(true);
  const [demande, setDemande] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const uid = session?.user.id;

  const charger = useCallback(async () => {
    let e: Error | null = null;
    const garde = <T,>(p: Promise<T[]>) => p.catch((x) => { e = x; return [] as T[]; });
    const [t, u, f] = await Promise.all([Promise.all(ORDRE_ROLES.map((r) => garde(topDuMois(r)))), garde(aLaUne()), uid ? mesFiches(uid) : null]);
    setErreur(e ? messageErreur(e) : null);
    setPremiers(ORDRE_ROLES.flatMap((role, i) => t[i].map((l) => ({ role, l }))).sort((a, b) => a.l.rang - b.l.rang)
      .filter((x, i, tous) => tous.findIndex((y) => y.l.fiche_id === x.l.fiche_id) === i).slice(0, 12));
    setUne(u);
    setASaFiche(!!f?.data?.length);
  }, [uid]);
  useFocusEffect(useCallback(() => { if (!loading) charger(); }, [charger, loading]));

  const visite = !loading && !session;
  const tete = ordi ? undefined : (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, flexWrap: 'wrap' }}><Logo taille={26} /><EtiquetteEssai /></View>
      {Platform.OS !== 'web' && <BoutonIcone nom="creer" taille={27} label="Noter quelqu'un" onPress={() => noter()} />}
    </>
  );

  return (
    <Ecran tete={tete} onRefresh={charger}>
      {visite && (
        <View style={{ gap: 12, paddingTop: 8, paddingBottom: 4 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>Des avis sur les gens, comme sur les restos</Text>
          <Text style={[T.corps, { color: C.doux }]}>Un coloc, un proprio, un vendeur : regarde ce que les autres en disent avant de dire oui. Et note ceux que tu connais.</Text>
          <DeuxBoutons>
            <Bouton titre="Créer un compte" onPress={() => router.push('/connexion?mode=inscription')} />
            <Bouton titre="Se connecter" variante="secondaire" onPress={() => router.push('/connexion')} />
          </DeuxBoutons>
        </View>
      )}
      <ConsigneEssai />
      <Erreur texte={erreur} />

      {!!premiers?.length && (
        <View style={{ gap: 8 }}>
          <Section premiere titre="Les mieux notés en ce moment" action={<Pressable onPress={() => router.navigate('/top')} accessibilityRole="link" accessibilityLabel="Voir le top"
            style={{ minHeight: 44, justifyContent: 'center' }}><Text style={T.label}>Tout voir</Text></Pressable>} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Les mieux notés de chaque rôle"
            style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 4, paddingHorizontal: marge - 8 }}>
            {premiers.map(({ role, l }) => (
              <Pressable key={role + l.fiche_id} onPress={() => router.push(`/fiche/${l.fiche_id}`)} accessibilityRole="link"
                accessibilityLabel={`N° ${l.rang} des ${PLURIEL_ROLE[role]} : ${nomDe(l)}, ${virgule(l.moyenne)} sur 5`}
                style={({ pressed }) => [{ width: 88, alignItems: 'center', gap: 6 }, pressed && { opacity: 0.6 }]}>
                <View style={{ height: 74, justifyContent: 'center' }}><Avatar nom={nomDe(l)} taille={60} anneau={l.rang === 1} /></View>
                <View style={{ alignItems: 'center', maxWidth: '100%' }}>
                  <Text style={T.nom} numberOfLines={1}>{l.nom?.split(' ')[0] ?? nomDe(l)}</Text>
                  <Text style={T.mention} numberOfLines={1}>{ROLES[role]}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {une === null ? <Fil>{[0, 1].map((i) => <View key={i} style={{ gap: 12, paddingVertical: 16 }}><SqueletteLigne /><Squelette h={14} l="90%" /><Squelette h={14} l="60%" /></View>)}</Fil>
        : une.length > 0 ? (
          <>
            <View>
              <Section premiere titre="Avis à lire" />
              {une.map((a, i) => (
                <Fragment key={a.id}>
                  <AvisCard avis={versAvis(a)} fiche={{ id: a.fiche_id, nom: a.nom, insta: a.insta }} ou={a.ville} />
                  {i === Math.min(1, une.length - 1) && !visite && gens && <TuLesConnais gens={gens} />}
                </Fragment>
              ))}
            </View>
            <Text style={T.mention}>Ces personnes ont accepté d&apos;apparaître ici.</Text>
          </>
        ) : !visite && !loading && gens && <TuLesConnais gens={gens} />}

      {/* Les premiers jours, il y a peu ou rien à lire : de quoi commencer, puis des exemples, marqués comme tels. */}
      {une && !visite && !loading && une.length < 3 && (
        <View style={{ gap: 8 }}>
          <Section premiere titre="Note quelqu'un que tu connais" />
          <TuilesRoles noter label="Noter quelqu'un, par rôle" onRole={(r) => noter(undefined, r)} />
        </View>
      )}
      {une?.length === 0 && !loading && (
        <View>
          <Section titre="Exemples d'avis" />
          {(['coloc', 'vendeur', 'proprio'] as const).map((r) => <AvisCard key={r} exemple avis={EXEMPLES[r].avis} fiche={{ id: '', nom: EXEMPLES[r].prenom, insta: null }} />)}
        </View>
      )}

      <Groupe style={{ marginTop: 8 }}>
        {!visite && !aSaFiche && une && <Ligne titre="Quelqu'un t'a noté ?" detail="Cherche ton nom et récupère ta fiche." onPress={() => router.navigate('/chercher?saisir=1')} />}
        {!visite && !aSaFiche && une && !recupereesSeulement && <Ligne titre="Demander un avis à un ami" detail="Envoie-lui un lien, ton nom y est déjà." onPress={() => setDemande(true)} />}
        {visite && <Ligne titre="Comment ça marche" onPress={() => router.push('/bienvenue')} />}
        {/* Sans compte, la voie pour faire retirer une fiche (Juridique, risques-v3 n° 19). */}
        {visite && <Ligne titre="Une fiche parle de moi" detail="La faire corriger ou retirer, sans compte." onPress={() => router.push('/retrait')} />}
      </Groupe>
      <DonnerMonAvis />
      <DemanderAvis visible={demande} onClose={() => setDemande(false)} />
    </Ecran>
  );
}

const Fil = ({ children }: { children: React.ReactNode }) => <View style={{ marginTop: -8 }}>{children}</View>;
