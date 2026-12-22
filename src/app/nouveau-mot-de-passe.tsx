import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text } from 'react-native';
import { Bouton, Champ, Ecran, Erreur, F, MAX_TITRE, T, Vide } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { lireLien, type LienRecu } from '@/lib/recuperation';
import { supabase } from '@/lib/supabase';

const MDP_MIN = 8; // même valeur à l'inscription (connexion.tsx)

// Le courriel écrit dans le jeton du lien, pas encore vérifié : `enregistrer` le compare au compte réellement ouvert.
function courrielDuLien(jeton: string): string | null {
  try {
    const octets = atob(jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
    const { email } = JSON.parse(decodeURIComponent([...octets].map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
    return typeof email === 'string' && email ? email : null;
  } catch { return null; }
}

// Gardé en mémoire, jamais sur l'appareil : si l'écran est redessiné (fenêtre élargie), l'adresse n'a déjà plus les jetons.
let lienLu: LienRecu = null;
const prendreLien = () => {
  const recu = lireLien(Platform.OS === 'web' ? (typeof window === 'undefined' ? null : window.location.href) : Linking.getLinkingURL());
  return (lienLu = recu ?? lienLu);
};

// Ouvert par le lien « Mot de passe oublié ». La session du lien n'est prise qu'au moment d'enregistrer :
// ouvrir le lien ne change donc rien au compte connecté.
export default function NouveauMotDePasse() {
  const [lien, setLien] = useState(prendreLien);
  // Web : une fois lus, les jetons quittent l'adresse, donc l'historique du navigateur. Par le routeur, pour qui ce qui suit
  // le « # » est un paramètre de l'écran : après un history.replaceState fait à la main, il remet l'adresse complète.
  // Et pas router.setParams, qui viserait la route racine.
  const navigation = useNavigation<{ setParams: (p: { '#'?: string }) => void }>();
  const { '#': ancre } = useLocalSearchParams<{ '#'?: string }>();
  useEffect(() => { if (Platform.OS === 'web' && ancre) navigation.setParams({ '#': undefined }); }, [ancre, navigation]);
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  // Le mot de passe est changé, mais les autres appareils n'ont pas pu être déconnectés.
  const [resteAilleurs, setResteAilleurs] = useState(false);

  if (!lien) {
    return (
      <Ecran>
        <Vide icone="alerte" titre="Ce lien ne marche plus" texte="Il a expiré ou a déjà servi. Demande un nouveau lien depuis l'écran de connexion."
          action="Aller à la connexion" onAction={() => router.replace('/connexion')} />
      </Ecran>
    );
  }

  // Quelqu'un d'autre était peut-être connecté : le nouveau mot de passe ne suffit pas à le faire sortir.
  const deconnecterAilleurs = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'others' }).catch((e: Error) => ({ error: e }));
    setChargement(false);
    if (error) { haptique.erreur(); return setResteAilleurs(true); }
    haptique.succes();
    router.replace('/moi');
  };

  const enregistrer = async () => {
    setErreur(null); setChargement(true);
    if (resteAilleurs) return deconnecterAilleurs();
    const s = await supabase.auth.setSession(lien);
    // Le compte ouvert doit être celui affiché ; sinon, on ressort aussitôt.
    if (!s.error && s.data.user?.email !== courrielDuLien(lien.access_token)) {
      lienLu = null;
      await supabase.auth.signOut({ scope: 'local' });
      setChargement(false); haptique.erreur();
      return setLien(null);
    }
    const error = s.error ?? (await supabase.auth.updateUser({ password: mdp })).error;
    if (error) { setChargement(false); haptique.erreur(); return setErreur(messageErreur(error)); }
    lienLu = null; // Il a servi.
    await deconnecterAilleurs();
  };

  if (resteAilleurs) {
    return (
      <Ecran>
        <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>Mot de passe changé</Text>
        <Text accessibilityLiveRegion="polite" style={T.corps}>
          Par contre, on n&apos;a pas pu déconnecter tes autres appareils. Ils sont peut-être encore ouverts sur ton compte.
        </Text>
        <Bouton titre="Déconnecter mes autres appareils" onPress={enregistrer} chargement={chargement} titreChargement="Déconnexion…" />
        <Bouton titre="Continuer sans le faire" variante="secondaire" onPress={() => router.replace('/moi')} desactive={chargement} />
      </Ecran>
    );
  }

  const courriel = courrielDuLien(lien.access_token);
  return (
    <Ecran>
      <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>Choisis un nouveau mot de passe</Text>
      {courriel && <Text style={T.corps}>Pour le compte <Text style={{ fontFamily: F.demi }}>{courriel}</Text>. Ce n&apos;est pas le tien ? Ferme cette page.</Text>}
      <Champ label="Nouveau mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete="new-password"
        textContentType="newPassword" aide={`${MDP_MIN} caractères au minimum. Tes autres appareils seront déconnectés.`} />
      <Erreur texte={erreur} />
      <Bouton titre="Enregistrer" onPress={enregistrer} chargement={chargement} titreChargement="Enregistrement…" desactive={mdp.length < MDP_MIN} />
    </Ecran>
  );
}
