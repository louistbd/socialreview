import { Redirect, router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Action, Bouton, C, Carte, Ecran, Erreur, F, Feuille, Groupe, Section, SqueletteLigne, T, Vide } from '@/components/ui';
import { archives, demandesRetrait, lireRetours, marquerRetourLu, MARQUE_REPONSE, MOTIFS_RETRAIT, type Archive, type DemandeRetrait, type Retour, type MotifContestation } from '@/lib/api';
import { MOTIFS_CONTESTES } from '@/lib/motifs';
import { messageErreur } from '@/lib/erreurs';
import { escapeLike } from '@/lib/recherche';
import { lieu } from '@/lib/villes';
import { lireFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { nomDe, SELECT_AVIS, type Avis, type Fiche } from '@/lib/types';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';

type Signalement = {
  id: string; motif: string; detail: string | null; conteste: boolean; priorite: number; motif_contestation: MotifContestation | null;
  fiche: { id: string; nom: string | null; insta: string | null } | null;
  avis: { id: string; texte: string | null; note: number; fiche_id: string; masque: boolean; author_id: string; auteur: { pseudo: string } | null } | null;
  reporter: { pseudo: string } | null; created_at: string;
  // Copie de l'avis au moment du signalement (migration v5_file_moderation) ; absente avant elle, null pour une fiche.
  // Sans author_id si l'auteur a supprimé son compte.
  avis_signale?: { note: number; texte: string | null; author_id?: string } | null;
  // Ajoutés à la lecture : bientôt effacé sans avoir été traité ; l'auteur d'un avis disparu, null si son compte l'est aussi.
  vieux: boolean; auteurDisparu: { id: string; pseudo: string } | null;
};
type Claim = {
  id: string; code: string; insta: string | null;
  fiche: { id: string; nom: string | null; insta: string | null } | null; user: { pseudo: string } | null;
};
type Lien = { id: string; insta: string; fiche: { id: string; nom: string | null; insta: string | null } | null; par: { pseudo: string } | null };
type Choix = { titre: string; question: string; faire: () => void; danger?: boolean };

// Texte du pôle Juridique : `expulser` masque, il n'efface rien.
const EXPULSER = "Tous ses avis seront masqués, il ne pourra plus rien publier, voter, signaler ni contester, et son courriel ne pourra plus servir à s'inscrire. Supprime ensuite les avis qui enfreignent la charte.";

const MOTIF: Record<string, string> = {
  harcelement: 'Harcèlement', faux: 'Faux ou mensonger', mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer", autre: 'Autre', danger: 'Danger réel',
};

const CHAMPS = 'id, motif, detail, conteste, priorite, motif_contestation, created_at, fiche:fiches(id, nom, insta), avis:avis(id, texte, note, fiche_id, masque, author_id, auteur:profiles!avis_author_id_fkey(pseudo)), reporter:profiles(pseudo)';
const lireFile = async (champs: string) => await supabase.from('signalements').select(champs)
  .eq('statut', 'en_attente').order('priorite', { ascending: false }).order('created_at');
// Un « danger » dont l'avis a disparu : la base l'a rattaché à la fiche. Il vise l'auteur, pas la personne de la fiche.
const avisDisparu = (s: Signalement) => !s.avis && !!s.avis_signale;
const ilYA11Mois = () => { const d = new Date(); d.setMonth(d.getMonth() - 11); return d; };

export default function Admin() {
  const { session, profil, loading } = useSession();
  const uid = session?.user.id;
  const action = useAction();
  const [tous, setTous] = useState<Signalement[] | null>(null);
  // La base garde-t-elle la copie des avis signalés ? Rejeter n'a pas le même effet avant et après cette migration.
  const [copies, setCopies] = useState(false);
  const [retraits, setRetraits] = useState<DemandeRetrait[]>([]);
  const [retours, setRetours] = useState<Retour[] | null>(null);
  const [lusOuverts, setLusOuverts] = useState(false);
  const [nbRetraits, setNbRetraits] = useState(0);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [liens, setLiens] = useState<Lien[]>([]);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [archive, setArchive] = useState<Archive[] | null>(null);
  const [archiveOuverte, setArchiveOuverte] = useState(false);
  // Avis d'avant la v4 sans rôle : lus par leur auteur et l'admin, gardés en attendant une décision de Louis.
  const [sansRole, setSansRole] = useState<(Avis & { relation: string })[]>([]);
  // Masqués et sans demande en attente : la base les garde masqués jusqu'à une décision (migration v5_durees).
  const [masques, setMasques] = useState<(Avis & { expulse: boolean })[]>([]);
  const [sansRoleOuvert, setSansRoleOuvert] = useState(false);
  const admin = !!profil?.admin;

  const charger = useCallback(async () => {
    if (!admin) return;
    const [s, c, l, v, m, x, d, t] = await Promise.all([
      // 42703 : la colonne n'existe pas encore, on relit sans elle.
      lireFile(`${CHAMPS}, avis_signale`).then(async (r) => (r.error?.code === '42703' ? { ...await lireFile(CHAMPS), copies: false } : { ...r, copies: true })),
      supabase.from('claims').select('id, code, insta, fiche:fiches(id, nom, insta), user:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('liens').select('id, insta, fiche:fiches(id, nom, insta), par:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('avis').select(`${SELECT_AVIS}, relation`).is('role', null).order('created_at', { ascending: false }),
      supabase.from('avis').select(SELECT_AVIS).eq('masque', true).not('role', 'is', null).order('created_at', { ascending: false }),
      supabase.from('expulsions').select('user_id'),
      demandesRetrait(), lireRetours(),
    ]);
    const e = s.error ?? c.error ?? l.error ?? v.error ?? m.error ?? x.error ?? d.error ?? t.error;
    setErreur(e ? messageErreur(e) : null);
    if (e) return; // ne jamais afficher « Tout est traité » quand la base n'a pas répondu
    // Triés par la base : priorite 2 (info privée, danger), 1 (contestation), 0 (signalement).
    const file = (s.data as unknown as Signalement[]) ?? [];
    const partis = file.filter(avisDisparu).flatMap((x) => x.avis_signale!.author_id ?? []);
    const auteurs = partis.length ? await supabase.from('profiles').select('id, pseudo').in('id', partis) : { data: [], error: null };
    if (auteurs.error) return setErreur(messageErreur(auteurs.error));
    const limite = ilYA11Mois();
    setCopies(s.copies);
    setTous(file.map((x) => ({ ...x, vieux: new Date(x.created_at) < limite,
      auteurDisparu: auteurs.data.find((p) => p.id === x.avis_signale?.author_id) ?? null })));
    const enAttente = new Set(file.map((y) => y.avis?.id));
    const expulses = new Set((x.data ?? []).map((y) => y.user_id));
    setMasques(((m.data ?? []) as unknown as Avis[]).filter((a) => !enAttente.has(a.id)).map((a) => ({ ...a, expulse: expulses.has(a.author_id) })));
    setRetours(t.data);
    setRetraits(d.data);
    setNbRetraits(d.total);
    setClaims((c.data as unknown as Claim[]) ?? []);
    setSansRole((v.data as unknown as (Avis & { relation: string })[]) ?? []);
    setLiens((l.data as unknown as Lien[]) ?? []);
  }, [admin]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (loading) return <Ecran><Groupe><SqueletteLigne /><SqueletteLigne /></Groupe></Ecran>;
  if (session && !profil) return <Ecran><Vide icone="alerte" titre="Compte non vérifié" texte="Impossible de lire ton profil. Vérifie ta connexion, puis rouvre cet écran." action="Retour à l'accueil" onAction={() => router.replace('/')} /></Ecran>;
  if (!admin) return <Redirect href="/" />;
  if (tous === null && erreur) {
    return <Ecran titre="Modération"><Vide icone="alerte" titre="Ça n'a pas chargé" texte={erreur} action="Réessayer" onAction={() => { setErreur(null); charger(); }} /></Ecran>;
  }

  const agir = async (appel: () => PromiseLike<{ error: { message: string } | null }>) => {
    // La feuille reste ouverte jusqu'à la réponse : une seule action à la fois, et l'erreur se lit là où on a touché.
    if (await action.lancer(() => sansErreur(appel()))) setChoix(null);
    await charger(); // même après un refus : la file a pu changer
  };
  const rpc = (nom: 'traiter_signalement' | 'valider_claim' | 'valider_lien' | 'expulser' | 'traiter_demande_retrait', args: Record<string, unknown>) => () => supabase.rpc(nom, args);
  // Décider d'un avis que personne ne signale (plus) : par un signalement, comme le reste. C'est ce chemin qui garde la
  // copie d'un an quand on retire, et qui démasque quand on rejette.
  const trancher = (avisId: string, supprimer: boolean, detail: string) => decider({ avis_id: avisId, motif: 'autre', detail }, supprimer);
  const decider = (cible: { avis_id: string; motif: 'autre'; detail: string } | { fiche_id: string; motif: 'cest_moi'; detail: string }, supprimer: boolean) => agir(async () => {
    // Pas de ligne en retour : ce signalement est déjà dans la file, après un premier essai à moitié fait.
    const r = await supabase.from('signalements').insert({ ...cible, reporter_id: uid }).select('id').maybeSingle();
    if (r.error) return r;
    const fin = r.data && await supabase.rpc('traiter_signalement', { p_id: r.data.id, p_supprimer: supprimer });
    return !fin || fin.error ? { error: { message: 'decision_a_finir' } } : fin;
  });
  const fermer = () => { if (!action.enCours) { setChoix(null); action.oublier(); } };
  // Ce que ferme un rejet : la base d'avant fermait tout ce qui visait l'avis.
  const suiteRejet = copies ? 'Ses autres signalements ordinaires sont clos aussi. Un autre « Danger réel » ou une contestation restent à traiter.'
    : 'Toutes les demandes en attente sur cet avis sont closes aussi, même un « Danger réel » ou une contestation.';
  const suiteGarder = copies ? 'Ses signalements ordinaires sont clos aussi. Un « Danger réel » reste à traiter.'
    : 'Toutes les demandes en attente sur cet avis sont closes aussi, même un « Danger réel ».';
  const contestations = tous?.filter((x) => x.conteste) ?? [];
  const signalements = tous && tous.filter((x) => !x.conteste);
  const nonLus = (retours ?? []).filter((r) => !r.lu_le);
  const total = nbRetraits + contestations.length + (signalements?.length ?? 0) + claims.length + liens.length;

  return (
    <Ecran titre="Modération" onRefresh={charger}
      sousTitre={<Text style={T.doux}>{tous === null ? 'Chargement…' : total ? `${total} ${total > 1 ? 'demandes' : 'demande'} à traiter` : masques.some((a) => !a.expulse) ? 'Aucune demande, mais des avis masqués attendent ta décision.' : 'Tout est traité.'}</Text>}>
      <Erreur texte={erreur} />

      {/* En tête, et seulement s'il y en a. */}
      {retraits.length > 0 && (
        <>
          <Section titre="Demandes de retrait" action={<Compte n={nbRetraits} />} />
          <Text style={[T.mention, { marginTop: -8 }]}>Envoyées sans compte. Vise 7 jours ; la réponse par courriel est promise dans les 30 jours.{nbRetraits > retraits.length ? ` Ici, les dangers puis les plus anciennes : ${retraits.length} sur ${nbRetraits}.` : ''}</Text>
          {retraits.map((d) => (
            <Retrait key={d.id} d={d} onChoix={setChoix}
              traiter={(statut) => agir(rpc('traiter_demande_retrait', { p_id: d.id, p_statut: statut }))}
              supprimer={(f) => decider({ fiche_id: f.id, motif: 'cest_moi', detail: 'Retrait demandé par courriel.' }, true)} />
          ))}
        </>
      )}

      <Section titre="Contestations" action={<Compte n={contestations.length} />} />
      <Text style={[T.mention, { marginTop: -8 }]}>Demandées par la personne notée. L'avis reste visible en attendant : à traiter en premier.</Text>
      {contestations.length === 0 ? <Rien /> : contestations.map((k) => (
        <Carte key={k.id} style={k.priorite === 2 && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, k.priorite === 2 && { color: C.erreur }]}>
            {k.motif_contestation ? MOTIFS_CONTESTES[k.motif_contestation] : 'Contestation'}
          </Text>
          <Text style={T.mention}>{k.reporter?.pseudo ?? '?'} conteste un avis sur sa fiche</Text>
          {k.detail && <Text style={T.doux}>« {k.detail} »</Text>}
          <Vieux s={k} />
          {k.avis ? <AvisVise s={k} avis={k.avis} /> : <Text style={T.mention}>Avis déjà supprimé.</Text>}
          <Boutons options={[
            { titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.", faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: true })) },
            { titre: "Garder l'avis", question: `L'avis reste en ligne et la contestation est close. ${suiteGarder}`, faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
          {k.avis && <BoutonExpulser avis={k.avis} onChoix={setChoix} agir={() => agir(rpc('expulser', { p_user_id: k.avis!.author_id }))} />}
        </Carte>
      ))}

      <Section titre="Signalements" action={<Compte n={signalements?.length ?? 0} />} />
      {signalements === null ? <Groupe><SqueletteLigne /></Groupe> : signalements.length === 0 ? <Rien /> : signalements.map((s) => avisDisparu(s) ? (
        <Carte key={s.id} style={{ borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, { color: C.erreur }]}>{MOTIF[s.motif] ?? s.motif}</Text>
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}{s.detail ? ` : « ${s.detail} »` : ''}</Text>
          <Vieux s={s} />
          <Text style={T.corps}>L'avis signalé a disparu depuis. Ce signalement vise {s.auteurDisparu ? `son auteur, ${s.auteurDisparu.pseudo}` : "son auteur, qui n'a plus de compte"}, pas la personne de la fiche.</Text>
          <Text style={T.mention}>L'avis au moment du signalement :</Text>
          <AvisCite note={s.avis_signale!.note} texte={s.avis_signale!.texte} fiche={s.fiche?.id} />
          <Boutons options={[{ titre: 'Classer', question: "Le signalement sera clos. Fais d'abord le nécessaire pour la personne en danger.", faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) }]} onChoix={setChoix} />
          {s.auteurDisparu && <BoutonExpulser avis={{ auteur: s.auteurDisparu }} onChoix={setChoix} agir={() => agir(rpc('expulser', { p_user_id: s.auteurDisparu!.id }))} />}
        </Carte>
      ) : s.fiche && s.detail?.startsWith(MARQUE_REPONSE) ? (
        // Une réponse signalée (voir signalerReponse) : on la retire depuis la fiche, jamais la fiche elle-même.
        <Carte key={s.id} style={s.motif === 'danger' && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, s.motif === 'danger' && { color: C.erreur }]}>Réponse signalée{s.motif !== 'autre' && ` : ${MOTIF[s.motif] ?? s.motif}`}</Text>
          {/* La citation est écrite par la personne qui signale : elle peut être fausse. */}
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}. Selon le signaleur : {s.detail.slice(MARQUE_REPONSE.length).trim()}</Text>
          <Vieux s={s} />
          <Action titre={`Voir la fiche de ${nomDe(s.fiche)}`} onPress={() => router.push(`/fiche/${s.fiche!.id}`)} />
          <Text style={T.mention}>Pour la retirer : options de l'avis, puis « Retirer la réponse ».</Text>
          <Boutons options={[{ titre: 'Classer', question: 'Le signalement sera clos. Si la réponse enfreint la charte, retire-la avant depuis la fiche.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) }]} onChoix={setChoix} />
        </Carte>
      ) : (
        <Carte key={s.id} style={s.motif === 'danger' && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, s.motif === 'danger' && { color: C.erreur }]}>{MOTIF[s.motif] ?? s.motif}</Text>
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}{s.detail ? ` : « ${s.detail} »` : ''}</Text>
          <Vieux s={s} />
          {s.fiche ? <Action titre={`Voir la fiche de ${nomDe(s.fiche)}`} onPress={() => router.push(`/fiche/${s.fiche!.id}`)} />
            : s.avis ? <AvisVise s={s} avis={s.avis} />
            : <Text style={T.mention}>Contenu déjà supprimé.</Text>}
          <Boutons options={[
            s.fiche
              ? { titre: 'Supprimer la fiche', danger: true, question: 'La fiche et tous ses avis seront supprimés, et son @Insta bloqué pour toujours.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) }
              : { titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.", faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) },
            { titre: 'Rejeter', question: s.fiche ? 'Le signalement sera rejeté et la fiche restera en ligne.' : `Le signalement sera rejeté et l'avis restera en ligne. ${suiteRejet}`, faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
          {s.avis && <BoutonExpulser avis={s.avis} onChoix={setChoix} agir={() => agir(rpc('expulser', { p_user_id: s.avis!.author_id }))} />}
        </Carte>
      ))}

      {/* Seulement s'il y en a : sinon, rien. */}
      {masques.length > 0 && (
        <>
          <Section titre="Avis masqués sans signalement" action={<Compte n={masques.length} />} />
          <Text style={[T.mention, { marginTop: -8 }]}>Plus aucune demande ne les vise, mais ils restent masqués tant que tu n'as pas tranché.</Text>
          {masques.map((a) => (
            <Carte key={a.id}>
              <Text style={T.label}>{a.auteur?.pseudo ?? 'Compte supprimé'}{a.expulse ? ', compte expulsé' : ''}, le {new Date(a.created_at).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
              <AvisCite note={a.note} texte={a.texte} fiche={a.fiche_id} />
              <Boutons onChoix={setChoix} options={[
                { titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.", faire: () => trancher(a.id, true, 'Avis masqué, retiré par la modération.') },
                // Celui d'un compte expulsé reste masqué quoi qu'on décide.
                ...(a.expulse ? [] : [{ titre: 'Démasquer', question: "L'avis redeviendra visible sur la fiche.", faire: () => trancher(a.id, false, 'Avis masqué, remis en ligne par la modération.') }]),
              ]} />
            </Carte>
          ))}
        </>
      )}

      <Section titre="Liens proposés" action={<Compte n={liens.length} />} />
      <Text style={[T.mention, { marginTop: -8 }]}>Quelqu'un dit qu'une fiche « nom » correspond à un @. Rien n'est relié sans ta validation.</Text>
      {liens.length === 0 ? <Rien /> : liens.map((l) => (
        <Carte key={l.id}>
          <Text style={T.label}>{l.fiche ? nomDe(l.fiche) : '?'} serait @{l.insta}</Text>
          <Text style={T.doux}>Proposé par {l.par?.pseudo ?? '?'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
            {l.fiche && <Action titre="Voir la fiche" onPress={() => router.push(`/fiche/${l.fiche!.id}`)} />}
            <Action titre={`Voir @${l.insta}`} onPress={() => Linking.openURL(`https://instagram.com/${l.insta}`)} />
          </View>
          <Boutons options={[
            { titre: 'Relier', question: `La fiche portera @${l.insta}. Si @${l.insta} a déjà sa fiche, les deux fusionnent avec leurs avis.`, faire: () => agir(rpc('valider_lien', { p_lien_id: l.id, p_ok: true })) },
            { titre: 'Refuser', question: 'Le lien sera refusé et la fiche restera telle quelle.', faire: () => agir(rpc('valider_lien', { p_lien_id: l.id, p_ok: false })) },
          ]} onChoix={setChoix} />
        </Carte>
      ))}

      <Section titre="Récupérations de fiche" action={<Compte n={claims.length} />} />
      {claims.length === 0 ? <Rien /> : claims.map((c) => {
        const insta = c.insta ?? c.fiche?.insta;
        return (
          <Carte key={c.id}>
            <Text style={T.label}>{c.user?.pseudo ?? '?'} dit être {c.fiche ? nomDe(c.fiche) : '?'}</Text>
            <Text style={T.doux}>Code attendu dans la bio : <Text style={{ fontFamily: F.demi, color: C.accent }}>{c.code}</Text></Text>
            {c.insta && <Text style={T.mention}>La fiche n'a pas d'@ : valider la reliera à @{c.insta}, et la fusionnera avec sa fiche s'il en a une.</Text>}
            {insta && <Action titre={`Vérifier la bio de @${insta}`} onPress={() => Linking.openURL(`https://instagram.com/${insta}`)} />}
            <Boutons options={[
              { titre: 'Valider', question: `${c.user?.pseudo ?? '?'} deviendra propriétaire de la fiche, et son avis sur elle sera supprimé.`, faire: () => agir(rpc('valider_claim', { p_claim_id: c.id, p_ok: true })) },
              { titre: 'Refuser', question: 'La demande sera refusée.', faire: () => agir(rpc('valider_claim', { p_claim_id: c.id, p_ok: false })) },
            ]} onChoix={setChoix} />
          </Carte>
        );
      })}

      <Section titre="Archive des retraits" action={
        <Action titre={archiveOuverte ? 'Replier' : 'Afficher'} onPress={() => {
          setArchiveOuverte(!archiveOuverte);
          if (!archive) archives().then(setArchive, (e) => { setArchiveOuverte(false); setErreur(messageErreur(e)); });
        }} />} />
      <Text style={[T.mention, { marginTop: -8 }]}>Avis, réponses et fiches retirés par la modération, gardés 1&nbsp;an puis effacés.</Text>
      {archiveOuverte && (archive === null ? <Groupe><SqueletteLigne /></Groupe> : archive.length === 0 ? <Vide icone="coche" titre="Aucun retrait" /> : (
        <Groupe>
          {archive.map((a) => (
            <View key={a.id} style={{ padding: 16, gap: 4 }}>
              <Text style={T.label}>{ARCHIVES[a.type]}, le {new Date(a.retire_le).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
              {typeof a.contenu.texte === 'string' && <Text style={T.doux} numberOfLines={3}>« {a.contenu.texte} »</Text>}
              {a.type === 'reponse' && <Text style={T.mention}>Sur la fiche de {nomDe({ nom: a.contenu.fiche_nom as string | null, insta: a.contenu.fiche_insta as string | null })}</Text>}
              {a.type === 'fiche' && <Text style={T.doux}>{nomDe(a.contenu as { nom: string | null; insta: string | null })}</Text>}
            </View>
          ))}
        </Groupe>
      ))}

      {/* Seulement s'il en reste : sinon, rien. */}
      {sansRole.length > 0 && (
        <>
          <Section titre={`Anciens avis sans rôle (${sansRole.length})`} action={
            <Action titre={sansRoleOuvert ? 'Replier' : 'Afficher'} onPress={() => setSansRoleOuvert(!sansRoleOuvert)} />} />
          <Text style={[T.mention, { marginTop: -8 }]}>Écrits avant la v4 sur une relation qui n'est pas un rôle. Visibles par leur auteur et la modération seulement, en attendant une décision.</Text>
        </>
      )}
      {sansRoleOuvert && sansRole.map((a) => (
          <Carte key={a.id}>
            <Text style={T.label}>{a.auteur?.pseudo ?? 'Compte supprimé'}, relation « {a.relation} », le {new Date(a.created_at).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            <AvisCite note={a.note} texte={a.texte} fiche={a.fiche_id} masque={a.masque} />
            <Boutons onChoix={setChoix} options={[{
              titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.",
              faire: () => trancher(a.id, true, 'Ancien avis sans rôle, retiré par la modération.'),
            }]} />
          </Carte>
      ))}

      {/* En dernier : personne n'attend de réponse. */}
      {retours && (
        <>
          <Section titre="Retours des testeurs" action={<Compte n={nonLus.length} />} />
          {nonLus.length === 0 && <Text style={T.doux}>{retours.length ? 'Tout est lu.' : 'Aucun retour pour le moment.'}</Text>}
          {(lusOuverts ? retours : nonLus).map((r) => (
            <Carte key={r.id}>
              <Text style={T.label}>{r.pseudo ?? 'Compte supprimé'}, le {new Date(r.created_at).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</Text>
              <Text style={T.corps}>{r.texte}</Text>
              <Text style={T.mention}>{[r.ecran && `Écran : ${r.ecran === '/' ? 'accueil' : r.ecran.slice(1)}`, r.appareil].filter(Boolean).join(', ')}</Text>
              {!r.lu_le && <Action titre={action.enCours ? 'Un instant…' : 'Marquer lu'} onPress={() => action.lancer(async () => { await marquerRetourLu(r.id); await charger(); })} />}
            </Carte>
          ))}
          {!choix && <Erreur texte={action.erreur} />}
          {retours.length > nonLus.length && <Action titre={lusOuverts ? 'Masquer les retours lus' : `Afficher les retours lus (${retours.length - nonLus.length})`} onPress={() => setLusOuverts(!lusOuverts)} />}
        </>
      )}

      {/* Toute action admin est définitive : on la confirme (Alert ne marche pas sur le web). */}
      <Feuille visible={!!choix} onClose={fermer} titre={`${choix?.titre ?? ''} ?`}>
        <Text style={T.corps}>{choix?.question}</Text>
        <Erreur texte={action.erreur} />
        <Bouton titre={choix?.titre ?? ''} variante={choix?.danger ? 'danger' : 'plein'} chargement={action.enCours} onPress={() => choix?.faire()} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
    </Ecran>
  );
}

// Une ligne, pas un grand bloc : une file vide ne repousse pas la suivante hors de l'écran.
const ARCHIVES: Record<Archive['type'], string> = { avis: 'Avis retiré', fiche: 'Fiche retirée', reponse: 'Réponse retirée' };
const Rien = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Icone nom="coche" taille={18} couleur={C.accent} />
    <Text style={T.doux}>Rien à traiter</Text>
  </View>
);
const Compte = ({ n }: { n: number }) => (n ? (
  <View style={{ minWidth: 28, height: 28, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
    <Text style={{ fontFamily: F.demi, fontSize: 14, color: C.surAccent }}>{n}</Text>
  </View>
) : null);

// Une demande de retrait. La base ne dit pas si la fiche existe : on la cherche ici, avec ce que la personne a donné.
function Retrait({ d, onChoix, traiter, supprimer }: {
  d: DemandeRetrait; onChoix: (c: Choix) => void; traiter: (statut: 'traitee' | 'refusee') => void; supprimer: (f: Fiche) => void;
}) {
  const [fiches, setFiches] = useState<Fiche[] | null>(null);
  const recherche = useAction();
  const danger = d.motif === 'danger';
  const chercher = () => recherche.lancer(async () => {
    const id = d.lien?.match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0];
    const q = (colonne: string, motif: string) => lireFiches((select) => supabase.from('fiches').select(select).ilike(colonne, motif).limit(10));
    const r = await Promise.all([
      ...(id ? [lireFiches((select) => supabase.from('fiches').select(select).eq('id', id).limit(1))] : []),
      ...(d.insta ? [q('insta', escapeLike(d.insta.replace(/^@/, '')))] : []), ...(d.nom ? [q('nom', `%${escapeLike(d.nom)}%`)] : []),
    ]);
    const e = r.find((x) => x.error)?.error;
    if (e) throw e;
    const toutes = r.flatMap((x) => (x.data ?? []) as unknown as Fiche[]);
    setFiches(toutes.filter((f, i) => toutes.findIndex((g) => g.id === f.id) === i));
  });
  const reponse = ` Réponds d'abord à ${d.courriel} : l'appli n'envoie pas de courriel.`;
  return (
    <Carte style={danger && { borderWidth: 1, borderColor: C.erreur }}>
      <Text style={[T.label, danger && { color: C.erreur }]}>{MOTIFS_RETRAIT[d.motif] ?? d.motif}</Text>
      <Text style={T.doux}>{[d.nom, d.insta && `@${d.insta.replace(/^@/, '')}`].filter(Boolean).join(', ') || 'Un lien seulement'}, reçue le {new Date(d.created_at).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</Text>
      {/* Texte seulement : ce lien vient d'un inconnu. */}
      {d.lien && <Text style={T.mention} selectable>{d.lien}</Text>}
      {d.message && <Text style={T.corps}>«&nbsp;{d.message}&nbsp;»</Text>}
      <Text style={[T.doux, { wordBreak: 'break-word' } as object]} selectable>{d.courriel}</Text>
      <Action titre="Répondre par courriel" onPress={() => Linking.openURL(`mailto:${encodeURIComponent(d.courriel)}?subject=${encodeURIComponent('Ta demande sur Avisé')}`)} />
      {fiches === null ? <Action titre={recherche.enCours ? 'Recherche…' : 'Chercher la fiche'} onPress={chercher} />
        : fiches.length === 0 ? <Text style={T.mention}>Aucune fiche ne correspond. Demande une précision par courriel.</Text>
        : fiches.map((f) => (
          <View key={f.id} style={{ borderLeftWidth: 2, borderLeftColor: C.bord, paddingLeft: 12, gap: 6 }}>
            <Action titre={`Voir la fiche de ${nomDe(f)}`} onPress={() => router.push(`/fiche/${f.id}`)} />
            <Text style={T.mention}>{[f.nom && f.insta && `@${f.insta}`, lieu(f), f.recuperee && 'déjà récupérée'].filter(Boolean).join(', ')}</Text>
            <Boutons onChoix={onChoix} options={[{ titre: 'Supprimer cette fiche', danger: true, faire: () => supprimer(f),
              question: `La fiche de ${nomDe(f)} et tous ses avis seront supprimés${f.insta ? `, et @${f.insta} bloqué pour toujours` : ''}. Vérifie d'abord que la demande vient bien de cette personne.${f.recuperee ? ' Attention : quelqu\'un a déjà prouvé que cette fiche est la sienne.' : ''} La demande restera ici jusqu'à ce que tu la marques traitée.` }]} />
          </View>
        ))}
      <Erreur texte={recherche.erreur} />
      <Boutons onChoix={onChoix} options={[
        { titre: 'Marquer traitée', question: `La demande quittera la file.${reponse}`, faire: () => traiter('traitee') },
        { titre: 'Refuser', question: `La demande quittera la file, et la fiche reste en ligne.${reponse}`, faire: () => traiter('refusee') },
      ]} />
    </Carte>
  );
}

function Vieux({ s }: { s: Signalement }) {
  if (!s.vieux) return null;
  return <Text style={[T.label, { color: C.erreur }]}>Reçu il y a plus de 11 mois. Traite-le vite : il sera effacé après 12 mois.</Text>;
}

// L'avis tel qu'il est, et tel qu'il était au moment du signalement s'il a changé : l'admin juge les deux.
function AvisVise({ s, avis }: { s: Signalement; avis: NonNullable<Signalement['avis']> }) {
  const avant = s.avis_signale;
  const cite = <AvisCite note={avis.note} texte={avis.texte} fiche={avis.fiche_id} masque={avis.masque} />;
  if (!avant || (avant.texte === avis.texte && Number(avant.note) === Number(avis.note))) return cite;
  return (
    <>
      <Text style={[T.label, { color: C.accent }]}>Modifié depuis le signalement</Text>
      <Text style={T.mention}>Au moment du signalement :</Text>
      <AvisCite note={avant.note} texte={avant.texte} />
      <Text style={T.mention}>Maintenant :</Text>
      {cite}
    </>
  );
}

function AvisCite({ note, texte, fiche, masque }: { note: number; texte: string | null; fiche?: string; masque?: boolean }): ReactNode {
  return (
    <View style={{ borderLeftWidth: 2, borderLeftColor: C.bord, paddingLeft: 12, gap: 6 }}>
      <Etoiles valeur={note} taille={14} />
      <Text style={T.corps}>{masque ? '(masqué) ' : ''}{texte ?? 'Sans texte'}</Text>
      {fiche && <Action titre="Voir la fiche" onPress={() => router.push(`/fiche/${fiche}`)} />}
    </View>
  );
}

function BoutonExpulser({ avis, onChoix, agir }: { avis: { auteur: { pseudo: string } | null }; onChoix: (c: Choix) => void; agir: () => void }) {
  return <Boutons options={[{ titre: `Expulser ${avis.auteur?.pseudo ?? "l'auteur"}`, danger: true, question: EXPULSER, faire: agir }]} onChoix={onChoix} />;
}

function Boutons({ options, onChoix }: { options: Choix[]; onChoix: (c: Choix) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
      {options.map((o) => (
        <View key={o.titre} style={{ flexGrow: 1, flexBasis: 'auto' }}>
          <Bouton titre={o.titre} petit variante={o.danger ? 'danger' : 'secondaire'} onPress={() => onChoix(o)} />
        </View>
      ))}
    </View>
  );
}
