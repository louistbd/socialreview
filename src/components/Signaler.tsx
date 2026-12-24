import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { AIDE, OU, pays, type Pays } from '@/lib/aide';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { Action, Bouton, C, Champ, Erreur, F, Groupe, Info, Puce, T } from './ui';

const MOTIFS = {
  harcelement: 'Harcèlement',
  faux: 'Faux ou mensonger',
  mineur: 'Personne mineure',
  cest_moi: "C'est moi, je veux la supprimer",
  danger: 'Danger réel pour quelqu’un',
  autre: 'Autre',
} as const;
type Motif = keyof typeof MOTIFS;

// Les numéros du pays de la personne, ou des deux si on ne sait pas. L'autre pays reste à une touche : un fuseau peut mentir.
export function NumerosAide() {
  const [ici] = useState(pays);
  const [tous, setTous] = useState(!ici);
  const autre: Pays = ici === 'FR' ? 'CA' : 'FR';
  const liste: Pays[] = ici ? (tous ? [ici, autre] : [ici]) : ['FR', 'CA'];
  return (
    <View style={{ gap: 12 }}>
      <Text style={T.corps}>Si quelqu’un est en danger maintenant, appelle{'\u00a0'}:</Text>
      {liste.map((p) => (
        <View key={p} style={{ gap: 8 }}>
          <Text style={T.label}>{OU[p]}</Text>
          <Groupe>
            {AIDE[p].map(([num, quoi, lien]) => (
              <Pressable key={num} accessibilityRole="link" accessibilityLabel={`${lien.startsWith('sms') ? 'Écrire au' : 'Appeler le'} ${num}, ${quoi}`} onPress={() => Linking.openURL(lien)}
                style={({ pressed }) => [{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' }, pressed && { backgroundColor: C.haute }]}>
                <Text style={[T.corps, { fontFamily: F.demi, color: C.texte, textDecorationLine: 'underline' }]}>{num}</Text>
                <Text style={T.mention}>{quoi}</Text>
              </Pressable>
            ))}
          </Groupe>
        </View>
      ))}
      {!tous && <Action titre={autre === 'CA' ? 'Je suis au Canada' : 'Je suis en France'} onPress={() => setTous(true)} />}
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
