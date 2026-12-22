import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { NumerosAide } from '@/components/Signaler';
import { Action, Bouton, C, Champ, Ecran, Erreur, Puce, T } from '@/components/ui';
import { demanderRetrait, MOTIFS_RETRAIT, pasEncoreEnBase, type MotifRetrait } from '@/lib/api';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { lienFiche } from '@/lib/lien';
import { CONTACT } from '@/lib/textes';
import { useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';

const PAS_ENCORE = CONTACT.startsWith('[')
  ? "Ce formulaire n'est pas encore ouvert : ta demande n'est pas partie. Avec un compte, tu peux déjà signaler la fiche avec le motif « C'est moi, je veux la supprimer »."
  : `Ce formulaire n'est pas encore ouvert : ta demande n'est pas partie. Écris-nous à ${CONTACT}.`;
const dire = (e: Error) => (/limite/.test(e.message) ? "On a déjà reçu beaucoup de demandes aujourd'hui. Réessaie demain." : messageErreur(e));

// Page publique, sans compte : faire retirer sa fiche ou corriger ce qui y est dit (politique de confidentialité, section 11).
// La base ne dit jamais si une fiche existe : cet écran non plus.
export default function Retrait() {
  const { fiche } = useLocalSearchParams<{ fiche?: string }>();
  const { session } = useSession();
  const [motif, setMotif] = useState<MotifRetrait | null>(null);
  const [nom, setNom] = useState('');
  const [insta, setInsta] = useState('');
  const [lien, setLien] = useState(fiche ? lienFiche(fiche) : '');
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
        setRefus(pasEncoreEnBase(e) ? PAS_ENCORE : dire(e as Error));
        throw e;
      }
    });
    if (fait) { haptique.succes(); setEnvoye(true); }
  };

  if (envoye) {
    return (
      <Ecran key="fini" titre="Ta demande est enregistrée">
        <Text accessibilityLiveRegion="polite" style={T.corps}>
          On la lit, puis on te répond par courriel dans les 7 jours, à {courriel.trim()}. On te posera peut-être une question pour vérifier que la fiche te concerne, sans jamais demander de pièce d'identité officielle.
        </Text>
        <Text style={T.doux}>Rien n'est retiré automatiquement : une personne lit chaque demande. Regarde aussi tes courriels indésirables.</Text>
        {motif === 'danger' && <NumerosAide />}
        <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={() => router.replace('/')} />
      </Ecran>
    );
  }

  return (
    <Ecran key="saisie" titre="Une fiche parle de moi">
      <Text style={T.corps}>Demande son retrait ou une correction. Pas besoin de compte.</Text>

      <View style={{ gap: 10 }}>
        <Text style={T.label}>Pourquoi ?</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Pourquoi ?" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(MOTIFS_RETRAIT) as MotifRetrait[]).map((m) => (
            <Puce key={m} titre={MOTIFS_RETRAIT[m]} choisie={motif === m} seule onPress={() => { haptique.choix(); setMotif(m); }} />
          ))}
        </View>
      </View>
      {motif === 'danger' && (
        <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
          <NumerosAide />
          <Text style={T.doux}>Avisé n'est pas un service d'urgence. Appelle d'abord, puis envoie ta demande.</Text>
        </View>
      )}

      <Text style={[T.label, { marginTop: 8 }]}>De quelle fiche s'agit-il ? Ce que tu sais suffit.</Text>
      <Champ label="Nom sur la fiche" value={nom} onChangeText={setNom} maxLength={60} autoCapitalize="words" autoCorrect={false} />
      <Champ label="@Instagram" value={insta} onChangeText={setInsta} autoCapitalize="none" autoCorrect={false} maxLength={200}
        erreur={instaInvalide ? 'Lettres, chiffres, points ou tirets bas.' : null} />
      <Champ label="Lien de la fiche" value={lien} onChangeText={setLien} autoCapitalize="none" autoCorrect={false} inputMode="url" maxLength={300} />

      <Champ label="Ton courriel" value={courriel} onChangeText={setCourriel} autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        textContentType="emailAddress" maxLength={254} aide="Pour te répondre. Seule la modération le voit."
        erreur={saisi && saisi.length > 5 && !courrielOk ? 'Courriel incomplet.' : null} />
      <Champ label="Ce qu'on doit savoir" optionnel={motif !== 'autre'} multiline max={1000} value={message} onChangeText={setMessage}
        aide="Ta ville, l'avis en cause, ce qui est faux : ça nous aide à trouver la bonne fiche." />

      <Erreur texte={refus} />
      {manque.length > 0 && !envoi.enCours && !!(motif || saisi) && (
        <Text style={[T.mention, { textAlign: 'center' }]}>Il manque {manque.join(', ')}.</Text>
      )}
      <Bouton titre="Envoyer ma demande" onPress={envoyer} chargement={envoi.enCours} titreChargement="Envoi…" desactive={manque.length > 0 || instaInvalide} />
      <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 4 }}>
        <Text style={[T.doux, { color: C.texte }]}>Tu as Instagram ? Le plus rapide est de récupérer ta fiche avec un compte : tu pourras répondre aux avis, les contester ou la supprimer.</Text>
        <Action titre={session ? 'Chercher ma fiche' : 'Créer un compte'} onPress={() => (session ? router.navigate('/chercher') : router.push('/connexion?mode=inscription'))} />
      </View>
    </Ecran>
  );
}
