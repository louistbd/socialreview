import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from './Avatar';
import { useOuvrirNoter } from './Barres';
import { Bouton, C, Ligne, Section, T, useMarge } from './ui';
import { lireFiches, mesFiches } from '@/lib/identite';
import { recupereesSeulement } from '@/lib/reglages';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';
import { effacerVues, fichesVues } from '@/lib/vues';

export type Personne = Fiche & { nb?: number };

// Des gens à découvrir : seulement ceux qui ont dit oui dans Réglages (le même accord que le top), les derniers arrivés d'abord.
// Sans moi, ni ceux que j'ai déjà notés. null pendant le chargement ; vide si la base ne répond pas, l'écran le dit déjà.
export function useSuggestions() {
  const { session, loading } = useSession();
  const uid = session?.user.id;
  const [gens, setGens] = useState<Personne[] | null>(null);
  useFocusEffect(useCallback(() => {
    if (loading) return;
    let perime = false;
    (async () => {
      const [lues, miennes, notees] = await Promise.all([
        lireFiches((select, recuperees) => recuperees(supabase.from('fiches').select(select).eq('dans_le_top', true)).order('created_at', { ascending: false }).limit(30)),
        uid ? mesFiches(uid) : null,
        uid ? supabase.from('avis').select('fiche_id').eq('author_id', uid) : null,
      ]);
      const sans = new Set([...(miennes?.data ?? []), ...(notees?.data ?? []).map((a) => a.fiche_id as string)]);
      const fiches = ((lues.data ?? []) as unknown as Fiche[]).filter((f) => !sans.has(f.id)).slice(0, 12);
      const { data: stats } = fiches.length ? await supabase.from('fiche_stats').select('fiche_id, nb').in('fiche_id', fiches.map((f) => f.id)) : { data: [] };
      if (!perime) setGens(fiches.map((f) => ({ ...f, nb: stats?.find((s) => s.fiche_id === f.id)?.nb })));
    })();
    return () => { perime = true; };
  }, [uid, loading]));
  return gens;
}

// Les dernières fiches ouvertes, relues dans la base : une fiche retirée n'y est plus.
export function useVusRecemment() {
  const { session } = useSession();
  const uid = session?.user.id;
  const [vus, setVus] = useState<Personne[]>([]);
  useFocusEffect(useCallback(() => {
    if (!uid) return;
    let perime = false;
    (async () => {
      const ids = await fichesVues(uid);
      if (!ids.length) return void (!perime && setVus([]));
      const [lues, stats] = await Promise.all([
        lireFiches((select, recuperees) => { const r = supabase.from('fiches').select(select).in('id', ids); return recupereesSeulement ? recuperees(r) : r; }),
        supabase.from('fiche_stats').select('fiche_id, nb').in('fiche_id', ids),
      ]);
      const fiches = (lues.data ?? []) as unknown as Fiche[];
      if (!perime) setVus(ids.flatMap((id) => fiches.find((f) => f.id === id) ?? []).map((f) => ({ ...f, nb: stats.data?.find((s) => s.fiche_id === f.id)?.nb })));
    })();
    return () => { perime = true; };
  }, [uid]));
  return { vus: uid ? vus : [], effacer: () => { setVus([]); if (uid) effacerVues(uid); } };
}

const combien = (nb?: number) => (nb ? `${nb} avis` : 'Nouveau');

// Une personne dans une liste : résultats de Chercher (son @ et son lieu en entier, pour ne pas se tromper) et suggestions (`court`).
export const LignePersonne = ({ f, court }: { f: Personne; court?: boolean }) => (
  <Ligne gros titre={nomDe(f)} onPress={() => router.push(`/fiche/${f.id}`)} chevron={false}
    label={`${nomDe(f)}, ${f.nb ? `${f.nb} avis` : 'pas encore d’avis'}`}
    gauche={<Avatar nom={nomDe(f)} />}
    detail={(court ? f.ville?.nom : [f.nom && f.insta && `@${f.insta}`, lieu(f)].filter(Boolean).join(', ')) || undefined}
    droite={<Text style={T.mention}>{combien(f.nb)}</Text>} />
);

// La rangée glissée dans le fil de l'accueil : on touche la personne pour la lire, « Noter » pour la noter.
export function TuLesConnais({ gens }: { gens: Personne[] }) {
  const marge = useMarge();
  const noter = useOuvrirNoter();
  if (!gens.length) return null;
  return (
    <View style={{ gap: 8, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.bord }}>
      <Section titre="Tu les connais ?" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Des gens à noter"
        style={{ marginHorizontal: -marge, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: marge }}>
        {gens.map((f) => (
          <View key={f.id} style={{ width: 144, padding: 12, gap: 12, borderRadius: 12, backgroundColor: C.haute }}>
            <Pressable onPress={() => router.push(`/fiche/${f.id}`)} accessibilityRole="link" accessibilityLabel={`Voir la fiche de ${nomDe(f)}`}
              style={({ pressed }) => [{ alignItems: 'center', gap: 8 }, pressed && { opacity: 0.6 }]}>
              <Avatar nom={nomDe(f)} taille={64} />
              <View style={{ alignItems: 'center', maxWidth: '100%' }}>
                <Text style={T.nom} numberOfLines={1}>{nomDe(f)}</Text>
                <Text style={T.mention} numberOfLines={1}>{f.ville?.nom ?? combien(f.nb)}</Text>
              </View>
            </Pressable>
            <Bouton petit titre="Noter" label={`Noter ${nomDe(f)}`} onPress={() => noter(f.id)} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
