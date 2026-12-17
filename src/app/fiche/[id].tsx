import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { Etoiles } from '@/components/Etoiles';
import { Bouton, C, Doux, Ecran, Titre } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { SELECT_AVIS, type Avis, type Fiche, type Stats } from '@/lib/types';
import { useSession } from '@/lib/useSession';

export default function FichePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  const [stats, setStats] = useState<Stats | null>(null);
  const [avis, setAvis] = useState<Avis[]>([]);

  const charger = useCallback(async () => {
    const [f, s, a] = await Promise.all([
      supabase.from('fiches').select('id, nom, insta, region, owner_id').eq('id', id).maybeSingle(),
      supabase.from('fiche_stats').select('*').eq('fiche_id', id).maybeSingle(),
      supabase.from('avis').select(`${SELECT_AVIS}, reponse:reponses(texte)`).eq('fiche_id', id)
        .order('created_at', { ascending: false }),
    ]);
    setFiche(f.data as Fiche | null);
    setStats(s.data as Stats | null);
    setAvis((a.data as unknown as Avis[]) ?? []);
  }, [id]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  if (fiche === undefined) return <Ecran><Doux>Chargement…</Doux></Ecran>;
  if (fiche === null) return <Ecran><Doux>Cette fiche n'existe pas ou a été supprimée.</Doux></Ecran>;

  const proprietaire = session?.user.id === fiche.owner_id;
  const prenom = fiche.nom.split(' ')[0];

  return (
    <Ecran>
      <Stack.Screen options={{ title: fiche.nom }} />
      <Titre>{fiche.nom}</Titre>
      <Doux>{fiche.insta ? `@${fiche.insta} · ` : ''}{fiche.region}</Doux>
      {stats ? (
        <Text style={{ color: C.texte }}>
          <Etoiles valeur={Number(stats.moyenne)} taille={24} />  {String(stats.moyenne).replace('.', ',')} ({stats.nb} avis)
        </Text>
      ) : <Doux>Pas encore d'avis.</Doux>}
      {!proprietaire && (
        <Bouton titre={`Noter ${prenom}`} onPress={() => router.push(session ? `/noter?fiche=${fiche.id}` : '/connexion')} />
      )}
      {avis.map((a) => <AvisCard key={a.id} avis={a} />)}
    </Ecran>
  );
}
