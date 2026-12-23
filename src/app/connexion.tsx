import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConsigneEssai } from '@/components/Essai';
import { Logo } from '@/components/Logo';
import { Action, Bouton, BoutonIcone, C, Case, Champ, Erreur, F, Info, MAX_TITRE, Note, T, useMarge } from '@/components/ui';
import { Trombine } from '@/components/Visage';
import { useEchap } from '@/components/useEchap';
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
  useEchap(fermer);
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
      <View style={{ paddingTop: top + 6, paddingHorizontal: 8, width: '100%', maxWidth: 600, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <BoutonIcone nom="fermer" label="Fermer" onPress={fermer} />
        <Logo taille={24} />
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: marge, paddingBottom: 32 + bottom, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 440, gap: 20 }}>
          <View style={{ gap: 8, paddingTop: 16 }}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={T.grand}>{inscription ? 'Crée ton compte' : 'Connecte-toi'}</Text>
            {pourNoter && <Text style={T.corps}>Chaque avis est signé d'un pseudo, alors il te faut un compte pour noter.</Text>}
          </View>
          {inscription && <ConsigneEssai />}

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1.5, borderBottomColor: C.bord }}>
            {[false, true].map((ins) => (
              <Pressable key={String(ins)} accessibilityRole="tab" accessibilityState={{ selected: inscription === ins }} aria-selected={inscription === ins}
                onPress={() => { setInscription(ins); setErreur(null); setInfo(null); }}
                style={{ flex: 1, minHeight: 48, marginBottom: -1.5, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: inscription === ins ? C.texte : 'transparent' }}>
                <Text style={[T.label, { fontFamily: inscription === ins ? F.demi : F.moyen, color: inscription === ins ? C.texte : C.doux }]}>
                  {ins ? 'Créer un compte' : 'Se connecter'}
                </Text>
              </Pressable>
            ))}
          </View>

          {AVIS_STOCKAGE && <Note>{AVIS_STOCKAGE}</Note>}
          {/* Le pseudo d'abord : c'est la seule chose qu'on choisit, le reste est de la plomberie. Il dessine déjà sa tête. */}
          {inscription && (
            <View style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
            <Champ label="Pseudo" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" autoCorrect={false} maxLength={20} grand onSubmitEditing={valider}
              valide={pseudoOk} aide={pseudoOk ? `Tes avis seront signés ${pseudo.trim()}.` : 'Il signe tes avis, tout le monde le voit. Au moins 3 lettres ou chiffres.'}
              erreur={pseudo.length >= 3 && !pseudoOk ? 'Sans espace ni accent : lettres, chiffres, points ou tirets bas.' : null} />
            </View>
            <View style={{ marginTop: 28 }}><Trombine nom={pseudo.trim() || '?'} taille={60} /></View>
            </View>
          )}
          <Champ label="Courriel" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" onSubmitEditing={valider}
            aide={inscription ? 'Il reste privé.' : undefined} />
          <Champ label="Mot de passe" value={mdp} onChangeText={setMdp} secureTextEntry autoComplete={inscription ? 'new-password' : 'current-password'}
            onSubmitEditing={valider} aide={inscription ? `${MDP_MIN} caractères au minimum.` : undefined} />
          {!inscription && <Action titre="Mot de passe oublié ?" onPress={oublie} />}
          {inscription && (
            <>
              <View>
                <Case coche={majeur} onChange={setMajeur} label="J'ai 18 ans ou plus" />
                {/* Une seule case pour les deux textes ; la clé `charte: true` du contrat vaut pour les deux. */}
                <Case coche={charte} onChange={setCharte} label="J'ai lu et j'accepte la charte et les conditions d'utilisation" />
                {/* Hors de la case : un lien dans une case à cocher est invisible pour un lecteur d'écran. */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, paddingLeft: 38, marginTop: -6 }}>
                  <Lien titre="Lire la charte" vers="/charte" />
                  <Lien titre="Lire les conditions" vers="/conditions" />
                </View>
              </View>
            </>
          )}
          <Erreur texte={erreur} />
          <Info texte={info} />
          {manque.length > 0 && !chargement && (commence || essaye) && (
            <Text accessibilityLiveRegion="polite" style={[T.mention, { textAlign: 'center' }]}>Il manque {manque.join(', ')}.</Text>
          )}
          {/* Loi 25 : l'essentiel se lit avant de donner ses informations, donc au-dessus du bouton (texte du pôle Juridique). */}
          {inscription && (
            <View>
              <Text style={T.mention}>Tes données servent à faire marcher Avisé et à le modérer. Elles sont hébergées aux États-Unis. Tu peux les consulter, les corriger ou supprimer ton compte.</Text>
              <Lien titre="Lire la politique de confidentialité" vers="/legal" />
            </View>
          )}
          {/* Formulaire vide : le bouton reste vif, et y toucher dit ce qu'il faut remplir. */}
          <Bouton titre={inscription ? 'Créer mon compte' : 'Se connecter'} onPress={valider} chargement={chargement}
            titreChargement={inscription ? 'Création…' : 'Connexion…'} desactive={manque.length > 0 && commence} />
          {!inscription && (
            <View>
              <Lien titre="Une fiche parle de toi ? Demande son retrait" vers="/retrait" />
              <Lien titre="Confidentialité et mentions légales" vers="/legal" />
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Un lien discret : souligné, gris, 44 px à toucher.
const Lien = ({ titre, vers }: { titre: string; vers: Href }) => (
  <Pressable accessibilityRole="link" onPress={() => router.push(vers)} style={{ minHeight: 44, justifyContent: 'center' }}>
    <Text style={[T.mention, { textDecorationLine: 'underline' }]}>{titre}</Text>
  </Pressable>
);
