import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { Bouton, C, Champ, Doux, Erreur } from './ui';

const MOTIFS = {
  harcelement: 'Harcèlement',
  faux: 'Faux / mensonger',
  mineur: 'Personne mineure',
  cest_moi: "C'est moi et je veux la supprimer",
  danger: 'Danger réel pour quelqu’un',
  autre: 'Autre',
} as const;
type Motif = keyof typeof MOTIFS;

// Québec d'abord (vision) ; à compléter quand on ouvrira d'autres pays.
const AIDE: [string, string, string][] = [
  ['911', 'Urgence : police, ambulance, pompiers', 'tel:911'],
  ['811', 'Info-Social (option 2) : parler à quelqu’un, 24 h/24', 'tel:811'],
  ['988', 'Crise suicidaire : appel ou texto, 24 h/24', 'tel:988'],
  ['1 800 363-9010', 'SOS violence conjugale, 24 h/24', 'tel:18003639010'],
];

function AideDanger() {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: '700', color: C.texte }}>Merci, la modération est prévenue en privé.</Text>
      <Text style={{ color: C.texte }}>Si quelqu’un est en danger maintenant, appelle :</Text>
      {AIDE.map(([num, quoi, tel]) => (
        <Text key={num} accessibilityRole="link" onPress={() => Linking.openURL(tel)} style={{ color: C.texte }}>
          <Text style={{ fontWeight: '800' }}>{num}</Text> · {quoi}
        </Text>
      ))}
    </View>
  );
}

export function SignalerBouton({ cible }: { cible: { fiche_id: string } | { avis_id: string } }) {
  const { session } = useSession();
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState<Motif | null>(null);
  const [detail, setDetail] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'merci'>('saisie');
  const [erreur, setErreur] = useState<string | null>(null);

  if (etat === 'merci' && motif === 'danger') return <AideDanger />;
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
              backgroundColor: motif === m ? C.accent : 'white' }}>
            <Text style={{ color: motif === m ? 'white' : C.texte, fontSize: 13 }}>{MOTIFS[m]}</Text>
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
