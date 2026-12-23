import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Text } from 'react-native';
import { normalizeInsta } from '@/lib/insta';
import { lienSite, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { VERSION_ESSAI } from '@/lib/reglages';
import { cheminNoter } from '@/lib/recuperation';
import { Bouton, Champ, Feuille, Info, T } from './ui';

// Personne ne m'a encore noté : je n'ai donc pas de fiche, ni de lien « Note-moi ». Ce lien ouvre « Nouvelle fiche » avec mon
// nom et mon @ déjà écrits. Le @ est obligatoire : c'est lui qui réunit les avis de plusieurs amis sur une seule fiche.
export function DemanderAvis({ visible, onClose, nomDepart = '' }: { visible: boolean; onClose: () => void; nomDepart?: string }) {
  const [saisi, setNom] = useState<string | null>(null);
  const nom = saisi ?? nomDepart;
  const [insta, setInsta] = useState('');
  const [suite, setSuite] = useState<string | null>(null);
  const norm = normalizeInsta(insta);
  const envoyer = async () => {
    if (!norm) return;
    const chemin = cheminNoter({ nom: nom.trim(), insta: norm });
    const site = lienSite();
    const url = site ? `${site.replace(/\/$/, '')}${chemin}` : Linking.createURL(chemin);
    setSuite(suitePartage(await partager(MESSAGE_NOTE_MOI, url), url, 'Lien copié. Colle-le dans un message.'));
  };
  return (
    <Feuille visible={visible} onClose={() => { setSuite(null); onClose(); }} titre="Demande ton premier avis">
      <Text style={T.corps}>{VERSION_ESSAI ? 'Envoie un lien à un autre testeur.' : "Envoie un lien à un coloc, à quelqu'un à qui tu as vendu, à un client."} Ton nom y est déjà écrit, il reste à noter.</Text>
      <Champ label="Ton nom" value={nom} onChangeText={setNom} maxLength={60} autoCapitalize="words" autoComplete="name" autoCorrect={false} />
      <Champ label="Ton Instagram" prefixe="@" value={insta} onChangeText={(v) => setInsta(v.replace(/^@+/, ''))} valide={!!norm}
        autoCapitalize="none" autoCorrect={false} spellCheck={false} onSubmitEditing={() => { if (nom.trim()) envoyer(); }}
        erreur={insta.trim() && !norm ? 'Lettres, chiffres, points ou tirets bas.' : null}
        aide="Il réunit tous tes avis sur une seule fiche. Pas d'Instagram ? Donne ton nom à la personne, elle te cherchera ici." />
      <Bouton titre="Envoyer le lien" icone="partager" onPress={envoyer} desactive={!nom.trim() || !norm} />
      <Info texte={suite} />
      <Text style={T.doux}>Une fois l'avis publié, cherche ton nom et touche «&nbsp;C'est toi&nbsp;?&nbsp;» : la fiche est à toi.</Text>
    </Feuille>
  );
}
