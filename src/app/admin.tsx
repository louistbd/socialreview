import { Link, Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Bouton, C, Carte, Doux, Ecran, Erreur } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';

type Signalement = {
  id: string; motif: string; detail: string | null;
  fiche: { id: string; nom: string } | null;
  avis: { texte: string | null; note: number; fiche_id: string; masque: boolean } | null;
  reporter: { pseudo: string } | null;
};
type Claim = { id: string; code: string; fiche: { id: string; nom: string; insta: string } | null; user: { pseudo: string } | null };

const MOTIF: Record<string, string> = {
  harcelement: 'Harcèlement', faux: 'Faux / mensonger', mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer", autre: 'Autre', danger: '⚠ Danger réel',
};
const titre = (t: string) => <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>{t}</Text>;

export default function Admin() {
  const { profil, loading } = useSession();
  const [signalements, setSignalements] = useState<Signalement[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const admin = !!profil?.is_admin;

  const charger = useCallback(async () => {
    if (!admin) return;
    const [s, c] = await Promise.all([
      supabase.from('signalements')
        .select('id, motif, detail, fiche:fiches(id, nom), avis:avis(texte, note, fiche_id, masque), reporter:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('claims').select('id, code, fiche:fiches(id, nom, insta), user:profiles(pseudo)')
        .eq('statut', 'en_attente').order('created_at'),
    ]);
    setErreur(s.error || c.error ? messageErreur((s.error ?? c.error)!) : null);
    setSignalements((s.data as unknown as Signalement[]) ?? []);
    setClaims((c.data as unknown as Claim[]) ?? []);
  }, [admin]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (loading) return <Ecran><Doux>Chargement…</Doux></Ecran>;
  if (!admin) return <Redirect href="/" />;

  const agir = async (rpc: 'traiter_signalement' | 'valider_claim', args: Record<string, unknown>) => {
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
              <Link href={`/fiche/${s.fiche.id}`} style={{ color: C.accent }}>Fiche : {s.fiche.nom}</Link>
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
          <Text style={{ color: C.texte }}>{c.user?.pseudo ?? '?'} dit être {c.fiche?.nom ?? '?'}</Text>
          {c.fiche && (
            <Link href={`https://instagram.com/${c.fiche.insta}`} style={{ color: C.accent }}>
              Voir @{c.fiche.insta} sur Instagram
            </Link>
          )}
          <Doux>Code attendu dans la bio : {c.code}</Doux>
          <Choix options={[
            { titre: 'Valider', question: `${c.user?.pseudo ?? '?'} deviendra propriétaire de la fiche, et son avis sur elle sera supprimé. Sûr ?`,
              faire: () => agir('valider_claim', { p_claim_id: c.id, p_ok: true }) },
            { titre: 'Refuser', secondaire: true, question: 'La demande sera refusée. Sûr ?',
              faire: () => agir('valider_claim', { p_claim_id: c.id, p_ok: false }) },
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
