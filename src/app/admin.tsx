import { Redirect, router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Etoiles } from '@/components/Etoiles';
import { Action, Bouton, C, Carte, Ecran, Erreur, F, Feuille, Groupe, Section, SqueletteLigne, T, Vide } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

type Signalement = {
  id: string; motif: string; detail: string | null; conteste: boolean;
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

const MOTIF: Record<string, string> = {
  harcelement: 'Harcèlement', faux: 'Faux ou mensonger', mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer", autre: 'Autre', danger: 'Danger réel',
};

export default function Admin() {
  const { profil, loading } = useSession();
  const [tous, setTous] = useState<Signalement[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [liens, setLiens] = useState<Lien[]>([]);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const admin = !!profil?.is_admin;

  const charger = useCallback(async () => {
    if (!admin) return;
    const [s, c, l] = await Promise.all([
      supabase.from('signalements')
        .select('id, motif, detail, conteste, fiche:fiches(id, nom, insta), avis:avis(texte, note, fiche_id, masque, author_id, auteur:profiles!avis_author_id_fkey(pseudo)), reporter:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('claims').select('id, code, insta, fiche:fiches(id, nom, insta), user:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('liens').select('id, insta, fiche:fiches(id, nom, insta), par:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
    ]);
    const e = s.error ?? c.error ?? l.error;
    setErreur(e ? messageErreur(e) : null);
    // Une contestation est un signalement de la personne notée (conteste = true). Le danger passe avant le reste.
    setTous(((s.data as unknown as Signalement[]) ?? []).sort((a, b) => Number(b.motif === 'danger') - Number(a.motif === 'danger')));
    setClaims((c.data as unknown as Claim[]) ?? []);
    setLiens((l.data as unknown as Lien[]) ?? []);
  }, [admin]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (loading) return <Ecran><Groupe><SqueletteLigne /><SqueletteLigne /></Groupe></Ecran>;
  if (!admin) return <Redirect href="/" />;

  const agir = async (appel: () => PromiseLike<{ error: { message: string } | null }>) => {
    setErreur(null); setChoix(null);
    const { error } = await appel();
    if (error) setErreur(messageErreur(error)); else charger();
  };
  const rpc = (nom: 'traiter_signalement' | 'valider_claim' | 'valider_lien' | 'expulser', args: Record<string, unknown>) => () => supabase.rpc(nom, args);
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
        <Carte key={k.id}>
          <Text style={T.label}>{k.reporter?.pseudo ?? '?'} conteste un avis sur sa fiche</Text>
          {k.detail && <Text style={T.doux}>« {k.detail} »</Text>}
          {k.avis ? <AvisCite note={k.avis.note} texte={k.avis.texte} fiche={k.avis.fiche_id} /> : <Text style={T.mention}>Avis déjà supprimé.</Text>}
          <Boutons options={[
            { titre: "Supprimer l'avis", danger: true, question: "L'avis sera supprimé définitivement.", faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: true })) },
            { titre: "Garder l'avis", question: "L'avis reste en ligne et la contestation est close.", faire: () => agir(rpc('traiter_signalement', { p_id: k.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
        </Carte>
      ))}

      <Section titre="Signalements" action={<Compte n={signalements?.length ?? 0} />} />
      {signalements === null ? <Groupe><SqueletteLigne /></Groupe> : signalements.length === 0 ? <Rien /> : signalements.map((s) => (
        <Carte key={s.id} style={s.motif === 'danger' && { borderWidth: 1, borderColor: C.erreur }}>
          <Text style={[T.label, s.motif === 'danger' && { color: C.erreur }]}>{MOTIF[s.motif] ?? s.motif}</Text>
          <Text style={T.doux}>Par {s.reporter?.pseudo ?? '?'}{s.detail ? ` : « ${s.detail} »` : ''}</Text>
          {s.fiche ? <Action titre={`Voir la fiche de ${nomDe(s.fiche)}`} onPress={() => router.push(`/fiche/${s.fiche!.id}`)} />
            : s.avis ? <AvisCite note={s.avis.note} texte={s.avis.texte} fiche={s.avis.fiche_id} masque={s.avis.masque} />
            : <Text style={T.mention}>Contenu déjà supprimé.</Text>}
          <Boutons options={[
            s.fiche
              ? { titre: 'Supprimer la fiche', danger: true, question: 'La fiche et tous ses avis seront supprimés, et son @Insta bloqué pour toujours.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) }
              : { titre: "Supprimer l'avis", danger: true, question: "L'avis sera supprimé définitivement.", faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: true })) },
            { titre: 'Rejeter', question: 'Le signalement sera rejeté et le contenu restera en ligne.', faire: () => agir(rpc('traiter_signalement', { p_id: s.id, p_supprimer: false })) },
          ]} onChoix={setChoix} />
          {s.avis && (
            // ponytail: RPC « expulser » du 2e tour de Fonctions ; vérifier le nom de l'argument à la fusion.
            <Boutons options={[{ titre: `Expulser ${s.avis.auteur?.pseudo ?? "l'auteur"}`, danger: true,
              question: "Son compte et tous ses avis seront supprimés, et son courriel ne pourra plus servir à s'inscrire. C'est définitif.",
              faire: () => agir(rpc('expulser', { p_user_id: s.avis!.author_id })) }]} onChoix={setChoix} />
          )}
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

      {/* Toute action admin est définitive : on la confirme (Alert ne marche pas sur le web). */}
      <Feuille visible={!!choix} onClose={() => setChoix(null)} titre={`${choix?.titre ?? ''} ?`}>
        <Text style={T.corps}>{choix?.question}</Text>
        <Bouton titre={choix?.titre ?? ''} variante={choix?.danger ? 'danger' : 'plein'} onPress={() => choix?.faire()} />
        <Bouton titre="Annuler" variante="discret" onPress={() => setChoix(null)} />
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
