import { Link, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { Etoiles } from '@/components/Etoiles';
import { Bouton, C, Carte, Champ, Doux, Ecran } from '@/components/ui';
import { escapeLike } from '@/lib/recherche';
import { supabase } from '@/lib/supabase';
import { SELECT_AVIS, SELECT_FICHE, type Avis, type Fiche, type Stats } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';

type Resultat = Fiche & { stats?: Stats };

export default function Accueil() {
  const { session } = useSession();
  const [q, setQ] = useState('');
  const [fil, setFil] = useState<Avis[]>([]);
  const [resultats, setResultats] = useState<Resultat[] | null>(null);

  // Rechargé à chaque retour sur l'accueil, sinon un avis publié ou modifié n'y apparaît pas.
  useFocusEffect(useCallback(() => {
    supabase.from('avis').select(`${SELECT_AVIS}, fiche:fiches(id, nom, insta)`)
      .order('created_at', { ascending: false }).limit(30)
      .then(({ data }) => setFil((data as unknown as Avis[]) ?? []));
  }, []));

  useEffect(() => {
    const texte = q.trim().replace(/^@/, '');
    let perime = false;
    const t = setTimeout(async () => {
      if (!texte) return setResultats(null);
      const motif = `%${escapeLike(texte)}%`;
      const [parNom, parInsta] = await Promise.all([
        supabase.from('fiches').select(SELECT_FICHE).ilike('nom', motif).limit(20),
        supabase.from('fiches').select(SELECT_FICHE).ilike('insta', motif).limit(20),
      ]);
      const fiches = [...(parNom.data ?? []), ...(parInsta.data ?? [])]
        .filter((f, i, tous) => tous.findIndex((g) => g.id === f.id) === i).slice(0, 20) as unknown as Fiche[];
      const { data: stats } = await supabase.from('fiche_stats').select('*').in('fiche_id', fiches.map((f) => f.id));
      // Une réponse lente ne doit pas remplacer celle d'une recherche plus récente.
      if (perime) return;
      setResultats(fiches.map((f) => ({ ...f, stats: (stats as Stats[] | null)?.find((s) => s.fiche_id === f.id) })));
    }, texte ? 300 : 0);
    return () => { perime = true; clearTimeout(t); };
  }, [q]);

  return (
    <Ecran>
      <Stack.Screen options={{
        headerRight: () => (
          <Link href={session ? '/compte' : '/connexion'} style={{ color: C.accent, fontWeight: '700', paddingHorizontal: 8 }}>
            {session ? 'Mon compte' : 'Connexion'}
          </Link>
        ),
      }} />
      <Champ label="Chercher quelqu'un" placeholder="Nom ou @insta" value={q} onChangeText={setQ} autoCapitalize="none" />
      <Bouton titre="+ Noter quelqu'un" onPress={() => router.push(session ? '/noter' : '/connexion')} />

      {resultats ? (
        resultats.length === 0 ? <Doux>Aucun résultat. Crée sa fiche avec « Noter quelqu'un ».</Doux> :
        resultats.map((f) => (
          <Pressable key={f.id} accessibilityRole="link" onPress={() => router.push(`/fiche/${f.id}`)}>
            <Carte>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontWeight: '700', color: C.texte, flexShrink: 1 }}>
                  {f.nom}{f.insta ? `  @${f.insta}` : ''}
                </Text>
                {f.stats && <Etoiles valeur={Number(f.stats.moyenne)} />}
              </View>
              <Doux>{lieu(f)}{f.stats ? ` · ${f.stats.nb} avis` : ''}</Doux>
            </Carte>
          </Pressable>
        ))
      ) : (
        <>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.texte }}>Derniers avis</Text>
          {fil.length === 0 && <Doux>Aucun avis pour l'instant. Sois le premier !</Doux>}
          {fil.map((a) => <AvisCard key={a.id} avis={a} avecFiche />)}
        </>
      )}
    </Ecran>
  );
}
