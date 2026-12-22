import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { Bouton, Champ, Ecran, Erreur, MAX_TITRE, T, Vide } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { lireLien } from '@/lib/recuperation';
import { supabase } from '@/lib/supabase';

// Ouvert par le lien « Mot de passe oublié ». La session du lien n'est prise qu'au moment d'enregistrer :
// ouvrir le lien ne change donc rien au compte connecté.
export default function NouveauMotDePasse() {
  const [lien] = useState(() => lireLien(
    Platform.OS === 'web' ? (typeof window === 'undefined' ? null : window.location.href) : Linking.getLinkingURL()));
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  if (!lien) {
    return (
      <Ecran>
        <Vide icone="alerte" titre="Ce lien ne marche plus" texte="Il a expiré ou a déjà servi. Demande un nouveau lien depuis l'écran de connexion."
          action="Aller à la connexion" onAction={() => router.replace('/connexion')} />
      </Ecran>
    );
  }

  const enregistrer = async () => {
    setErreur(null); setChargement(true);
    const s = await supabase.auth.setSession(lien);
    const error = s.error ?? (await supabase.auth.updateUser({ password: mdp })).error;
    setChargement(false);
    if (error) { haptique.erreur(); return setErreur(messageErreur(error)); }
    haptique.succes();
    router.replace('/moi');
  };

  return (
    <Ecran>
      <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>Choisis un nouveau mot de passe</Text>
      <Champ label="Nouveau mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete="new-password"
        textContentType="newPassword" aide="6 caractères au minimum." />
      <Erreur texte={erreur} />
      <Bouton titre="Enregistrer" onPress={enregistrer} chargement={chargement} titreChargement="Enregistrement…" desactive={mdp.length < 6} />
    </Ecran>
  );
}
