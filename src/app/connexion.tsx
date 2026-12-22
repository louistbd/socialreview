import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '@/components/Logo';
import { Action, Bouton, BoutonIcone, C, Case, Champ, Erreur, F, Info, T, useMarge } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { suiteSure } from '@/lib/recuperation';
import { supabase } from '@/lib/supabase';

const lienStyle = { color: C.accent, textDecorationLine: 'underline' as const };

export default function Connexion() {
  const params = useLocalSearchParams<{ mode?: string; suite?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const marge = useMarge();
  const [inscription, setInscription] = useState(params.mode === 'inscription');
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [majeur, setMajeur] = useState(false);
  const [charte, setCharte] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pseudoOk = /^[A-Za-z0-9_.]{3,20}$/.test(pseudo.trim());
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const valider = async () => {
    setErreur(null); setInfo(null); setChargement(true);
    const { data, error } = inscription
      ? await supabase.auth.signUp({ email: email.trim(), password: mdp, options: { data: { pseudo: pseudo.trim(), majeur, charte } } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp });
    setChargement(false);
    if (error) { haptique.erreur(); return setErreur(messageErreur(error)); }
    haptique.succes();
    if (!data.session) return setInfo('Compte créé. Ouvre le lien reçu par courriel, puis connecte-toi.');
    // Venu de « Noter » sans compte : on reprend là où la personne voulait aller.
    const suite = suiteSure(params.suite);
    if (suite) router.replace(suite as Href); else fermer();
  };

  const oublie = async () => {
    setErreur(null); setInfo(null);
    if (!emailOk) return setErreur('Écris ton courriel au-dessus, puis touche « Mot de passe oublié ».');
    if (chargement) return;
    setChargement(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('/nouveau-mot-de-passe') });
    setChargement(false);
    if (error) { haptique.erreur(); return setErreur(messageErreur(error)); }
    // On ne dit pas si le compte existe.
    setInfo('Si un compte existe avec ce courriel, tu vas recevoir un lien pour changer ton mot de passe. Regarde aussi tes indésirables.');
  };

  const manque = inscription
    ? [!emailOk && 'un courriel valide', mdp.length < 6 && 'un mot de passe de 6 caractères ou plus', !pseudoOk && (pseudo ? 'un pseudo valide' : 'un pseudo'),
      !majeur && 'la confirmation de tes 18 ans', !charte && "l'accord avec la charte et les conditions"].filter(Boolean)
    : [!email.trim() && 'ton courriel', !mdp && 'ton mot de passe'].filter(Boolean);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.fond }}>
      <View style={{ paddingTop: top + 6, paddingHorizontal: 8, flexDirection: 'row' }}>
        <BoutonIcone nom="fermer" label="Fermer" onPress={fermer} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: marge, paddingBottom: 32 + bottom, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 440, gap: 20 }}>
          <View style={{ gap: 10, paddingTop: 8 }}>
            <View style={{ marginBottom: 14 }}><Logo taille={28} /></View>
            <Text accessibilityRole="header" style={T.grand}>{inscription ? 'Crée ton compte' : 'Connecte-toi'}</Text>
            <Text style={T.doux}>{inscription ? 'Ton pseudo signe tes avis. Ton courriel reste privé.' : 'Pour noter, voir toutes les fiches et gérer la tienne. Pas encore de compte ? Crée-le en trente secondes.'}</Text>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: C.carte, borderRadius: 14, padding: 4 }}>
            {[false, true].map((ins) => (
              <Pressable key={String(ins)} accessibilityRole="tab" accessibilityState={{ selected: inscription === ins }}
                onPress={() => { setInscription(ins); setErreur(null); setInfo(null); }}
                style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: inscription === ins ? C.haute : 'transparent' }}>
                <Text style={[T.label, { fontFamily: inscription === ins ? F.demi : F.moyen, color: inscription === ins ? C.texte : C.doux }]}>
                  {ins ? 'Créer un compte' : 'Se connecter'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Champ label="Courriel" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
          <Champ label="Mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete={inscription ? 'new-password' : 'current-password'}
            aide={inscription ? '6 caractères au minimum.' : undefined} />
          {!inscription && <Action titre="Mot de passe oublié ?" onPress={oublie} />}
          {inscription && (
            <>
              <Champ label="Pseudo" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" autoCorrect={false} maxLength={20}
                valide={pseudoOk} aide="Visible sur tes avis. De 3 à 20 lettres, chiffres, points ou tirets bas."
                erreur={pseudo.length >= 3 && !pseudoOk ? 'Sans espace ni accent : lettres, chiffres, points ou tirets bas.' : null} />
              <View>
                <Case coche={majeur} onChange={setMajeur} label="J'ai 18 ans ou plus" />
                {/* Une seule case pour les deux textes ; la clé `charte: true` du contrat vaut pour les deux. */}
                <Case coche={charte} onChange={setCharte} label="J'ai lu et j'accepte la charte et les conditions d'utilisation">
                  <Text style={T.corps}>
                    J'ai lu et j'accepte la{' '}
                    <Text accessibilityRole="link" onPress={() => router.push('/charte')} style={lienStyle}>charte</Text>
                    {' '}et les{' '}
                    <Text accessibilityRole="link" onPress={() => router.push('/conditions')} style={lienStyle}>conditions d'utilisation</Text>
                  </Text>
                </Case>
              </View>
            </>
          )}
          <Erreur texte={erreur} />
          <Info texte={info} />
          {manque.length > 0 && !chargement && !!(email || mdp) && (
            <Text style={[T.mention, { textAlign: 'center' }]}>Il manque {manque.join(', ')}.</Text>
          )}
          <Bouton titre={inscription ? 'Créer mon compte' : 'Se connecter'} onPress={valider} chargement={chargement}
            titreChargement={inscription ? 'Création…' : 'Connexion…'} desactive={manque.length > 0} />
          <Text style={[T.mention, { textAlign: 'center' }]}>
            <Text accessibilityRole="link" onPress={() => router.push('/legal')} style={{ textDecorationLine: 'underline' }}>Confidentialité et mentions légales</Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
