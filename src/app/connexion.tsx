import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '@/components/Logo';
import { Action, Bouton, BoutonIcone, C, Case, Champ, Erreur, F, Info, MAX_TITRE, T, useMarge } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { suiteSure } from '@/lib/recuperation';
import { AVIS_STOCKAGE } from '@/lib/stockage';
import { supabase } from '@/lib/supabase';
import { VERSION_TEXTES } from '@/lib/versionTextes';

// À l'inscription seulement : d'anciens comptes ont un mot de passe plus court. Même valeur dans nouveau-mot-de-passe.tsx.
const MDP_MIN = 8;

export default function Connexion() {
  const params = useLocalSearchParams<{ mode?: string; suite?: string; '#'?: string }>();
  const navigation = useNavigation<{ setParams: (p: { '#'?: string }) => void }>();
  const { top, bottom } = useSafeAreaInsets();
  const marge = useMarge();
  // Première visite : « Noter » mène ici. On dit pourquoi, et on propose d'abord de créer le compte.
  const pourNoter = !!params.suite?.startsWith('/noter');
  const [inscription, setInscription] = useState(params.mode ? params.mode === 'inscription' : pourNoter);
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [majeur, setMajeur] = useState(false);
  const [charte, setCharte] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // Retour du courriel de confirmation : Supabase ajoute des jetons après le « # ». On ne s'en sert pas, et on les ôte de l'adresse.
  const ancre = params['#'];
  const [info, setInfo] = useState<string | null>(() => (ancre?.includes('access_token=') ? 'Courriel confirmé. Connecte-toi pour continuer.' : null));
  useEffect(() => { if (Platform.OS === 'web' && ancre) navigation.setParams({ '#': undefined }); }, [ancre, navigation]);
  const [chargement, setChargement] = useState(false);
  const [essaye, setEssaye] = useState(false);

  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pseudoOk = /^[A-Za-z0-9_.]{3,20}$/.test(pseudo.trim());
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const valider = async () => {
    if (chargement) return;
    if (manque.length) { haptique.erreur(); return setEssaye(true); }
    setErreur(null); setInfo(null); setChargement(true);
    // S'il faut confirmer son courriel, le lien reçu ramène ici, et « Note-moi » n'est pas perdu.
    const reprise = suiteSure(params.suite);
    const emailRedirectTo = Linking.createURL('/connexion', { queryParams: { mode: 'connexion', ...(reprise && { suite: reprise }) } });
    const { data, error } = inscription
      ? await supabase.auth.signUp({ email: email.trim(), password: mdp, options: { emailRedirectTo, data: { pseudo: pseudo.trim(), majeur, charte, version_textes: VERSION_TEXTES } } })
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
    if (!emailOk) return setErreur('Écris ton courriel au-dessus, puis touche «\u00a0Mot de passe oublié\u00a0».');
    if (chargement) return;
    setChargement(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('/nouveau-mot-de-passe') });
    setChargement(false);
    if (error) { haptique.erreur(); return setErreur(messageErreur(error)); }
    // On ne dit pas si le compte existe.
    setInfo('Si un compte existe avec ce courriel, tu vas recevoir un lien pour changer ton mot de passe. Regarde aussi tes indésirables.');
  };

  const manque = inscription
    ? [!emailOk && 'un courriel valide', mdp.length < MDP_MIN && `un mot de passe de ${MDP_MIN} caractères ou plus`, !pseudoOk && (pseudo ? 'un pseudo valide' : 'un pseudo'),
      !majeur && 'la confirmation de tes 18 ans', !charte && "l'accord avec la charte et les conditions"].filter(Boolean)
    : [!email.trim() && 'ton courriel', !mdp && 'ton mot de passe'].filter(Boolean);

  const commence = !!(email || mdp || pseudo);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.fond }}>
      <View style={{ paddingTop: top + 6, paddingHorizontal: 8, flexDirection: 'row' }}>
        <BoutonIcone nom="fermer" label="Fermer" onPress={fermer} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: marge, paddingBottom: 32 + bottom, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 440, gap: 20 }}>
          <View style={{ gap: 10, paddingTop: 8 }}>
            <View style={{ marginBottom: 14 }}><Logo taille={28} /></View>
            <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>{inscription ? 'Crée ton compte' : 'Connecte-toi'}</Text>
            <Text style={[T.corps, { color: C.doux }]}>
              {pourNoter ? 'Sur Avisé, chaque avis est signé : il te faut un compte pour noter. ' : ''}
              {inscription ? 'Ton pseudo est public, ton courriel reste privé.' : pourNoter ? '' : 'Pour noter, voir toutes les fiches et gérer la tienne.'}
            </Text>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: C.carte, borderRadius: 14, padding: 4 }}>
            {[false, true].map((ins) => (
              <Pressable key={String(ins)} accessibilityRole="tab" accessibilityState={{ selected: inscription === ins }} aria-selected={inscription === ins}
                onPress={() => { setInscription(ins); setErreur(null); setInfo(null); }}
                style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: inscription === ins ? C.haute : 'transparent' }}>
                <Text style={[T.label, { fontFamily: inscription === ins ? F.demi : F.moyen, color: inscription === ins ? C.texte : C.doux }]}>
                  {ins ? 'Créer un compte' : 'Se connecter'}
                </Text>
              </Pressable>
            ))}
          </View>

          {AVIS_STOCKAGE && <Info texte={AVIS_STOCKAGE} />}
          <Champ label="Courriel" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" onSubmitEditing={valider} />
          <Champ label="Mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete={inscription ? 'new-password' : 'current-password'}
            onSubmitEditing={valider} aide={inscription ? `${MDP_MIN} caractères au minimum.` : undefined} />
          {!inscription && <Action titre="Mot de passe oublié ?" onPress={oublie} />}
          {inscription && (
            <>
              <Champ label="Pseudo" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" autoCorrect={false} maxLength={20}
                valide={pseudoOk} aide="Visible sur tes avis. De 3 à 20 lettres, chiffres, points ou tirets bas."
                erreur={pseudo.length >= 3 && !pseudoOk ? 'Sans espace ni accent : lettres, chiffres, points ou tirets bas.' : null} />
              <View>
                <Case coche={majeur} onChange={setMajeur} label="J'ai 18 ans ou plus" />
                {/* Une seule case pour les deux textes ; la clé `charte: true` du contrat vaut pour les deux. */}
                <Case coche={charte} onChange={setCharte} label="J'ai lu et j'accepte la charte et les conditions d'utilisation" />
                {/* Hors de la case : un lien dans une case à cocher est invisible pour un lecteur d'écran. */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, paddingLeft: 38 }}>
                  <Action titre="Lire la charte" onPress={() => router.push('/charte')} />
                  <Action titre="Lire les conditions" onPress={() => router.push('/conditions')} />
                </View>
                <Text style={T.mention}>Tes données servent à faire marcher Avisé et à le modérer. Elles sont hébergées aux États-Unis. Tu peux les consulter, les corriger ou supprimer ton compte.</Text>
                <Action titre="Lire la politique de confidentialité" onPress={() => router.push('/legal')} />
              </View>
            </>
          )}
          <Erreur texte={erreur} />
          <Info texte={info} />
          {manque.length > 0 && !chargement && (commence || essaye) && (
            <Text accessibilityLiveRegion="polite" style={[T.mention, { textAlign: 'center' }]}>Il manque {manque.join(', ')}.</Text>
          )}
          {/* Formulaire vide : le bouton reste vif, et y toucher dit ce qu'il faut remplir. */}
          <Bouton titre={inscription ? 'Créer mon compte' : 'Se connecter'} onPress={valider} chargement={chargement}
            titreChargement={inscription ? 'Création…' : 'Connexion…'} desactive={manque.length > 0 && commence} />
          <Pressable accessibilityRole="link" onPress={() => router.push('/retrait')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={[T.mention, { textAlign: 'center', textDecorationLine: 'underline' }]}>Une fiche parle de toi ? Demande son retrait</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.push('/legal')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={[T.mention, { textAlign: 'center', textDecorationLine: 'underline' }]}>Confidentialité et mentions légales</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
