import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Bouton, C, Champ, Doux, Ecran, Erreur, Titre } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { supabase } from '@/lib/supabase';

export default function Connexion() {
  const [inscription, setInscription] = useState(false);
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [majeur, setMajeur] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const valider = async () => {
    setErreur(null); setInfo(null); setChargement(true);
    const { data, error } = inscription
      ? await supabase.auth.signUp({ email: email.trim(), password: mdp, options: { data: { pseudo: pseudo.trim(), majeur } } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp });
    setChargement(false);
    if (error) return setErreur(messageErreur(error));
    if (!data.session) return setInfo('Compte créé ! Clique sur le lien reçu par e-mail, puis connecte-toi.');
    if (router.canGoBack()) router.back(); else router.replace('/');
  };

  return (
    <Ecran>
      <Titre>{inscription ? 'Créer un compte' : 'Se connecter'}</Titre>
      <Champ label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Champ label="Mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete={inscription ? 'new-password' : 'current-password'} />
      {inscription && (
        <>
          <Champ label="Pseudo (visible sur tes avis)" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" maxLength={20} />
          <Pressable onPress={() => setMajeur(!majeur)} accessibilityRole="checkbox" accessibilityLabel="J'ai 18 ans ou plus" accessibilityState={{ checked: majeur }}
            style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, color: majeur ? C.accent : C.doux }}>{majeur ? '☑' : '☐'}</Text>
            <Text style={{ color: C.texte, flexShrink: 1 }}>J'ai 18 ans ou plus</Text>
          </Pressable>
          <Text style={{ color: C.doux, fontSize: 12 }}>
            En créant ton compte, tu acceptes la <Link href="/charte" style={{ color: C.texte, textDecorationLine: 'underline' }}>charte</Link>.
          </Text>
        </>
      )}
      <Erreur texte={erreur} />
      {info && <Text style={{ color: C.texte }}>{info}</Text>}
      <Bouton titre={inscription ? 'Créer mon compte' : 'Se connecter'} onPress={valider} chargement={chargement}
        desactive={!email || !mdp || (inscription && (pseudo.trim().length < 3 || !majeur))} />
      <Pressable accessibilityRole="button" onPress={() => { setInscription(!inscription); setErreur(null); setInfo(null); }}>
        <Doux>{inscription ? 'Déjà un compte ? Se connecter' : 'Pas de compte ? En créer un'}</Doux>
      </Pressable>
      <Link href="/legal" style={{ color: C.doux, fontSize: 12 }}>Mentions légales et confidentialité</Link>
    </Ecran>
  );
}
