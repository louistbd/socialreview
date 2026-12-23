import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { NumerosAide } from '@/components/Signaler';
import { Action, Bouton, C, Champ, Ecran, Erreur, NIVEAU_2, Puce, Section, T } from '@/components/ui';
import { numeroUrgence, pays } from '@/lib/aide';
import { demanderRetrait, MOTIFS_RETRAIT, pasEncoreEnBase, type MotifRetrait } from '@/lib/api';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { lienFiche } from '@/lib/lien';
import { CONTACT } from '@/lib/textes';
import { useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';

const PAS_ENCORE = CONTACT.startsWith('[')
  ? "Ce formulaire n'est pas encore ouvert : ta demande n'est pas partie. Avec un compte, tu peux déjà signaler la fiche avec le motif «\u00a0C'est moi, je veux la supprimer\u00a0»."
  : `Ce formulaire n'est pas encore ouvert : ta demande n'est pas partie. Écris-nous à ${CONTACT}.`;

// Page publique, sans compte : faire retirer sa fiche ou corriger ce qui y est dit (politique de confidentialité, section 11).
// La base ne dit jamais si une fiche existe : cet écran non plus.
export default function Retrait() {
  const { fiche } = useLocalSearchParams<{ fiche?: string }>();
  const { session } = useSession();
  const [motif, setMotif] = useState<MotifRetrait | null>(null);
  const [nom, setNom] = useState('');
  const [insta, setInsta] = useState('');
  const [lien, setLien] = useState(fiche ? lienFiche(fiche) : '');
  const [avecLien, setAvecLien] = useState(!!fiche);
  const [saisi, setCourriel] = useState<string | null>(null);
  const courriel = saisi ?? session?.user.email ?? '';
  const [message, setMessage] = useState('');
  const [envoye, setEnvoye] = useState(false);
  const [refus, setRefus] = useState<string | null>(null);
  const envoi = useAction();

  const instaNorm = insta.trim() ? normalizeInsta(insta) : null;
  const instaInvalide = !!insta.trim() && !instaNorm;
  const courrielOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel.trim());
  const manque = [
    !motif && 'la raison', !nom.trim() && !instaNorm && !lien.trim() && 'un nom, un @ ou un lien', !courrielOk && 'un courriel valide',
    motif === 'autre' && !message.trim() && 'ton explication',
  ].filter(Boolean);

  const envoyer = async () => {
    if (!motif) return;
    setRefus(null);
    const fait = await envoi.lancer(async () => {
      try { await demanderRetrait({ nom, insta: instaNorm, lien, courriel, motif, message }); } catch (e) {
        haptique.erreur();
        setRefus(pasEncoreEnBase(e) ? PAS_ENCORE : messageErreur(e as Error));
        throw e;
      }
    });
    if (fait) { haptique.succes(); setEnvoye(true); }
  };

  if (envoye) {
    return (
      <Ecran key="fini" titre="Demande envoyée">
        <Text accessibilityLiveRegion="polite" style={T.corps}>
          Une personne lit chaque demande. On te répond par écrit, au courriel que tu as donné, au plus tard dans les 30 jours. On te demandera peut-être de montrer que la fiche te concerne, jamais une pièce d'identité officielle.
        </Text>
        <Text style={T.doux}>Ton courriel : {courriel.trim()}. Regarde aussi tes indésirables.</Text>
        {motif === 'danger' ? <NumerosAide /> : <Text style={T.corps}>Quelqu'un est en danger maintenant ? Appelle {numeroUrgence(pays())}.</Text>}
        <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={() => router.replace('/')} />
      </Ecran>
    );
  }

  return (
    <Ecran key="saisie" titre="Une fiche parle de moi">
      <Text style={T.corps}>Demande son retrait ou une correction. Pas besoin de compte.</Text>
      {!CONTACT.startsWith('[') && <Text style={T.doux} selectable>Tu peux aussi écrire à {CONTACT}.</Text>}

      <Section titre="Pourquoi ?" />
      <View accessibilityRole="radiogroup" accessibilityLabel="Pourquoi ?" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(MOTIFS_RETRAIT) as MotifRetrait[]).map((m) => (
          <Puce key={m} titre={MOTIFS_RETRAIT[m]} choisie={motif === m} seule style={{ maxWidth: '100%' }} onPress={() => { haptique.choix(); setMotif(m); }} />
        ))}
      </View>
      {motif === 'danger' && (
        <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
          <NumerosAide />
          <Text style={T.doux}>Avisé n'est pas un service d'urgence. Appelle d'abord, puis envoie ta demande.</Text>
        </View>
      )}

      <Section titre="Quelle fiche ?" />
      {!avecLien && <Text style={[T.doux, { marginTop: -8 }]}>Le nom ou le @ : un seul suffit.</Text>}
      {avecLien && <Champ label="Lien de la fiche" value={lien} onChangeText={setLien} autoCapitalize="none" autoCorrect={false} inputMode="url" maxLength={500} />}
      {/* Venu d'une fiche : son lien suffit déjà. */}
      {!fiche && <Champ label="Nom sur la fiche" value={nom} onChangeText={setNom} maxLength={100} autoCapitalize="words" autoCorrect={false} />}
      <Champ label="@Instagram" optionnel={!!fiche} value={insta} onChangeText={setInsta} autoCapitalize="none" autoCorrect={false} maxLength={200}
        erreur={instaInvalide ? 'Lettres, chiffres, points ou tirets bas.' : null} />
      {!avecLien && <Action titre="J'ai le lien de la fiche" icone="lien" onPress={() => setAvecLien(true)} />}

      <Section titre="Où te répondre ?" />
      <Champ label="Ton courriel" value={courriel} onChangeText={setCourriel} autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        textContentType="emailAddress" maxLength={254} aide="Seule la modération le voit."
        erreur={saisi && saisi.length > 5 && !courrielOk ? 'Courriel incomplet.' : null} />
      <Champ label="Ce qu'on doit savoir" optionnel={motif !== 'autre'} multiline max={2000} value={message} onChangeText={setMessage}
        aide="Ta ville, l'avis en cause, ce qui est faux : ça nous aide à trouver la bonne fiche." />

      <View>
        <Text style={T.mention}>Ta demande sert seulement à te répondre. Seule l'administration la lit. Elle est effacée 12 mois après son traitement, ou après 24 mois si elle n'a pas été traitée.</Text>
        <Action titre="Lire la politique de confidentialité" onPress={() => router.push('/legal')} />
      </View>
      <Erreur texte={refus} />
      {manque.length > 0 && !envoi.enCours && !!(motif || saisi) && (
        <Text style={[T.mention, { textAlign: 'center' }]}>Il manque {manque.join(', ')}.</Text>
      )}
      <Bouton titre="Envoyer ma demande" onPress={envoyer} chargement={envoi.enCours} titreChargement="Envoi…" desactive={manque.length > 0 || instaInvalide} />
      <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12, marginTop: 16 }}>
        <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Tu as Instagram ?</Text>
        <Text style={[T.doux, { color: C.texte }]}>Le plus rapide est de récupérer ta fiche avec un compte : tu pourras répondre aux avis, les contester ou la supprimer.</Text>
        <Bouton variante="secondaire" titre={session ? 'Chercher ma fiche' : 'Créer un compte'} onPress={() => (session ? router.navigate('/chercher') : router.push('/connexion?mode=inscription'))} />
      </View>
    </Ecran>
  );
}
