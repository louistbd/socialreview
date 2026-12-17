import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { Bouton, C, Champ, Doux, Erreur } from './ui';

const MOTIFS = {
  harcelement: 'Harcèlement',
  faux: 'Faux / mensonger',
  mineur: 'Personne mineure',
  cest_moi: "C'est moi et je veux la supprimer",
  autre: 'Autre',
} as const;
type Motif = keyof typeof MOTIFS;

export function SignalerBouton({ cible }: { cible: { fiche_id: string } | { avis_id: string } }) {
  const { session } = useSession();
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState<Motif | null>(null);
  const [detail, setDetail] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'merci'>('saisie');
  const [erreur, setErreur] = useState<string | null>(null);

  if (etat === 'merci') return <Doux>Merci, on regarde ça.</Doux>;

  if (!ouvert) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Signaler"
        onPress={() => (session ? setOuvert(true) : router.push('/connexion'))}>
        <Text style={{ color: C.doux, fontSize: 13 }}>⚑ Signaler</Text>
      </Pressable>
    );
  }

  const envoyer = async () => {
    if (!motif) return;
    setErreur(null); setEtat('envoi');
    // Pas de .select() : on ne peut pas relire ses signalements (réservé à l'admin).
    const { error } = await supabase.from('signalements')
      .insert({ ...cible, motif, detail: detail.trim() || null, reporter_id: session!.user.id });
    if (error) { setErreur(messageErreur(error)); setEtat('saisie'); } else setEtat('merci');
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontWeight: '700', color: C.texte }}>Pourquoi signales-tu ?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(Object.keys(MOTIFS) as Motif[]).map((m) => (
          <Pressable key={m} onPress={() => setMotif(m)} accessibilityRole="radio" accessibilityLabel={MOTIFS[m]}
            accessibilityState={{ selected: motif === m }}
            style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: C.bord,
              backgroundColor: motif === m ? C.accent : C.carte }}>
            <Text style={{ color: motif === m ? C.surAccent : C.texte, fontSize: 13 }}>{MOTIFS[m]}</Text>
          </Pressable>
        ))}
      </View>
      <Champ label="Détail (facultatif)" value={detail} onChangeText={setDetail} maxLength={500} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Envoyer le signalement" onPress={envoyer} desactive={!motif} chargement={etat === 'envoi'} />
      <Bouton titre="Annuler" secondaire onPress={() => setOuvert(false)} />
    </View>
  );
}
