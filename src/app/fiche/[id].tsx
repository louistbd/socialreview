import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { Icone } from '@/components/Icone';
import { Principe } from '@/components/Principe';
import { Colonnes, Profil, type Colonne } from '@/components/Profil';
import { Signaler } from '@/components/Signaler';
import { MOTIFS_CONTESTES } from '@/lib/motifs';
import {
  Action, AuBordDeLaColonne, Bouton, BoutonIcone, C, Champ, DeuxBoutons, Ecran, Erreur, F, Feuille, Groupe, Info, Ligne, NIVEAU_2, Note, Puce, Squelette, T, Vide, virgule,
} from '@/components/ui';
import { useTitre } from '@/components/useTitre';
import {
  contester, MOTIFS_CONTESTATION, type MotifContestation, palmaresDe, QUALITES, qualitesDe, ROLES, SELECT_AVIS_V3, signalerReponse, statsParRole,
  type AvisV3, type Badge, type Qualite, type Role,
} from '@/lib/api';
import { COMME_ROLE, PLURIEL_ROLE, type StatRole } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { normalizeInsta } from '@/lib/insta';
import { lienFiche, lienNoteMoi, lienSite, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { lireFiches, mesFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';
import { garderVue } from '@/lib/vues';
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
  const noter = useOuvrirNoter();
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  // v4 : une note par rôle, jamais de moyenne globale (une note de coloc ne dit rien d'une vendeuse).
  const [stats, setStats] = useState<StatRole[]>([]);
  const [filtre, setFiltre] = useState<Role | null>(null);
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
    if (uid && laFiche && !mienne) garderVue(uid, id);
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
  // Le rôle affiché : celui choisi, sinon le seul qui a des avis. Ses qualités suivent.
  const roleVu = filtre ?? (stats.length === 1 ? stats[0].role : null);
  useEffect(() => {
    if (!roleVu) return;
    let perime = false;
    qualitesDe(id, roleVu).catch(() => []).then((q) => { if (!perime) setQualites(q.slice(0, 3)); });
    return () => { perime = true; };
  }, [id, roleVu, stats]);

  // Règle de visibilité : sans compte, seulement les fiches récupérées.
  // Plan B iOS : les fiches non récupérées sont cachées à tous, comme sans compte.
  if (!loading && (!session || recupereesSeulement) && (fiche === null || (fiche && !fiche.recuperee))) {
    return (
      <Ecran>
        <Stack.Screen options={{ title: '' }} />
        <Vide titre="Connecte-toi pour voir cette fiche"
          texte="Seuls les membres la voient, tant que la personne ne l'a pas récupérée."
          action="Se connecter" onAction={() => router.push('/connexion')} />
        <View style={{ alignItems: 'center' }}><Action titre="Elle parle de toi ? Demande son retrait" onPress={() => router.push(`/retrait?fiche=${id}`)} /></View>
      </Ecran>
    );
  }
  if (fiche === undefined) {
    return (
      <Ecran>
        {erreur ? <Vide titre="Ça n'a pas chargé" texte={erreur} action="Réessayer" onAction={() => { setErreur(null); charger(); }} /> : (
          <View style={{ gap: 20 }} accessibilityLabel="Chargement de la fiche">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Squelette h={76} l={76} rond={38} /><View style={{ flex: 1, gap: 8 }}><Squelette h={22} l="65%" /><Squelette h={14} l="35%" /></View>
            </View>
            <Squelette h={64} /><Squelette h={40} />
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
    <AvisCard key={a.id} avis={a} moi={uid} onOptions={session ? () => setPanneau({ type: 'options', avis: a }) : undefined} />
  );

  const nbAvis = stats.reduce((n, x) => n + x.nb, 0);
  const plusieurs = stats.length > 1;
  // Une note par rôle, jamais de moyenne globale. Un seul rôle : sa note et le nombre d'avis, sans rien à toucher.
  const parRole: Colonne<Role | 'tous'>[] = stats.map((x) => ({
    cle: x.role, haut: virgule(x.moyenne), etoile: true, bas: ROLES[x.role],
    label: `${ROLES[x.role]} : ${virgule(x.moyenne)} sur 5, ${x.nb} avis${plusieurs ? '. Voir le détail' : ''}`,
  }));
  const tous: Colonne<Role | 'tous'> = { cle: 'tous', haut: String(nbAvis), bas: 'avis', label: plusieurs ? 'Tous les rôles' : `${nbAvis} avis` };

  return (
    <Ecran key={merci.tour} onRefresh={charger}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => (
          <AuBordDeLaColonne cote="droite"><BoutonIcone nom="plusOptions" label="Options de la fiche" onPress={() => setPanneau({ type: 'fiche' })} /></AuBordDeLaColonne>
        ),
      }} />

      {/* En premier : plus bas, il faudrait défiler pour savoir que l'avis est parti. */}
      {!!merci.quoi && !!uid && (
        <Note>
          <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>{merci.quoi === 'oui' ? "C'est en ligne, merci" : 'Ton avis est enregistré'}</Text>
          {merci.quoi !== 'oui' && (
            <Text style={T.doux}>
              {merci.quoi === 'attente' ? "Les autres le verront dans 24 h. D'ici là, tu peux encore le modifier." : 'La modération le relit avant que les autres le voient.'}
            </Text>
          )}
          <DeuxBoutons>
            <Bouton petit titre="Noter quelqu'un d'autre" onPress={() => { finPublie(); noter(); }} />
            {/* L'essai se fait entre invités : on ne partage pas l'adresse. */}
            {!VERSION_ESSAI && lienSite() && <Bouton petit titre="Inviter un ami" variante="discret" onPress={inviter} />}
            <Bouton petit titre="Fermer" variante="discret" onPress={finPublie} />
          </DeuxBoutons>
        </Note>
      )}

      <Profil nom={nom}>
        {!!sousTitre && <Text style={T.doux}>{sousTitre}</Text>}
        <Text style={T.mention}>{proprietaire ? "C'est ta fiche." : fiche.recuperee ? 'Cette personne gère elle-même sa fiche.' : 'Fiche créée par un membre.'}</Text>
      </Profil>

      <Info texte={info} />
      <Erreur texte={erreur} />
      <DeuxBoutons>
        {proprietaire ? (
          <Bouton petit titre="Demander un avis" onPress={demanderAvis} />
        ) : (
          <Bouton petit titre={monAvis ? 'Modifier mon avis' : `Noter ${prenom}`} label={monAvis ? `Modifier mon avis ${comme}` : comme ? `Noter ${prenom} ${comme}` : undefined}
            onPress={() => noter(fiche.id, roleVu ?? undefined)} />
        )}
        {proprietaire && <Bouton petit titre="Carte story" variante="secondaire" onPress={() => router.push(`/story?fiche=${fiche.id}`)} />}
        {!fiche.recuperee && (
          <Bouton petit titre="C'est toi ?" label="C'est toi ? Récupère cette fiche, ou demande son retrait" variante="secondaire"
            onPress={() => (session ? setPanneau({ type: 'recuperer' }) : router.push('/connexion'))} />
        )}
      </DeuxBoutons>

      {stats.length > 0 && (plusieurs
        ? <Colonnes label="Voir les avis d'un rôle" colonnes={[tous, ...parRole]} choisie={filtre ?? 'tous'} onChoix={(k) => setFiltre(k === 'tous' ? null : k)} />
        : <Colonnes colonnes={[...parRole, tous]} />)}
      {statVue && (plusieurs || (statVue.nb > 1 && qualites.length > 0)) && (
        <Text style={T.doux} accessibilityLiveRegion="polite">
          {[plusieurs && `${statVue.nb} avis ${comme}.`, statVue.nb > 1 && qualites.length > 0 && `On dit souvent : ${qualites.map((q) => QUALITES[q.qualite].toLowerCase()).join(', ')}.`].filter(Boolean).join(' ')}
        </Text>
      )}
      {badgesVus.map((b) => (
        <View key={`${b.mois}${b.ville}${b.role}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icone nom="trophee" couleur={C.texte} />
          <Text style={[T.doux, { flex: 1 }]}>{rang(b.rang)}{b.role ? ` des ${PLURIEL_ROLE[b.role]}` : ''} {b.ville ? `à ${b.ville}` : 'dans le monde'}, {MOIS(b.mois)}</Text>
        </View>
      ))}

      {stats.length === 0 && (
        <Vide titre={proprietaire ? "Personne ne t'a encore noté" : 'Pas encore d\'avis'}
          texte={proprietaire ? 'Envoie ton lien à un ancien coloc ou à un client.' : `Tu connais ${prenom} ? Donne le premier.`} />
      )}

      {neufs.length > 0 && <Avis titre="Nouveau depuis ta dernière visite">{neufs.map(carte)}</Avis>}
      {autres.length > 0 && (neufs.length ? <Avis titre="Déjà vus">{autres.map(carte)}</Avis> : <View style={{ marginTop: -8 }}>{autres.map(carte)}</View>)}

      <Action titre="Avis modérés, droit de réponse" label="Comment ça marche : avis modérés et droit de réponse" onPress={() => setPanneau({ type: 'confiance' })} />

      {proprietaire && <Bouton titre="Supprimer ma fiche" variante="danger" onPress={() => setPanneau({ type: 'supprimer' })} />}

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
        <Principe />
        <Bouton titre="Lire la charte" variante="secondaire" onPress={() => { fermer(); router.push('/charte'); }} />
      </Feuille>

      <Feuille visible={panneau?.type === 'signaler'} onClose={fermer} titre="Signaler">
        {panneau?.type === 'signaler' && <Signaler cible={panneau.cible} motif={panneau.motif} onFini={fermer} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'bloquer'} onClose={fermer} titre="Bloquer ce compte ?">
        {panneau?.type === 'bloquer' && (
          <>
            <Text style={T.corps}>Tu ne verras plus les avis de {panneau.avis.auteur?.pseudo ?? 'ce compte'}, et ce compte ne pourra plus noter ta fiche. Tu peux le débloquer dans Réglages.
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

function Avis({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>{titre}</Text>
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
        <View style={{ alignItems: 'center', padding: 20, borderRadius: 10, backgroundColor: C.haute }}>
          <Text selectable accessibilityLabel={`Ton code : ${code.split('').join(' ')}`}
            style={{ fontFamily: F.demi, fontSize: 32, letterSpacing: 4, color: C.texte }}>{code}</Text>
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
