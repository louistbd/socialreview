import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Signaler } from '@/components/Signaler';
import { MOTIFS_CONTESTES } from '@/lib/motifs';
import {
  Action, AuBordDeLaColonne, Bouton, BoutonIcone, C, Champ, Ecran, Erreur, Etiquette, F, Feuille, Groupe, Info, LARGEUR_BARRE, Ligne, MAX_TITRE, Squelette, SurJaune,
  T, Vide, virgule,
  NIVEAU_2, Puce, useMarge, useOrdi,
} from '@/components/ui';
import { Buste, Motif } from '@/components/Visage';
import { useTitre } from '@/components/useTitre';
import {
  contester, MOTIFS_CONTESTATION, type MotifContestation, palmaresDe, QUALITES, qualitesDe, repartitionDe, ROLES, SELECT_AVIS_V3, signalerReponse, statsParRole,
  type AvisV3, type Badge, type Qualite, type Role,
} from '@/lib/api';
import { COMME_ROLE, PLURIEL_ROLE, type StatRole } from '@/lib/roles';
import { encreSur, tenueDe } from '@/lib/visage';
import { messageErreur } from '@/lib/erreurs';
import { normalizeInsta } from '@/lib/insta';
import { lienFiche, lienNoteMoi, lienSite, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { lireFiches, mesFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';
import { derniereVisite, estNouveau, marquerVisite } from '@/lib/visites';
import { lieu } from '@/lib/villes';
import { recupereesSeulement, VERSION_ESSAI } from '@/lib/reglages';

type Panneau =
  | { type: 'options'; avis: AvisV3 } | { type: 'signaler'; cible: { fiche_id: string } | { avis_id: string }; motif?: 'cest_moi' }
  | { type: 'signalerReponse'; avis: AvisV3 } | { type: 'retirerReponse'; avis: AvisV3 }
  | { type: 'repondre'; avis: AvisV3 } | { type: 'contester'; avis: AvisV3 } | { type: 'bloquer'; avis: AvisV3 }
  | { type: 'recuperer' } | { type: 'supprimer' } | { type: 'fiche' } | { type: 'confiance' };

const MOIS = (m: string) => new Date(`${m.slice(0, 7)}-15`).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' });
const rang = (n: number) => (n === 1 ? '1re place' : `${n}e place`);

export default function FichePage() {
  const { id, publie } = useLocalSearchParams<{ id: string; publie?: string }>();
  const { session, profil, loading } = useSession();
  const fenetre = useWindowDimensions().width;
  const largeur = useOrdi() ? fenetre - LARGEUR_BARRE : fenetre;
  const marge = useMarge();
  const noter = useOuvrirNoter();
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  // v4 : une note par rôle, jamais de moyenne globale (une note de coloc ne dit rien d'une vendeuse).
  const [stats, setStats] = useState<StatRole[]>([]);
  const [filtre, setFiltre] = useState<Role | null>(null);
  const [repartition, setRepartition] = useState<{ note: number; nb: number }[]>([]);
  const [avis, setAvis] = useState<AvisV3[]>([]);
  const [qualites, setQualites] = useState<{ qualite: Qualite; nb: number }[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [aMoi, setProprietaire] = useState(false);
  const [panneau, setPanneau] = useState<Panneau | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Ce qui est arrivé sur MA fiche depuis ma dernière visite : lu une fois à l'ouverture, puis la visite est notée.
  const [nouveaux, setNouveaux] = useState<string[]>([]);
  const visite = useRef<string | null | undefined>(undefined);
  const action = useAction();
  useTitre(fiche ? nomDe(fiche) : 'Fiche');
  const uid = session?.user.id ?? null;
  // « Merci, ton avis est publié » : gardé ici et retiré de l'adresse, sinon il revient à chaque rechargement.
  // `tour` remonte l'écran en haut quand on revient sur une fiche déjà ouverte.
  const [merci, setMerci] = useState({ lu: publie, quoi: publie, tour: 0 });
  if (publie !== merci.lu) setMerci({ lu: publie, quoi: publie ?? merci.quoi, tour: merci.tour + (publie ? 1 : 0) });
  // Une fois la fiche lue : à l'ouverture directe, la navigation n'est pas encore prête.
  const lue = fiche !== undefined;
  useEffect(() => { if (publie && lue) router.setParams({ publie: undefined }); }, [publie, lue]);

  const charger = useCallback(async () => {
    const [f, s, a, b, m] = await Promise.all([
      lireFiches((select) => supabase.from('fiches').select(select).eq('id', id).maybeSingle()),
      statsParRole(id).catch((x: Error) => x),
      supabase.from('avis').select(`${SELECT_AVIS_V3}, reponse:reponses(texte)`).eq('fiche_id', id).order('created_at', { ascending: false }),
      palmaresDe(id).catch(() => []),
      uid ? mesFiches(uid) : { data: null, error: null },
    ]);
    // Erreur réseau : on ne dit ni « n'existe pas » (un id invalide, lui, renvoie 22P02) ni « aucun avis », et on garde
    // ce qui était affiché.
    const e = (f.error?.code === '22P02' ? null : f.error) ?? (s instanceof Error || 'message' in s ? s as Error : null) ?? (f.error ? null : a.error ?? m.error);
    setErreur(e ? messageErreur(e) : null);
    if (e) return;
    const laFiche = f.data as unknown as Fiche | null;
    const mienne = !!m.data?.includes(id);
    setFiche(laFiche);
    setProprietaire(mienne);
    setStats(s as StatRole[]);
    // « Utile » fait remonter les meilleurs avis. Les avis à 2 ★ ou moins restent cachés 24 h, sauf pour leur auteur.
    const tous = ((a.data ?? []) as unknown as AvisV3[])
      // Un avis sans rôle n'est lu que par l'admin : pas sur la fiche (il reste à l'écran Admin).
      .filter((x) => x.role && (x.author_id === uid || new Date(x.visible_le) <= new Date()))
      .sort((x, y) => y.nb_utiles - x.nb_utiles || y.created_at.localeCompare(x.created_at));
    setAvis(tous);
    setBadges(b);
    if (mienne) {
      if (visite.current === undefined) visite.current = await derniereVisite(id);
      const depuis = visite.current;
      setNouveaux(tous.filter((x) => !x.masque && estNouveau(x.visible_le, depuis)).map((x) => x.id));
      // La date de la base, pas celle du téléphone, qui peut être déréglée.
      const dernier = tous.map((x) => x.visible_le).sort().at(-1);
      if (dernier) marquerVisite(id, dernier);
    }
  }, [id, uid]);

  useFocusEffect(useCallback(() => { if (!loading) charger(); }, [charger, loading]));
  // Le haut du téléphone (heure, batterie) prend aussi la couleur de l'affiche.
  const couleurHaut = fiche ? tenueDe(nomDe(fiche)).fond : null;
  useFocusEffect(useCallback(() => {
    if (couleurHaut && typeof document !== 'undefined') document.querySelector('meta[name="theme-color"]')?.setAttribute('content', couleurHaut);
  }, [couleurHaut]));

  // Le rôle affiché : celui choisi, sinon le seul qui a des avis. Ses qualités et son histogramme suivent.
  const roleVu = filtre ?? (stats.length === 1 ? stats[0].role : null);
  useEffect(() => {
    if (!roleVu) return;
    let perime = false;
    Promise.all([qualitesDe(id, roleVu).catch(() => []), repartitionDe(id, roleVu).catch(() => [])]).then(([q, r]) => {
      if (perime) return;
      setQualites(q.slice(0, 3));
      setRepartition(r.map((x) => ({ note: Number(x.note), nb: x.nb })));
    });
    return () => { perime = true; };
  }, [id, roleVu, stats]);

  // Règle de visibilité : sans compte, seulement les fiches récupérées.
  // Plan B iOS : les fiches non récupérées sont cachées à tous, comme sans compte.
  if (!loading && (!session || recupereesSeulement) && (fiche === null || (fiche && !fiche.recuperee))) {
    return (
      <Ecran>
        <Stack.Screen options={{ title: '' }} />
        <Vide titre="Connecte-toi pour voir cette fiche"
          texte="La personne ne l'a pas encore récupérée. En attendant, seuls les membres connectés la voient."
          action="Se connecter" onAction={() => router.push('/connexion')} />
        <Action titre="Elle parle de toi ? Demande son retrait" onPress={() => router.push(`/retrait?fiche=${id}`)} />
      </Ecran>
    );
  }
  if (fiche === undefined) {
    return (
      <Ecran>
        {erreur ? <Vide titre="Ça n'a pas chargé" texte={erreur} action="Réessayer" onAction={() => { setErreur(null); charger(); }} /> : (
          <View style={{ gap: 14, paddingTop: 12 }} accessibilityLabel="Chargement de la fiche">
            <Squelette h={200} rond={0} /><Squelette h={34} l="65%" /><Squelette h={14} l="35%" />
          </View>
        )}
      </Ecran>
    );
  }
  if (fiche === null) {
    return <Ecran><Vide titre="Fiche introuvable" texte="Elle n'existe pas, ou elle a été retirée."
      action="Chercher quelqu'un" onAction={() => router.navigate('/chercher')} /></Ecran>;
  }

  const proprietaire = !!uid && aMoi;
  const nom = nomDe(fiche);
  const prenom = fiche.nom ? fiche.nom.split(' ')[0] : nom;
  const avisVus = roleVu ? avis.filter((a) => a.role === roleVu) : avis;
  const statVue = stats.find((x) => x.role === roleVu);
  const comme = roleVu ? COMME_ROLE[roleVu] : null;
  const monAvis = roleVu ? avis.find((a) => a.author_id === uid && a.role === roleVu) : undefined;
  const badgesVus = roleVu ? badges.filter((b) => b.role === roleVu) : badges;
  const sousTitre = [fiche.nom && fiche.insta && `@${fiche.insta}`, lieu(fiche)].filter(Boolean).join(', ');
  const fermer = () => { setPanneau(null); action.oublier(); };
  const cestMoi = () => { fermer(); router.push(`/retrait?fiche=${fiche.id}`); };
  const finPublie = () => setMerci((m) => ({ ...m, quoi: undefined }));
  const envoyerLien = async (message: string, url: string, copie?: string) => {
    setInfo(suitePartage(await partager(message, url), url, copie));
  };
  // L'invitation ne nomme jamais la personne qui vient d'être notée.
  const inviter = () => envoyerLien('Ton coloc, tu lui mets combien ? Sur Avisé, on note ses colocs, son proprio et les gens avec qui on achète ou vend.', lienSite()!);
  const demanderAvis = () => envoyerLien(MESSAGE_NOTE_MOI, lienNoteMoi(fiche.id), 'Lien copié. Colle-le dans ta bio, en story ou dans un message.');

  // L'erreur s'affiche dans la feuille, là où la personne regarde ; la feuille ne se ferme que si c'est fait.
  const supprimerFiche = async () => {
    if (await action.lancer(() => sansErreur(supabase.rpc('supprimer_ma_fiche', { p_fiche_id: fiche.id })))) { fermer(); router.replace('/moi'); }
  };
  const bloquer = async (auteur: string) => {
    if (await action.lancer(() => sansErreur(supabase.from('blocages').insert({ bloqueur_id: uid, bloque_id: auteur })))) {
      fermer(); setInfo(profil?.admin ? 'Compte bloqué. Comme admin, tu vois encore ses avis pour la modération.' : 'Compte bloqué. Tu ne verras plus ses avis.'); charger();
    }
  };
  const supprimerReponse = async (avisId: string) => {
    const fait = await action.lancer(async () => {
      // Sans le droit, la base ne supprime rien et ne dit rien (l'admin l'obtient avec la migration v5_moderation).
      const { data, error } = await supabase.from('reponses').delete().eq('avis_id', avisId).select('avis_id');
      if (error) throw error;
      if (!data?.length) throw new Error('interdit');
    });
    if (fait) {
      fermer(); setInfo('Réponse supprimée.'); charger();
    }
  };
  const neufs = proprietaire ? avisVus.filter((a) => nouveaux.includes(a.id)) : [];
  const autres = avisVus.filter((a) => !neufs.includes(a));
  const carte = (a: AvisV3) => (
    <AvisCard key={a.id} plat avis={a} moi={uid} onOptions={session ? () => setPanneau({ type: 'options', avis: a }) : undefined} />
  );

  // L'en-tête : une vignette de bord à bord, aux couleurs de la personne.
  const { fond } = tenueDe(nom);
  const hauteur = largeur < 700 ? 210 : 240;
  const affiche = (
    <View>
      {/* En premier : plus bas, il faudrait défiler pour savoir que l'avis est parti. */}
      {!!merci.quoi && !!uid && (
        <SurJaune.Provider value>
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: C.jaune, paddingHorizontal: marge, paddingVertical: 20, alignItems: 'center' }}>
            <View style={{ width: '100%', maxWidth: 600, gap: 12 }}>
              <Text accessibilityRole="header" {...NIVEAU_2} style={[T.titre, { color: C.surJaune }]}>{merci.quoi === 'oui' ? "C'est en ligne, merci" : 'Ton avis est enregistré'}</Text>
              <Text style={[T.corps, { color: C.surJaune }]}>
                {merci.quoi === 'attente' ? "Les autres le verront dans 24 h. D'ici là, tu peux encore le modifier."
                  : merci.quoi === 'relecture' ? 'Quelqu\'un de la modération le relit avant que les autres le voient.' : 'Il y a sûrement quelqu\'un d\'autre à qui tu penses.'}
              </Text>
              <Bouton titre="Noter quelqu'un d'autre" onPress={() => { finPublie(); noter(); }} />
              {/* L'essai se fait entre invités : on ne partage pas l'adresse. */}
              {!VERSION_ESSAI && lienSite() && <Bouton titre="Inviter un ami" icone="partager" variante="secondaire" onPress={inviter} />}
              <Info texte={info} />
              <Bouton titre="Fermer" variante="discret" onPress={finPublie} />
            </View>
          </View>
        </SurJaune.Provider>
      )}
      <View style={{ height: hauteur, overflow: 'hidden', backgroundColor: fond, alignItems: 'center' }}>
        <Motif nom={nom} largeur={largeur} hauteur={Math.max(hauteur, largeur * 1.3)} />
        <View style={{ position: 'absolute', bottom: -8 }}><Buste nom={nom} taille={hauteur - 4} /></View>
        {/* Une note par rôle : celle du rôle affiché, ou rien quand il y en a plusieurs. */}
        {statVue && (
          <View style={{ position: 'absolute', left: Math.max(0, (largeur - 648) / 2), top: 0, paddingLeft: marge, paddingRight: 18, paddingBottom: 4, backgroundColor: C.jaune, borderBottomRightRadius: 16 }}>
            <View accessible accessibilityLabel={`${virgule(statVue.moyenne)} sur 5`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text allowFontScaling={false} style={{ fontFamily: F.gros, fontSize: 64, lineHeight: 68, color: C.surJaune }}>{virgule(statVue.moyenne)}</Text>
              <Etoiles valeur={5} taille={30} seule noir />
            </View>
          </View>
        )}
      </View>
      <View style={{ backgroundColor: '#111111', paddingHorizontal: marge, paddingVertical: 14, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 600, gap: 2 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={[T.titre, { color: '#FFFFFF' }, { overflowWrap: 'anywhere' } as object]}>{nom}</Text>
          {!!sousTitre && <Text style={[T.doux, { color: '#D6D6D6' }]}>{sousTitre}</Text>}
          {fiche.recuperee && <Text style={[T.doux, { color: '#D6D6D6' }]}>{proprietaire ? 'C\'est ta fiche.' : 'Cette personne gère elle-même sa fiche.'}</Text>}
        </View>
      </View>
    </View>
  );

  return (
    <Ecran key={merci.tour} onRefresh={charger} affiche={affiche}>
      <Stack.Screen options={{
        title: '', headerTitleStyle: { fontFamily: F.demi, fontSize: 17, color: C.texte },
        // L'en-tête prend la couleur de l'affiche, sans couture entre les deux.
        headerStyle: { backgroundColor: fond }, headerTintColor: encreSur(fond),
        ...(Platform.OS === 'web' && { headerLeft: () => (
          <AuBordDeLaColonne cote="gauche"><BoutonIcone fond nom="retour" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></AuBordDeLaColonne>
        ) }),
        headerRight: () => (
          <AuBordDeLaColonne cote="droite"><BoutonIcone fond={Platform.OS === 'web'} nom="plusOptions" label="Options de la fiche" couleur={encreSur(fond)} onPress={() => setPanneau({ type: 'fiche' })} /></AuBordDeLaColonne>
        ),
      }} />

      {stats.length >= 2 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="Voir les avis d'un rôle"
          style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: marge }}>
          <Puce titre="Tous les rôles" seule choisie={!filtre} onPress={() => setFiltre(null)} />
          {stats.map((x) => <Puce key={x.role} titre={ROLES[x.role]} seule choisie={filtre === x.role} onPress={() => setFiltre(x.role)} />)}
        </ScrollView>
      )}

      {stats.length === 0 ? (
        proprietaire ? (
          <Text style={T.corps}>Personne ne t'a encore noté. Envoie ton lien à un ancien coloc, à un client ou à quelqu'un à qui tu as vendu : il ouvre directement le bon écran.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Personne n'a encore donné d'avis sur {prenom}</Text>
            <Text style={T.corps}>Vous avez vécu ensemble ? Tu lui as acheté un truc ? Raconte comment ça s'est passé.</Text>
          </View>
        )
      ) : !statVue ? (
        // Plusieurs rôles : une ligne par rôle, à toucher pour le détail.
        <View>
          {stats.map((x, i) => (
            <Pressable key={x.role} onPress={() => setFiltre(x.role)} accessibilityRole="button"
              accessibilityLabel={`${ROLES[x.role]} : ${virgule(x.moyenne)} sur 5, ${x.nb} avis. Voir le détail`}
              style={({ pressed }) => [{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 6 },
                i > 0 && { borderTopWidth: 1, borderTopColor: C.bord }, pressed && { opacity: 0.7 }]}>
              <Text style={{ fontFamily: F.gros, fontSize: 40, lineHeight: 44, minWidth: 58, color: C.texte }}>{virgule(x.moyenne)}</Text>
              <View style={{ flex: 1, minWidth: 120, gap: 2 }}>
                <Text style={[T.corps, { fontFamily: F.demi }]}>{ROLES[x.role]}</Text>
                <Etoiles valeur={x.moyenne} taille={15} />
              </View>
              <Text style={[T.doux, { fontVariant: ['tabular-nums'] }]}>{x.nb} avis</Text>
              <Icone nom="chevron" taille={18} couleur={C.faible} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 20 }}>
            <View style={{ gap: 6 }}>
              <Etoiles valeur={statVue.moyenne} taille={26} />
              <Text style={T.corps}>{statVue.nb} avis {comme}</Text>
            </View>
            {repartition.some((x) => x.nb > 0) && <Histogramme repartition={repartition} />}
          </View>
          {qualites.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityLabel={`Qualités les plus citées : ${qualites.map((q) => QUALITES[q.qualite]).join(', ')}`}>
              {qualites.map((q) => <Etiquette key={q.qualite}>{QUALITES[q.qualite]} {q.nb}</Etiquette>)}
            </View>
          )}
        </View>
      )}
      {badgesVus.map((b) => (
        <View key={`${b.mois}${b.ville}${b.role}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ minWidth: 40, height: 40, paddingHorizontal: 8, backgroundColor: C.jaune, alignItems: 'center', justifyContent: 'center', borderRadius: 4 }}>
            <Text allowFontScaling={false} style={{ fontFamily: F.gros, fontSize: 28, lineHeight: 30, color: C.surJaune }}>{b.rang}</Text>
          </View>
          <Text style={[T.corps, { flex: 1 }]}>{rang(b.rang)}{b.role ? ` des ${PLURIEL_ROLE[b.role]}` : ''} {b.ville ? `à ${b.ville}` : 'dans le monde'}, {MOIS(b.mois)}</Text>
        </View>
      ))}

      {!(merci.quoi && uid) && <Info texte={info} />}
      <Erreur texte={erreur} />

      {proprietaire ? (
        <Bouton titre="Demander un avis" icone="partager" onPress={demanderAvis} />
      ) : merci.quoi && uid ? null : (
        <Bouton titre={monAvis ? `Modifier mon avis ${comme}` : comme ? `Noter ${prenom} ${comme}` : `Noter ${prenom}`}
          onPress={() => noter(fiche.id, roleVu ?? undefined)} />
      )}

      {!fiche.recuperee && (
        <Groupe>
          <Ligne titre="C'est toi ?" detail="Fiche créée par un membre. Récupère-la, ou demande son retrait."
            onPress={() => (session ? setPanneau({ type: 'recuperer' }) : router.push('/connexion'))} />
        </Groupe>
      )}

      {neufs.length > 0 && <Avis titre="Nouveau depuis ta dernière visite">{neufs.map(carte)}</Avis>}
      {autres.length > 0 && <Avis titre={neufs.length ? 'Déjà vus' : 'Ce qu\'on en dit'}>{autres.map(carte)}</Avis>}

      <Action titre="Avis modérés, droit de réponse" label="Comment ça marche : avis modérés et droit de réponse" onPress={() => setPanneau({ type: 'confiance' })} />

      {proprietaire && (
        <View style={{ marginTop: 24 }}>
          <Bouton titre="Supprimer ma fiche" variante="danger" onPress={() => setPanneau({ type: 'supprimer' })} />
        </View>
      )}

      {/* ——— Feuilles ——— */}
      <Feuille visible={panneau?.type === 'options'} onClose={fermer} titre="Cet avis">
        {panneau?.type === 'options' && (
          <Groupe>
            {proprietaire && <Ligne titre={panneau.avis.reponse ? 'Modifier ma réponse' : 'Répondre'} gauche={<Icone nom="repondre" />} onPress={() => setPanneau({ type: 'repondre', avis: panneau.avis })} />}
            {proprietaire && panneau.avis.reponse && <Ligne titre="Supprimer ma réponse" danger gauche={<Icone nom="fermer" couleur={C.erreur} />} chevron={false} onPress={() => supprimerReponse(panneau.avis.id)} />}
            {!proprietaire && panneau.avis.reponse && <Ligne titre="Signaler la réponse" gauche={<Icone nom="drapeau" />} onPress={() => setPanneau({ type: 'signalerReponse', avis: panneau.avis })} />}
            {!proprietaire && !!profil?.admin && panneau.avis.reponse && <Ligne titre="Retirer la réponse" detail="Modération. L'avis reste." danger gauche={<Icone nom="fermer" couleur={C.erreur} />} onPress={() => setPanneau({ type: 'retirerReponse', avis: panneau.avis })} />}
            {proprietaire && <Ligne titre="Contester cet avis" detail="Demander une vérification à la modération." gauche={<Icone nom="balance" />} onPress={() => setPanneau({ type: 'contester', avis: panneau.avis })} />}
            {panneau.avis.author_id === uid && <Ligne titre="Modifier mon avis" gauche={<Icone nom="repondre" />} onPress={() => { fermer(); noter(fiche.id, panneau.avis.role ?? undefined); }} />}
            {panneau.avis.author_id !== uid && <Ligne titre="Signaler" gauche={<Icone nom="drapeau" />} onPress={() => setPanneau({ type: 'signaler', cible: { avis_id: panneau.avis.id } })} />}
            {panneau.avis.author_id !== uid && <Ligne titre={`Bloquer ${panneau.avis.auteur?.pseudo ?? 'ce compte'}`} gauche={<Icone nom="bloquer" />} onPress={() => setPanneau({ type: 'bloquer', avis: panneau.avis })} />}
          </Groupe>
        )}
        <Erreur texte={action.erreur} />
      </Feuille>

      <Feuille visible={panneau?.type === 'fiche'} onClose={fermer} titre={nom}>
        <Groupe>
          {(proprietaire || fiche.recuperee) && <Ligne titre="Partager la fiche" gauche={<Icone nom="partager" />}
            onPress={() => { fermer(); envoyerLien(proprietaire ? 'Ma fiche sur Avisé' : `La fiche de ${nom} sur Avisé`, lienFiche(fiche.id)); }} />}
          {!proprietaire && session && <Ligne titre="Signaler cette fiche" detail="Fausse fiche, mineur, harcèlement…" gauche={<Icone nom="drapeau" />}
            onPress={() => setPanneau({ type: 'signaler', cible: { fiche_id: fiche.id } })} />}
          {!session && <Ligne titre="Se connecter pour signaler" gauche={<Icone nom="drapeau" />} onPress={() => { fermer(); router.push('/connexion'); }} />}
          {!proprietaire && <Ligne titre="Cette fiche parle de moi" detail="Demander son retrait ou une correction." gauche={<Icone nom="moi" />} onPress={cestMoi} />}
          <Ligne titre="Comment ça marche" gauche={<Icone nom="bouclier" />} onPress={() => setPanneau({ type: 'confiance' })} />
        </Groupe>
      </Feuille>

      <Feuille visible={panneau?.type === 'confiance'} onClose={fermer} titre="Comment ça marche">
        <Text style={T.corps}>Sur Avisé, on note quelqu'un dans un rôle : en coloc, comme proprio, pour une vente, un achat, un service, ou en équipe. Chaque rôle a sa propre note.</Text>
        <Text style={T.corps}>Chaque avis est signé d'un pseudo et ne parle que du comportement dans ce rôle, jamais de la vie privée.</Text>
        <Text style={T.corps}>Un avis à 2 étoiles ou moins attend 24 h avant d'être publié. Un avis d'un compte de moins de 7 jours porte la mention « Nouveau compte ».</Text>
        <Text style={T.corps}>La personne peut récupérer sa fiche, répondre à chaque avis, en contester un ou faire retirer sa fiche. Tout le monde peut signaler : la modération relit selon la charte.</Text>
        <Bouton titre="Lire la charte" variante="secondaire" onPress={() => { fermer(); router.push('/charte'); }} />
      </Feuille>

      <Feuille visible={panneau?.type === 'signaler'} onClose={fermer} titre="Signaler">
        {panneau?.type === 'signaler' && <Signaler cible={panneau.cible} motif={panneau.motif} onFini={fermer} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'bloquer'} onClose={fermer} titre="Bloquer ce compte ?">
        {panneau?.type === 'bloquer' && (
          <>
            <Text style={T.corps}>Tu ne verras plus les avis de {panneau.avis.auteur?.pseudo ?? 'ce compte'}, et ce compte ne pourra plus noter ta fiche. Tu peux le débloquer depuis Moi.
              {proprietaire && ' Ses avis déjà publiés sur ta fiche restent visibles pour les autres. Pour en faire retirer un, conteste-le.'}</Text>
            <Erreur texte={action.erreur} />
            <Bouton titre="Bloquer" variante="danger" chargement={action.enCours} onPress={() => bloquer(panneau.avis.author_id)} />
            <Bouton titre="Annuler" variante="discret" onPress={fermer} />
          </>
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'repondre'} onClose={fermer} titre="Ta réponse">
        {panneau?.type === 'repondre' && <Repondre avis={panneau.avis} onFait={() => { fermer(); setInfo('Réponse publiée.'); charger(); }} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'signalerReponse'} onClose={fermer} titre="Signaler la réponse">
        {panneau?.type === 'signalerReponse' && <SignalerReponse avis={panneau.avis} uid={uid!}
          onFait={() => { fermer(); setInfo("Merci, c'est transmis. Seule la modération voit ton signalement."); }} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'retirerReponse'} onClose={fermer} titre="Retirer cette réponse ?">
        {panneau?.type === 'retirerReponse' && (
          <>
            <Text style={T.corps}>« {panneau.avis.reponse?.texte} »</Text>
            <Text style={T.doux}>Elle disparaît de la fiche. Une copie reste 1 an dans l'archive, lisible par l'admin seulement. L'avis reste en ligne.</Text>
            <Erreur texte={action.erreur} />
            <Bouton titre="Retirer la réponse" variante="danger" chargement={action.enCours} onPress={() => supprimerReponse(panneau.avis.id)} />
            <Bouton titre="Annuler" variante="discret" onPress={fermer} />
          </>
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'contester'} onClose={fermer} titre="Contester cet avis">
        {panneau?.type === 'contester' && <Contester avis={panneau.avis} onFait={() => { fermer(); setInfo('Demande envoyée. La modération la traite en priorité ; l’avis reste visible en attendant.'); }} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'recuperer'} onClose={fermer} titre="Récupérer ta fiche">
        {panneau?.type === 'recuperer' && (
          <Recuperer fiche={fiche} onRetrait={() => setPanneau({ type: 'signaler', cible: { fiche_id: fiche.id }, motif: 'cest_moi' })} onSansInsta={cestMoi} />
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'supprimer'} onClose={fermer} titre="Supprimer ta fiche ?">
        <Text style={T.corps}>Ta fiche et tous ses avis seront supprimés. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @. C'est définitif.</Text>
        <Erreur texte={action.erreur} />
        <Bouton titre="Supprimer ma fiche" variante="danger" chargement={action.enCours} titreChargement="Suppression…" onPress={supprimerFiche} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
    </Ecran>
  );
}

// Répartition des notes, de ½ à 5 étoiles, comme Letterboxd : la forme compte plus que les chiffres.
function Histogramme({ repartition }: { repartition: { note: number; nb: number }[] }) {
  const max = Math.max(...repartition.map((x) => x.nb), 1);
  return (
    <View accessibilityLabel={`Répartition des notes : ${repartition.filter((x) => x.nb).map((x) => `${virgule(x.note)} étoiles, ${x.nb}`).join(' ; ')}`}
      style={{ flex: 1, maxWidth: 220, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 56 }}>
        {repartition.map((x) => (
          <View key={x.note} style={{ flex: 1, height: Math.max(3, (x.nb / max) * 56), backgroundColor: x.nb ? C.texte : C.bord }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={T.mention}>½</Text>
        <Text style={T.mention}>5 ★</Text>
      </View>
    </View>
  );
}

function Avis({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { marginTop: 20, marginBottom: 12 }]}>{titre}</Text>
      {children}
    </View>
  );
}

function Repondre({ avis, onFait }: { avis: AvisV3; onFait: () => void }) {
  const [texte, setTexte] = useState(avis.reponse?.texte ?? '');
  const { enCours, erreur, lancer } = useAction();
  const envoyer = async () => {
    if (await lancer(() => sansErreur(supabase.from('reponses').upsert({ avis_id: avis.id, texte: texte.trim() })))) onFait();
  };
  return (
    <>
      <Text style={T.doux}>Ta réponse s'affiche sous l'avis de {avis.auteur?.pseudo ?? 'cette personne'}. Reste calme et factuel : elle sera lue par tout le monde.</Text>
      <Champ label="Réponse" value={texte} onChangeText={setTexte} max={1000} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Publier la réponse" onPress={envoyer} desactive={!texte.trim()} chargement={enCours} />
    </>
  );
}

function SignalerReponse({ avis, uid, onFait }: { avis: AvisV3; uid: string; onFait: () => void }) {
  const [raison, setRaison] = useState('');
  const { enCours, erreur, lancer } = useAction();
  const envoyer = async () => {
    if (await lancer(() => signalerReponse({
      ficheId: avis.fiche_id, uid, auteur: avis.auteur?.pseudo ?? 'compte supprimé', reponse: avis.reponse!.texte, raison: raison.trim(),
    }))) onFait();
  };
  return (
    <>
      <Text style={T.doux}>La réponse seulement, pas l'avis. La modération la relit et la retire si elle enfreint la charte.</Text>
      <Champ label="Ce qui ne va pas" value={raison} onChangeText={setRaison} max={200} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Envoyer le signalement" onPress={envoyer} desactive={raison.trim().length < 5} chargement={enCours} />
    </>
  );
}

function Contester({ avis, onFait }: { avis: AvisV3; onFait: () => void }) {
  const [motif, setMotif] = useState<MotifContestation | null>(null);
  const [raison, setRaison] = useState('');
  const { enCours, erreur, lancer } = useAction();
  const envoyer = async () => {
    if (await lancer(() => contester(avis.id, motif!, raison.trim() || undefined))) onFait();
  };
  return (
    <>
      <Text style={T.doux}>La modération relit l'avis en priorité. Il reste visible pendant la vérification, puis il est gardé ou supprimé selon la charte. S'il révèle une info privée, menace ou accuse d'un crime, il est retiré dès que la modération le lit.</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Motif" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(MOTIFS_CONTESTATION) as MotifContestation[]).map((m) => (
          <Puce key={m} titre={MOTIFS_CONTESTES[m]} choisie={motif === m} onPress={() => setMotif(m)} seule />
        ))}
      </View>
      {motif && (
        <Champ label="Précise" optionnel={motif !== 'autre'} value={raison} onChangeText={setRaison} max={500} multiline
          aide={motif === 'prive' ? "Dis quelle info est privée ou hors du rôle. L'avis passe en tête de la file." : 'Ce qui aidera la modération à trancher.'} />
      )}
      <Erreur texte={erreur} />
      <Bouton titre="Envoyer la demande" onPress={envoyer} chargement={enCours}
        desactive={!motif || (motif === 'autre' && raison.trim().length < 5)} />
    </>
  );
}

// La preuve se fait par un code à mettre dans la bio Instagram.
function Recuperer({ fiche, onRetrait, onSansInsta }: { fiche: Fiche; onRetrait: () => void; onSansInsta: () => void }) {
  const [insta, setInsta] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const { enCours, erreur, lancer } = useAction();
  const instaNorm = fiche.insta ?? normalizeInsta(insta);
  const demander = () => lancer(async () => {
    const { data, error } = await supabase.rpc('demander_claim', { p_fiche_id: fiche.id, p_insta: fiche.insta ? null : instaNorm });
    if (error) throw error;
    setCode(data);
  });
  if (code) {
    return (
      <>
        <Text style={T.corps}>Mets ce code dans la bio de @{instaNorm}, puis attends notre vérification. Tu pourras l'enlever ensuite.</Text>
        <View style={{ alignItems: 'center', padding: 20, borderRadius: 10, backgroundColor: C.jaune }}>
          <Text selectable accessibilityLabel={`Ton code : ${code.split('').join(' ')}`}
            style={{ fontFamily: F.demi, fontSize: 32, letterSpacing: 4, color: C.surJaune }}>{code}</Text>
        </View>
        <Bouton titre={`Ouvrir @${instaNorm}`} variante="secondaire" onPress={() => Linking.openURL(`https://instagram.com/${instaNorm}`)} />
        <Text style={T.mention}>Tu retrouves ce code et l'état de ta demande dans Moi.</Text>
      </>
    );
  }
  return (
    <>
      <Text style={T.corps}>
        {fiche.insta
          ? `On te donne un code à mettre dans la bio de @${fiche.insta}. C'est la preuve que ce compte est le tien.`
          : "Cette fiche n'a pas d'Instagram. Donne le tien : tu y mettras un code pour prouver que c'est toi, et ta fiche y sera reliée."}
      </Text>
      {!fiche.insta && (
        <Champ label="Ton Instagram" prefixe="@" value={insta} onChangeText={(v) => setInsta(v.replace(/^@+/, ''))}
          autoCapitalize="none" autoCorrect={false} spellCheck={false} valide={!!instaNorm}
          erreur={insta.trim() && !instaNorm ? 'Lettres, chiffres, points et _ seulement (30 au maximum).' : null} />
      )}
      <Text style={T.doux}>En récupérant ta fiche, tu acceptes que tout le monde puisse la lire avec ses avis, même sans compte. Tu pourras la supprimer quand tu veux.</Text>
      <Erreur texte={erreur} />
      <Bouton titre="Recevoir mon code" onPress={demander} desactive={!instaNorm} chargement={enCours} />
      <Bouton titre="Demander son retrait" variante="secondaire" onPress={onRetrait} />
      <Action titre="Pas d'Instagram ? Fais ta demande par courriel" onPress={onSansInsta} />
    </>
  );
}
