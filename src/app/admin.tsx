import { Link, Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Bouton, C, Carte, Doux, Ecran, Erreur } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';

type Signalement = {
  id: string; motif: string; detail: string | null;
  fiche: { id: string; nom: string | null; insta: string | null } | null;
  avis: { texte: string | null; note: number; fiche_id: string; masque: boolean } | null;
  reporter: { pseudo: string } | null;
};
type Claim = {
  id: string; code: string; insta: string | null;
  fiche: { id: string; nom: string | null; insta: string | null } | null; user: { pseudo: string } | null;
};
type Lien = { id: string; insta: string; fiche: { id: string; nom: string | null; insta: string | null } | null; par: { pseudo: string } | null };

const MOTIF: Record<string, string> = {
  harcelement: 'Harcèlement', faux: 'Faux / mensonger', mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer", autre: 'Autre', danger: '⚠ Danger réel',
};
const titre = (t: string) => <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>{t}</Text>;

export default function Admin() {
  const { profil, loading } = useSession();
  const [signalements, setSignalements] = useState<Signalement[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [liens, setLiens] = useState<Lien[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const admin = !!profil?.is_admin;

  const charger = useCallback(async () => {
    if (!admin) return;
    const [s, c, l] = await Promise.all([
      supabase.from('signalements')
        .select('id, motif, detail, fiche:fiches(id, nom, insta), avis:avis(texte, note, fiche_id, masque), reporter:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('claims').select('id, code, insta, fiche:fiches(id, nom, insta), user:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('liens').select('id, insta, fiche:fiches(id, nom, insta), par:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
    ]);
    const e = s.error ?? c.error ?? l.error;
    setErreur(e ? messageErreur(e) : null);
    setSignalements((s.data as unknown as Signalement[]) ?? []);
    setClaims((c.data as unknown as Claim[]) ?? []);
    setLiens((l.data as unknown as Lien[]) ?? []);
  }, [admin]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (loading) return <Ecran><Doux>Chargement…</Doux></Ecran>;
  if (!admin) return <Redirect href="/" />;

  const agir = async (rpc: 'traiter_signalement' | 'valider_claim' | 'valider_lien', args: Record<string, unknown>) => {
    setErreur(null);
    const { error } = await supabase.rpc(rpc, args);
    if (error) setErreur(messageErreur(error)); else charger();
  };

  return (
    <Ecran>
      <Erreur texte={erreur} />
      {titre('Signalements en attente')}
      {signalements === null ? <Doux>Chargement…</Doux> : signalements.length === 0 ? <Doux>Rien à traiter.</Doux> :
        signalements.map((s) => (
          <Carte key={s.id}>
            <Text style={{ fontWeight: '700', color: C.texte }}>{MOTIF[s.motif] ?? s.motif}</Text>
            <Doux>Par {s.reporter?.pseudo ?? '?'}{s.detail ? ` : « ${s.detail} »` : ''}</Doux>
            {s.fiche ? (
              <Link href={`/fiche/${s.fiche.id}`} style={{ color: C.accent }}>Fiche : {nomDe(s.fiche)}</Link>
            ) : s.avis ? (
              <Link href={`/fiche/${s.avis.fiche_id}`} style={{ color: C.accent }}>
                {s.avis.masque ? '[masqué] ' : ''}Avis {s.avis.note}/5 : {s.avis.texte ?? '(sans texte)'}
              </Link>
            ) : <Doux>Contenu déjà supprimé.</Doux>}
            <Choix options={[
              s.fiche
                ? { titre: 'Supprimer la fiche', question: 'La fiche et tous ses avis seront supprimés, et son @Insta bloqué pour toujours. Sûr ?',
                    faire: () => agir('traiter_signalement', { p_id: s.id, p_supprimer: true }) }
                : { titre: "Supprimer l'avis", question: "L'avis sera supprimé définitivement. Sûr ?",
                    faire: () => agir('traiter_signalement', { p_id: s.id, p_supprimer: true }) },
              { titre: 'Rejeter', secondaire: true, question: 'Le signalement sera rejeté et le contenu restera en ligne. Sûr ?',
                faire: () => agir('traiter_signalement', { p_id: s.id, p_supprimer: false }) },
            ]} />
          </Carte>
        ))}

      {titre('Demandes de récupération')}
      {claims.length === 0 ? <Doux>Aucune demande.</Doux> : claims.map((c) => (
        <Carte key={c.id}>
          <Text style={{ color: C.texte }}>{c.user?.pseudo ?? '?'} dit être {c.fiche ? nomDe(c.fiche) : '?'}</Text>
          {(c.insta ?? c.fiche?.insta) && (
            <Link href={`https://instagram.com/${c.insta ?? c.fiche?.insta}`} style={{ color: C.accent }}>
              Voir @{c.insta ?? c.fiche?.insta} sur Instagram
            </Link>
          )}
          {c.insta && <Doux>La fiche n'a pas d'@Insta : valider la reliera à @{c.insta} (et la fusionnera avec sa fiche s'il en a une).</Doux>}
          <Doux>Code attendu dans la bio : {c.code}</Doux>
          <Choix options={[
            { titre: 'Valider', question: `${c.user?.pseudo ?? '?'} deviendra propriétaire de la fiche, et son avis sur elle sera supprimé. Sûr ?`,
              faire: () => agir('valider_claim', { p_claim_id: c.id, p_ok: true }) },
            { titre: 'Refuser', secondaire: true, question: 'La demande sera refusée. Sûr ?',
              faire: () => agir('valider_claim', { p_claim_id: c.id, p_ok: false }) },
          ]} />
        </Carte>
      ))}

      {titre('Liens proposés')}
      {liens.length === 0 ? <Doux>Aucun lien à vérifier.</Doux> : liens.map((l) => (
        <Carte key={l.id}>
          <Text style={{ color: C.texte }}>
            {l.par?.pseudo ?? '?'} dit que {l.fiche ? nomDe(l.fiche) : '?'} est @{l.insta}
          </Text>
          {l.fiche && <Link href={`/fiche/${l.fiche.id}`} style={{ color: C.accent }}>Voir la fiche</Link>}
          <Link href={`https://instagram.com/${l.insta}`} style={{ color: C.accent }}>Voir @{l.insta} sur Instagram</Link>
          <Choix options={[
            { titre: 'Relier', question: `La fiche portera @${l.insta}. Si @${l.insta} a déjà sa fiche, les deux fusionnent avec leurs avis. Sûr ?`,
              faire: () => agir('valider_lien', { p_lien_id: l.id, p_ok: true }) },
            { titre: 'Refuser', secondaire: true, question: 'Le lien sera refusé et la fiche restera telle quelle. Sûr ?',
              faire: () => agir('valider_lien', { p_lien_id: l.id, p_ok: false }) },
          ]} />
        </Carte>
      ))}
    </Ecran>
  );
}

// Toute action admin est définitive : on la confirme en deux temps (Alert ne marche pas sur le web).
type Option = { titre: string; question: string; faire: () => void; secondaire?: boolean };
function Choix({ options }: { options: Option[] }) {
  const [choisi, setChoisi] = useState<Option | null>(null);
  if (choisi) {
    return (
      <View style={{ gap: 8 }}>
        <Doux>{choisi.question}</Doux>
        <Bouton titre={`Oui, ${choisi.titre.toLowerCase()}`} onPress={() => { setChoisi(null); choisi.faire(); }} />
        <Bouton titre="Annuler" secondaire onPress={() => setChoisi(null)} />
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {options.map((o) => (
        <View key={o.titre} style={{ flex: 1 }}><Bouton titre={o.titre} secondaire={o.secondaire} onPress={() => setChoisi(o)} /></View>
      ))}
    </View>
  );
}
