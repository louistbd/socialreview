import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { messageErreur } from '@/lib/erreurs';
import { enFrance } from '@/lib/lieu';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { Bouton, C, Champ, Erreur, F, Groupe, Info, Puce, T } from './ui';

const MOTIFS = {
  harcelement: 'Harcèlement',
  faux: 'Faux ou mensonger',
  mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer",
  danger: 'Danger réel pour quelqu’un',
  autre: 'Autre',
} as const;
type Motif = keyof typeof MOTIFS;

// Québec d'abord (vision), et la France ; à compléter quand on ouvrira d'autres pays.
const AIDE_QUEBEC: [string, string, string][] = [
  ['911', 'Urgence : police, ambulance, pompiers', 'tel:911'],
  ['811', 'Info-Social (option 2) : parler à quelqu’un, 24 h/24', 'tel:811'],
  ['988', 'Crise suicidaire : appel ou texto, 24 h/24', 'tel:988'],
  ['1 800 363-9010', 'SOS violence conjugale, 24 h/24', 'tel:18003639010'],
];
const AIDE_FRANCE: typeof AIDE_QUEBEC = [
  ['112', 'Urgence : police, SAMU, pompiers', 'tel:112'],
  ['114', 'Urgence par SMS, si tu ne peux pas parler', 'sms:114'],
  ['3114', 'Crise suicidaire, 24 h/24', 'tel:3114'],
  ['3919', 'Violences Femmes Info, 24 h/24', 'tel:3919'],
];
export const numeroUrgence = () => (enFrance() ? '112' : '911');

export function NumerosAide() {
  return (
    <View style={{ gap: 12 }}>
      <Text style={T.corps}>Si quelqu’un est en danger maintenant, appelle{'\u00a0'}:</Text>
      <Groupe>
        {(enFrance() ? AIDE_FRANCE : AIDE_QUEBEC).map(([num, quoi, tel]) => (
          <Pressable key={num} accessibilityRole="link" accessibilityLabel={`${tel.startsWith('sms') ? 'Écrire au' : 'Appeler le'} ${num}, ${quoi}`} onPress={() => Linking.openURL(tel)}
            style={({ pressed }) => [{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' }, pressed && { backgroundColor: C.haute }]}>
            <Text style={[T.corps, { fontFamily: F.demi, color: C.accent }]}>{num}</Text>
            <Text style={T.mention}>{quoi}</Text>
          </Pressable>
        ))}
      </Groupe>
    </View>
  );
}

// Contenu de la feuille « Signaler » (fiche ou avis). Visible seulement connecté.
export function Signaler({ cible, onFini, motif: motifInitial }: {
  cible: { fiche_id: string } | { avis_id: string }; onFini: () => void; motif?: Motif;
}) {
  const { session } = useSession();
  const [motif, setMotif] = useState<Motif | null>(motifInitial ?? null);
  const [detail, setDetail] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'merci'>('saisie');
  const [erreur, setErreur] = useState<string | null>(null);

  if (etat === 'merci') {
    return motif === 'danger' ? (
      <View style={{ gap: 12 }}>
        <Info texte="Merci, c'est transmis. On vérifie chaque signalement." />
        <NumerosAide />
      </View>
    ) : (
      <View style={{ gap: 16 }}>
        <Info texte="Merci, c'est transmis. On vérifie chaque signalement. La personne signalée ne saura pas que c'est toi." />
        <Bouton titre="Fermer" variante="secondaire" onPress={onFini} />
      </View>
    );
  }

  const envoyer = async () => {
    if (!motif || !session) return;
    setErreur(null); setEtat('envoi');
    // Pas de .select() : on ne peut pas relire ses signalements (réservé à l'admin).
    const { error } = await supabase.from('signalements')
      .insert({ ...cible, motif, detail: detail.trim() || null, reporter_id: session.user.id });
    if (error) { setErreur(messageErreur(error)); setEtat('saisie'); } else setEtat('merci');
  };

  return (
    <View style={{ gap: 16 }}>
      <Text style={T.doux}>Seule la modération voit ton signalement. Un avis signalé par 3 comptes d'au moins 3 jours est masqué en attendant.</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Motif" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(MOTIFS) as Motif[]).map((m) => (
          <Puce key={m} titre={MOTIFS[m]} choisie={motif === m} onPress={() => setMotif(m)} seule />
        ))}
      </View>
      {motif === 'danger' && <Text style={[T.doux, { color: C.texte }]}>N’écris pas le danger dans un avis public : décris-le ici, seule la modération le lira.</Text>}
      <Champ label="Détail" optionnel value={detail} onChangeText={setDetail} max={500} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Envoyer le signalement" onPress={envoyer} desactive={!motif} chargement={etat === 'envoi'} titreChargement="Envoi…" />
    </View>
  );
}
