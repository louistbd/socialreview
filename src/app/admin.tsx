import { Redirect, router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Etoiles } from '@/components/Etoiles';
import { Action, Bouton, C, Carte, Ecran, Erreur, F, Feuille, Groupe, Section, SqueletteLigne, T, Vide } from '@/components/ui';
import { archives, MARQUE_REPONSE, type Archive, type MotifContestation } from '@/lib/api';
import { MOTIFS_CONTESTES } from '@/lib/motifs';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { nomDe, SELECT_AVIS, type Avis } from '@/lib/types';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';

type Signalement = {
  id: string; motif: string; detail: string | null; conteste: boolean; priorite: number; motif_contestation: MotifContestation | null;
  fiche: { id: string; nom: string | null; insta: string | null } | null;
  avis: { texte: string | null; note: number; fiche_id: string; masque: boolean; author_id: string; auteur: { pseudo: string } | null } | null;
  reporter: { pseudo: string } | null;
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

export default function Admin() {
  const { session, profil, loading } = useSession();
  const uid = session?.user.id;
  const action = useAction();
  const [tous, setTous] = useState<Signalement[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [liens, setLiens] = useState<Lien[]>([]);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [archive, setArchive] = useState<Archive[] | null>(null);
  const [archiveOuverte, setArchiveOuverte] = useState(false);
  // Avis d'avant la v4 sans rôle : lus par leur auteur et l'admin, gardés en attendant une décision de Louis.
  const [sansRole, setSansRole] = useState<(Avis & { relation: string })[]>([]);
  const [sansRoleOuvert, setSansRoleOuvert] = useState(false);
  const admin = !!profil?.is_admin;

  const charger = useCallback(async () => {
    if (!admin) return;
    const [s, c, l, v] = await Promise.all([
      supabase.from('signalements')
          .select('id, motif, detail, conteste, priorite, motif_contestation, fiche:fiches(id, nom, insta), avis:avis(texte, note, fiche_id, masque, author_id, auteur:profiles!avis_author_id_fkey(pseudo)), reporter:profiles(pseudo)')
        .eq('statut', 'en_attente').order('priorite', { ascending: false }).order('created_at'),
      supabase.from('claims').select('id, code, insta, fiche:fiches(id, nom, insta), user:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('liens').select('id, insta, fiche:fiches(id, nom, insta), par:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('avis').select(`${SELECT_AVIS}, relation`).is('role', null).order('created_at', { ascending: false }),
    ]);
    const e = s.error ?? c.error ?? l.error ?? v.error;
    setErreur(e ? messageErreur(e) : null);
    if (e) return; // ne jamais afficher « Tout est traité » quand la base n'a pas répondu
    // Triés par la base : priorite 2 (info privée, danger), 1 (contestation), 0 (signalement).
    setTous((s.data as unknown as Signalement[]) ?? []);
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
    if (await action.lancer(() => sansErreur(appel()))) { setChoix(null); await charger(); }
  };
  const rpc = (nom: 'traiter_signalement' | 'valider_claim' | 'valider_lien' | 'expulser', args: Record<string, unknown>) => () => supabase.rpc(nom, args);
  const fermer = () => { if (!action.enCours) { setChoix(null); action.oublier(); } };
  const contestations = tous?.filter((x) => x.conteste) ?? [];
  const signalements = tous && tous.filter((x) => !x.conteste);
  const total = contestations.length + (signalements?.length ?? 0) + claims.length + liens.length;

  return (
    <Ecran titre="Modération" onRefresh={charger}
      sousTitre={<Text style={T.doux}>{tous === null ? 'Chargement…' : total ? `${total} ${total > 1 ? 'demandes' : 'demande'} à traiter` : 'Tout est traité.'}</Text>}>
      <Erreur texte={erreur} />

      <Section titre="Contestations" action={<Compte n={contestations.length} />} />
      <Text style={[T.mention, { marginTop: -8 }]}>Demandées par la personne notée. L'avis reste visible en attendant : à traiter en premier.</Text>
      {contestations.length === 0 ? <Rien /> : contestations.map((k) => (
        <Carte key={k.id} style={k.priorite === 2 && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, k.priorite === 2 && { color: C.erreur }]}>
            {k.motif_contestation ? MOTIFS_CONTESTES[k.motif_contestation] : 'Contestation'}
          </Text>
          <Text style={T.mention}>{k.reporter?.pseudo ?? '?'} conteste un avis sur sa fiche</Text>
          {k.detail && <Text style={T.doux}>« {k.detail} »</Text>}
          {k.avis ? <AvisCite note={k.avis.note} texte={k.avis.texte} fiche={k.avis.fiche_id} /> : <Text style={T.mention}>Avis déjà supprimé.</Text>}
          <Boutons options={[
            { titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.", faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: true })) },
            { titre: "Garder l'avis", question: "L'avis reste en ligne et la contestation est close.", faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
          {k.avis && <BoutonExpulser avis={k.avis} onChoix={setChoix} agir={() => agir(rpc('expulser', { p_user_id: k.avis!.author_id }))} />}
        </Carte>
      ))}

      <Section titre="Signalements" action={<Compte n={signalements?.length ?? 0} />} />
      {signalements === null ? <Groupe><SqueletteLigne /></Groupe> : signalements.length === 0 ? <Rien /> : signalements.map((s) => s.fiche && s.detail?.startsWith(MARQUE_REPONSE) ? (
        // Une réponse signalée (voir signalerReponse) : on la retire depuis la fiche, jamais la fiche elle-même.
        <Carte key={s.id}>
          <Text style={T.label}>Réponse signalée</Text>
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}, {s.detail.slice(MARQUE_REPONSE.length).trim()}</Text>
          <Action titre={`Voir la fiche de ${nomDe(s.fiche)}`} onPress={() => router.push(`/fiche/${s.fiche!.id}`)} />
          <Text style={T.mention}>Pour la retirer : options de l'avis, puis « Retirer la réponse ».</Text>
          <Boutons options={[{ titre: 'Classer', question: 'Le signalement sera clos. Si la réponse enfreint la charte, retire-la avant depuis la fiche.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) }]} onChoix={setChoix} />
        </Carte>
      ) : (
        <Carte key={s.id} style={s.motif === 'danger' && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, s.motif === 'danger' && { color: C.erreur }]}>{MOTIF[s.motif] ?? s.motif}</Text>
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}{s.detail ? ` : « ${s.detail} »` : ''}</Text>
          {s.fiche ? <Action titre={`Voir la fiche de ${nomDe(s.fiche)}`} onPress={() => router.push(`/fiche/${s.fiche!.id}`)} />
            : s.avis ? <AvisCite note={s.avis.note} texte={s.avis.texte} fiche={s.avis.fiche_id} masque={s.avis.masque} />
            : <Text style={T.mention}>Contenu déjà supprimé.</Text>}
          <Boutons options={[
            s.fiche
              ? { titre: 'Supprimer la fiche', danger: true, question: 'La fiche et tous ses avis seront supprimés, et son @Insta bloqué pour toujours.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) }
              : { titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.", faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) },
            { titre: 'Rejeter', question: 'Le signalement sera rejeté et le contenu restera en ligne.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
          {s.avis && <BoutonExpulser avis={s.avis} onChoix={setChoix} agir={() => agir(rpc('expulser', { p_user_id: s.avis!.author_id }))} />}
        </Carte>
      ))}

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
      <Text style={[T.mention, { marginTop: -8 }]}>Avis et fiches retirés par la modération, gardés 1 an puis effacés.</Text>
      {archiveOuverte && (archive === null ? <Groupe><SqueletteLigne /></Groupe> : archive.length === 0 ? <Vide icone="coche" titre="Aucun retrait" /> : (
        <Groupe>
          {archive.map((a) => (
            <View key={a.id} style={{ padding: 16, gap: 4 }}>
              <Text style={T.label}>{a.type === 'avis' ? 'Avis retiré' : 'Fiche retirée'}, le {new Date(a.retire_le).toLocaleDateString('fr-CA')}</Text>
              {typeof a.contenu.texte === 'string' && <Text style={T.doux} numberOfLines={3}>« {a.contenu.texte} »</Text>}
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
            <Text style={T.label}>{a.auteur?.pseudo ?? 'Compte supprimé'}, relation « {a.relation} », le {new Date(a.created_at).toLocaleDateString('fr-CA')}</Text>
            <AvisCite note={a.note} texte={a.texte} fiche={a.fiche_id} masque={a.masque} />
            <Boutons onChoix={setChoix} options={[{
              titre: "Supprimer l'avis", danger: true, question: "L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement.",
              faire: () => agir(async () => {
                // Par un signalement, comme les autres retraits : c'est ce chemin qui garde la copie d'un an.
                const r = await supabase.from('signalements').insert({ avis_id: a.id, motif: 'autre', detail: 'Ancien avis sans rôle, retiré par la modération.', reporter_id: uid }).select('id').single();
                return r.error ? r : supabase.rpc('traiter_signalement', { p_id: r.data.id, p_supprimer: true });
              }),
            }]} />
          </Carte>
      ))}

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

const Rien = () => <Vide icone="coche" titre="Rien à traiter" />;
const Compte = ({ n }: { n: number }) => (n ? (
  <View style={{ minWidth: 28, height: 28, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
    <Text style={{ fontFamily: F.demi, fontSize: 14, color: C.surAccent }}>{n}</Text>
  </View>
) : null);

function AvisCite({ note, texte, fiche, masque }: { note: number; texte: string | null; fiche: string; masque?: boolean }): ReactNode {
  return (
    <View style={{ borderLeftWidth: 2, borderLeftColor: C.bord, paddingLeft: 12, gap: 6 }}>
      <Etoiles valeur={note} taille={14} />
      <Text style={T.corps}>{masque ? '(masqué) ' : ''}{texte ?? 'Sans texte'}</Text>
      <Action titre="Voir la fiche" onPress={() => router.push(`/fiche/${fiche}`)} />
    </View>
  );
}

function BoutonExpulser({ avis, onChoix, agir }: { avis: { auteur: { pseudo: string } | null }; onChoix: (c: Choix) => void; agir: () => void }) {
  return <Boutons options={[{ titre: `Expulser ${avis.auteur?.pseudo ?? "l'auteur"}`, danger: true, question: EXPULSER, faire: agir }]} onChoix={onChoix} />;
}

function Boutons({ options, onChoix }: { options: Choix[]; onChoix: (c: Choix) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
      {options.map((o) => (
        <View key={o.titre} style={{ flex: 1 }}>
          <Bouton titre={o.titre} petit variante={o.danger ? 'danger' : 'secondaire'} onPress={() => onChoix(o)} />
        </View>
      ))}
    </View>
  );
}
