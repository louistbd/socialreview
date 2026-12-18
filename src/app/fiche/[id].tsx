import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { Etoiles } from '@/components/Etoiles';
import { SignalerBouton } from '@/components/SignalerBouton';
import { Bouton, C, Champ, Doux, Ecran, Erreur, Titre } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { normalizeInsta } from '@/lib/insta';
import { nomDe, SELECT_AVIS, SELECT_FICHE, type Avis, type Fiche, type Stats } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';

export default function FichePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  const [stats, setStats] = useState<Stats | null>(null);
  const [avis, setAvis] = useState<Avis[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [monInsta, setMonInsta] = useState<string | null>(null); // fiche sans @Insta : celui de la personne
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const [f, s, a] = await Promise.all([
      supabase.from('fiches').select(SELECT_FICHE).eq('id', id).maybeSingle(),
      supabase.from('fiche_stats').select('*').eq('fiche_id', id).maybeSingle(),
      supabase.from('avis').select(`${SELECT_AVIS}, reponse:reponses(texte)`).eq('fiche_id', id)
        .order('created_at', { ascending: false }),
    ]);
    // Erreur réseau : on ne dit pas « n'existe pas » (un id invalide, lui, renvoie 22P02 = fiche introuvable).
    setErreur(f.error && f.error.code !== '22P02' ? messageErreur(f.error) : null);
    setFiche(f.error && f.error.code !== '22P02' ? undefined : (f.data as unknown as Fiche | null));
    setStats(s.data as Stats | null);
    setAvis((a.data as unknown as Avis[]) ?? []);
  }, [id]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (fiche === undefined) return <Ecran>{erreur ? <Erreur texte={erreur} /> : <Doux>Chargement…</Doux>}</Ecran>;
  if (fiche === null) return <Ecran><Doux>Cette fiche n'existe pas ou a été supprimée.</Doux></Ecran>;

  const proprietaire = session?.user.id === fiche.owner_id;
  const nom = nomDe(fiche);
  const prenom = nom.split(' ')[0];
  const instaNorm = monInsta ? normalizeInsta(monInsta) : null;

  const recuperer = async () => {
    if (!session) return router.push('/connexion');
    setErreur(null);
    // Sans @Insta sur la fiche, la personne donne le sien : la preuve se fait dans sa bio.
    if (!fiche.insta && monInsta === null) return setMonInsta('');
    const { data, error } = await supabase.rpc('demander_claim', { p_fiche_id: fiche.id, p_insta: instaNorm });
    if (error) setErreur(messageErreur(error)); else setCode(data);
  };

  const supprimer = async () => {
    setErreur(null);
    const { error } = await supabase.rpc('supprimer_ma_fiche', { p_fiche_id: fiche.id });
    if (error) setErreur(messageErreur(error)); else router.replace('/');
  };

  return (
    <Ecran>
      <Stack.Screen options={{ title: nom }} />
      <Titre>{nom}</Titre>
      <Doux>{[fiche.nom && fiche.insta && `@${fiche.insta}`, lieu(fiche)].filter(Boolean).join(' · ')}</Doux>
      {stats ? (
        <Text style={{ color: C.texte }}>
          <Etoiles valeur={Number(stats.moyenne)} taille={24} />  {String(stats.moyenne).replace('.', ',')} ({stats.nb} avis)
        </Text>
      ) : <Doux>Pas encore d'avis.</Doux>}
      {!proprietaire && (
        <Bouton titre={`Noter ${prenom}`} onPress={() => router.push(session ? `/noter?fiche=${fiche.id}` : '/connexion')} />
      )}
      {!fiche.owner_id && (code ? (
        <Doux>Ton code : {code}. Mets ce code dans la bio de @{fiche.insta ?? instaNorm}, on valide sous peu.</Doux>
      ) : monInsta !== null ? (
        <View style={{ gap: 8 }}>
          <Champ label="Ton Instagram" icone="instagram" prefixe="@" placeholder="nom.utilisateur"
            value={monInsta} onChangeText={(v) => setMonInsta(v.replace(/^@+/, ''))}
            autoCapitalize="none" autoCorrect={false} valide={!!instaNorm}
            aide="Tu mettras un code dans sa bio pour prouver que c'est toi. Ta fiche sera alors reliée à ton Instagram." />
          <Bouton titre="Recevoir mon code" onPress={recuperer} desactive={!instaNorm} />
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={recuperer}>
          <Text style={{ color: C.accent, fontWeight: '700' }}>C'est toi ? Récupère ta fiche</Text>
        </Pressable>
      ))}
      <Erreur texte={erreur} />
      {avis.map((a) => (
        <AvisCard key={a.id} avis={a} actions={
          <View style={{ gap: 8 }}>
            {proprietaire && <Repondre avis={a} onFait={charger} />}
            <SignalerBouton cible={{ avis_id: a.id }} />
            {session && a.author_id !== session.user.id && <Bloquer auteur={a.author_id} onFait={charger} />}
          </View>
        } />
      ))}
      {proprietaire ? (confirmer ? (
        <View style={{ gap: 8 }}>
          <Doux>Ta fiche et tous ses avis seront supprimés, et elle ne pourra plus être recréée. Sûr ?</Doux>
          <Bouton titre="Oui, supprimer ma fiche" onPress={supprimer} />
          <Bouton titre="Annuler" secondaire onPress={() => setConfirmer(false)} />
        </View>
      ) : <Bouton titre="Supprimer ma fiche" secondaire onPress={() => setConfirmer(true)} />
      ) : <SignalerBouton cible={{ fiche_id: fiche.id }} />}
    </Ecran>
  );
}

// Ses avis disparaissent pour moi, et il ne peut plus noter ma fiche.
function Bloquer({ auteur, onFait }: { auteur: string; onFait: () => void }) {
  const { session } = useSession();
  const [erreur, setErreur] = useState<string | null>(null);
  const bloquer = async () => {
    const { error } = await supabase.from('blocages').insert({ bloqueur_id: session!.user.id, bloque_id: auteur });
    if (error) setErreur(messageErreur(error)); else onFait();
  };
  return (
    <>
      <Pressable accessibilityRole="button" onPress={bloquer}>
        <Text style={{ color: C.doux, fontSize: 13 }}>⊘ Bloquer cette personne</Text>
      </Pressable>
      <Erreur texte={erreur} />
    </>
  );
}

function Repondre({ avis, onFait }: { avis: Avis; onFait: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [texte, setTexte] = useState(avis.reponse?.texte ?? '');
  const [erreur, setErreur] = useState<string | null>(null);

  if (!ouvert) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setOuvert(true)}>
        <Text style={{ color: C.accent, fontWeight: '700', fontSize: 13 }}>{avis.reponse ? 'Modifier ma réponse' : 'Répondre'}</Text>
      </Pressable>
    );
  }
  const envoyer = async () => {
    const { error } = await supabase.from('reponses').upsert({ avis_id: avis.id, texte: texte.trim() });
    if (error) return setErreur(messageErreur(error));
    setOuvert(false); onFait();
  };
  return (
    <View style={{ gap: 8 }}>
      <Champ label={`Ta réponse · ${texte.length}/1000`} value={texte} onChangeText={setTexte} maxLength={1000} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Publier la réponse" onPress={envoyer} desactive={!texte.trim()} />
    </View>
  );
}
