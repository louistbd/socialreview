import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, Text } from 'react-native';
import { Icone } from './Icone';
import { pays } from '@/lib/aide';
import { supabase } from '@/lib/supabase';
import type { Ville } from '@/lib/types';
import { regionEtPays } from '@/lib/villes';
import { C, Champ, Feuille, Groupe, Ligne, T } from './ui';

// Recherche de ville dès 2 lettres (GeoNames, via la RPC chercher_villes).
export function useVilles(texte: string, actif = true) {
  const [villes, setVilles] = useState<Ville[] | null>(null);
  const [etat, setEtat] = useState<'repos' | 'chargement' | 'erreur'>('repos');
  useEffect(() => {
    const t = texte.trim();
    const court = !actif || t.length < 2;
    let actuel = true;
    const minuteur = setTimeout(async () => {
      if (court) { setVilles(null); setEtat('repos'); return; }
      setEtat('chargement');
      const { data, error } = await supabase.rpc('chercher_villes', { p_texte: t });
      if (!actuel) return;
      setVilles(error ? null : (data as Ville[]) ?? []);
      setEtat(error ? 'erreur' : 'repos');
    }, court ? 0 : 250);
    return () => { actuel = false; clearTimeout(minuteur); };
  }, [texte, actif]);
  return { villes, etat };
}

export function ChoixVille({ onChoix, label = 'Ville', aide }: { onChoix: (v: Ville) => void; label?: string; aide?: string }) {
  const [texte, setTexte] = useState('');
  const { villes, etat } = useVilles(texte);
  return (
    <>
      <Champ label={label} icone="lieu" value={texte} onChangeText={setTexte} autoCorrect={false} autoComplete="off"
        chargement={etat === 'chargement'} returnKeyType="search"
        erreur={etat === 'erreur' ? 'La recherche de villes ne répond pas. Vérifie ta connexion et réessaie.' : null}
        aide={aide ?? (texte.trim().length < 2 ? 'Tape au moins 2 lettres, puis choisis dans la liste.' : undefined)} />
      {villes && (villes.length ? (
        <Groupe>
          {villes.map((v) => <Ligne key={v.id} titre={v.nom} detail={regionEtPays(v)} onPress={() => onChoix(v)} chevron={false} />)}
          <Text style={[T.mention, { paddingVertical: 10 }]}>
            Villes : <Text style={{ textDecorationLine: 'underline' }} accessibilityRole="link"
              onPress={() => Linking.openURL('https://www.geonames.org')}>GeoNames</Text>, licence CC BY 4.0
          </Text>
        </Groupe>
      ) : (
        <Text style={T.doux}>Aucune ville ne correspond à « {texte.trim()} ». Vérifie l'orthographe ou essaie une ville proche.</Text>
      ))}
    </>
  );
}

// La ville proposée pour une nouvelle fiche : Paris en France, Montréal ailleurs, puis la dernière choisie.
export type VilleCourte = { id: number; nom: string };
const CLE_VILLE = 'avise.ville-accueil';
let parDefaut: VilleCourte | null = null;
export function useVilleProposee() {
  const [ville, setVille] = useState<VilleCourte | null | undefined>(undefined);
  useFocusEffect(useCallback(() => {
    (async () => {
      const gardee = await AsyncStorage.getItem(CLE_VILLE).catch(() => null);
      if (gardee) return setVille((v) => (v && JSON.stringify(v) === gardee ? v : JSON.parse(gardee)));
      if (!parDefaut) {
        const enFrance = pays() === 'FR';
        const { data } = await supabase.rpc('chercher_villes', { p_texte: enFrance ? 'Paris' : 'Montréal' });
        const v = (data as Ville[] | null)?.find((x) => x.pays === (enFrance ? 'FR' : 'CA'));
        parDefaut = v ? { id: v.id, nom: v.nom } : null;
      }
      setVille((v) => (v === undefined ? parDefaut : v));
    })();
  }, []));
  const choisir = (v: VilleCourte) => { setVille(v); AsyncStorage.setItem(CLE_VILLE, JSON.stringify(v)).catch(() => {}); };
  return [ville, choisir] as const;
}

// La puce « Montréal ⌄ » : la toucher ouvre une feuille de recherche de ville. `partout` permet aussi de n'en choisir aucune.
type PropsPuce = { ville: VilleCourte | null | undefined } & ({ partout: true; onChoix: (v: VilleCourte | null) => void } | { partout?: false; onChoix: (v: VilleCourte) => void });
export function PuceVille({ ville, ...p }: PropsPuce) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOuvert(true)} accessibilityRole="button" accessibilityLabel={`Ville : ${ville?.nom ?? 'partout'}. Changer de ville`}
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, minWidth: 44 }, pressed && { opacity: 0.6 }]}>
        <Text style={T.nom}>{ville === undefined ? '…' : ville?.nom ?? 'Partout'}</Text>
        <Icone nom="bas" taille={16} couleur={C.texte} />
      </Pressable>
      <Feuille visible={ouvert} onClose={() => setOuvert(false)} titre="Choisir une ville">
        {p.partout && ville && <Ligne titre="Partout" onPress={() => { p.onChoix(null); setOuvert(false); }} />}
        <ChoixVille onChoix={(v) => { p.onChoix({ id: v.id, nom: v.nom }); setOuvert(false); }} />
      </Feuille>
    </>
  );
}
