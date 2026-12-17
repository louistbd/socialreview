import { Link, Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { Bouton, C, Doux, Ecran, Erreur, Titre } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { SELECT_AVIS, SELECT_FICHE, type Avis, type Fiche } from '@/lib/types';
import { useSession } from '@/lib/useSession';

type Claim = { id: string; code: string; statut: 'en_attente' | 'valide' | 'rejete'; fiche: { id: string; nom: string } | null };
type Bloque = { bloque_id: string; bloque: { pseudo: string } | null };
const STATUT = { en_attente: 'en attente', valide: 'validée', rejete: 'refusée' };

export default function Compte() {
  const { session, profil, loading } = useSession();
  const [avis, setAvis] = useState<Avis[] | null>(null);
  const [fiches, setFiches] = useState<Fiche[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const [bloques, setBloques] = useState<Bloque[]>([]);
  const [quitter, setQuitter] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const uid = session?.user.id;

  const charger = useCallback(async () => {
    if (!uid) return;
    const [a, f, c, b] = await Promise.all([
      supabase.from('avis').select(`${SELECT_AVIS}, fiche:fiches(id, nom, insta)`).eq('author_id', uid)
        .order('created_at', { ascending: false }),
      supabase.from('fiches').select(SELECT_FICHE).eq('owner_id', uid),
      supabase.from('claims').select('id, code, statut, fiche:fiches(id, nom)').eq('user_id', uid)
        .order('created_at', { ascending: false }),
      supabase.from('blocages').select('bloque_id, bloque:profiles!blocages_bloque_id_fkey(pseudo)'),
    ]);
    setAvis((a.data as unknown as Avis[]) ?? []);
    setFiches((f.data as unknown as Fiche[]) ?? []);
    setBloques((b.data as unknown as Bloque[]) ?? []);
    setClaims((c.data as unknown as Claim[]) ?? []);
  }, [uid]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (loading) return <Ecran><Doux>Chargement…</Doux></Ecran>;
  if (!session) return <Redirect href="/connexion" />;

  const supprimerAvis = async (id: string) => {
    setErreur(null);
    const { error } = await supabase.from('avis').delete().eq('id', id);
    if (error) setErreur(messageErreur(error)); else { setASupprimer(null); charger(); }
  };

  const debloquer = async (id: string) => {
    const { error } = await supabase.from('blocages').delete().eq('bloque_id', id);
    if (error) setErreur(messageErreur(error)); else charger();
  };

  const supprimerCompte = async () => {
    setErreur(null);
    const { error } = await supabase.rpc('supprimer_mon_compte');
    if (error) return setErreur(messageErreur(error));
    await supabase.auth.signOut({ scope: 'local' });
    router.replace('/');
  };

  const deconnexion = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  return (
    <Ecran>
      <Titre>{profil?.pseudo ?? '…'}</Titre>
      <Doux>{session.user.email}</Doux>
      {profil?.is_admin && <Link href="/admin" style={{ color: C.accent, fontWeight: '700' }}>Espace admin</Link>}

      <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>Ma fiche</Text>
      {avis === null ? <Doux>Chargement…</Doux> : fiches.length === 0 ? <Doux>Aucune fiche à ton nom.</Doux> : fiches.map((f) => (
        <Link key={f.id} href={`/fiche/${f.id}`} style={{ color: C.accent, fontWeight: '700' }}>{f.nom}</Link>
      ))}

      {claims.length > 0 && <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>Mes demandes de récupération</Text>}
      {claims.map((c) => (
        <Doux key={c.id}>{c.fiche?.nom ?? 'Fiche supprimée'} · code {c.code} · {STATUT[c.statut]}</Doux>
      ))}

      <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>Mes avis</Text>
      <Erreur texte={erreur} />
      {avis === null ? <Doux>Chargement…</Doux> : avis.length === 0 ? <Doux>Tu n'as encore noté personne.</Doux> : avis.map((a) => (
        <AvisCard key={a.id} avis={a} avecFiche actions={
          aSupprimer === a.id ? (
            <View style={{ gap: 8 }}>
              <Bouton titre="Oui, supprimer cet avis" onPress={() => supprimerAvis(a.id)} />
              <Bouton titre="Annuler" secondaire onPress={() => setASupprimer(null)} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable accessibilityRole="button" onPress={() => router.push(`/noter?fiche=${a.fiche_id}`)}>
                <Text style={{ color: C.accent, fontWeight: '700' }}>Modifier</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setASupprimer(a.id)}>
                <Text style={{ color: C.doux }}>Supprimer</Text>
              </Pressable>
            </View>
          )
        } />
      ))}

      {bloques.length > 0 && <Text style={{ fontWeight: '700', fontSize: 18, color: C.texte }}>Comptes bloqués</Text>}
      {bloques.map((b) => (
        <View key={b.bloque_id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Doux>{b.bloque?.pseudo ?? 'Compte supprimé'}</Doux>
          <Pressable accessibilityRole="button" onPress={() => debloquer(b.bloque_id)}>
            <Text style={{ color: C.accent, fontWeight: '700' }}>Débloquer</Text>
          </Pressable>
        </View>
      ))}

      <Bouton titre="Se déconnecter" secondaire onPress={deconnexion} />
      {quitter ? (
        <View style={{ gap: 8 }}>
          <Doux>Ton compte, tes avis et ta fiche seront supprimés pour de bon. Sûr ?</Doux>
          <Bouton titre="Oui, supprimer mon compte" onPress={supprimerCompte} />
          <Bouton titre="Annuler" secondaire onPress={() => setQuitter(false)} />
        </View>
      ) : <Bouton titre="Supprimer mon compte" secondaire onPress={() => setQuitter(true)} />}
      <Link href="/legal" style={{ color: C.doux, fontSize: 12 }}>Mentions légales et confidentialité</Link>
    </Ecran>
  );
}
