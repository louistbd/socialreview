import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useState } from 'react';
import { Text } from 'react-native';
import { envoyerRetour, retoursOuverts } from '@/lib/api';
import { ecranDOuJeViens, monAppareil } from '@/lib/ecran';
import { haptique } from '@/lib/haptique';
import { VERSION_ESSAI } from '@/lib/reglages';
import { stockage } from '@/lib/stockage';
import { useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';
import { Action, Bouton, C, Champ, Erreur, Feuille, Groupe, Info, Ligne, Note, SurJaune, T } from './ui';

// La version d'essai, pour quelques amis. Tout disparaît avec VERSION_ESSAI (reglages.ts).
export const EtiquetteEssai = () => (VERSION_ESSAI ? <EtiquetteTexte /> : null);
const EtiquetteTexte = () => <Text style={[T.mention, { color: useContext(SurJaune) ? '#111111' : C.doux }]}>{"version d'essai"}</Text>;

// Textes du pôle Juridique.
export const ACCUEIL_ESSAI = "Avisé est en essai privé, entre adultes invités : ne partage pas l'adresse. Note seulement un autre testeur qui t'a dit oui, ou une personne inventée, et sache que tout peut être effacé à la fin.";
export const CONSIGNE = "Pendant l'essai, note seulement un autre testeur qui t'a dit oui, ou une personne inventée.";
const RETOUR_MAX = 2000;
const CLE = 'avise.consigne-essai';
export const consigneVue = () => { stockage.setItem(CLE, 'vue'); };
// À la première visite, si on a quitté la présentation avant la fin ; fermée, elle ne revient pas sur cet appareil.
export function ConsigneEssai() {
  const [montree, setMontree] = useState(false);
  useFocusEffect(useCallback(() => {
    if (VERSION_ESSAI) stockage.getItem(CLE).then((vue) => setMontree(!vue));
  }, []));
  if (!montree) return null;
  return (
    <Note>
      <Text style={[T.doux, { color: C.texte }]}>{ACCUEIL_ESSAI}</Text>
      <Action titre="J'ai compris" onPress={() => { setMontree(false); consigneVue(); }} />
    </Note>
  );
}

// « Donner mon avis sur Avisé », avec un compte. Rien tant que la base ne peut pas le recevoir.
export function DonnerMonAvis({ ligne }: { ligne?: boolean }) {
  const { session } = useSession();
  const uid = session?.user.id;
  const [possible, setPossible] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [texte, setTexte] = useState('');
  const [merci, setMerci] = useState(false);
  const envoi = useAction();
  useFocusEffect(useCallback(() => {
    let perime = false;
    if (uid) retoursOuverts().then((oui) => { if (!perime) setPossible(oui); });
    return () => { perime = true; };
  }, [uid]));
  if (!uid || !possible) return null;

  const ouvrir = () => { setMerci(false); setOuvert(true); };
  // Fermer garde ce qui est écrit : on peut revenir le finir.
  const fermer = () => { setOuvert(false); envoi.oublier(); };
  const envoyer = async () => {
    const fait = await envoi.lancer(() => envoyerRetour(texte.trim(), ecranDOuJeViens(), monAppareil()));
    if (fait) { haptique.succes(); setTexte(''); setMerci(true); }
  };
  return (
    <>
      {ligne ? <Groupe><Ligne titre="Donner mon avis sur Avisé" detail="Ce qui te bloque, ce qui te plaît." onPress={ouvrir} /></Groupe>
        : <Bouton titre="Donner mon avis sur Avisé" variante="secondaire" onPress={ouvrir} />}
      <Feuille visible={ouvert} onClose={fermer} titre="Ton retour sur l'essai">
        {merci ? (
          <>
            <Info texte="Merci, c'est envoyé." />
            <Bouton titre="Fermer" variante="secondaire" onPress={fermer} />
          </>
        ) : (
          <>
            <Champ label="Qu'est-ce qui t'a gêné, ou plu ?" multiline max={RETOUR_MAX} value={texte} onChangeText={setTexte}
              aide="On reçoit ton texte, l'écran où tu étais, ton type d'appareil et ton navigateur, avec ton compte. C'est gardé 12 mois au plus, et effacé avec ton compte. N'écris rien de privé sur quelqu'un." />
            <Erreur texte={envoi.erreur} />
            <Bouton titre="Envoyer" onPress={envoyer} chargement={envoi.enCours} titreChargement="Envoi…" desactive={!texte.trim()} />
          </>
        )}
      </Feuille>
    </>
  );
}
