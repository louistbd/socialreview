import { Text } from 'react-native';
import { C, Doux, Ecran, Titre } from '@/components/ui';

// Loi 25 (Québec). Louis doit compléter les [crochets] et faire relire par un juriste avant toute publication.
const SECTIONS: [string, string][] = [
  ['Responsable de tes données',
    "La personne responsable de la protection des renseignements personnels est [Prénom Nom], " +
    "[titre, ex. : fondateur]. Pour toute question ou demande : [e-mail de contact]."],
  ['Ce qu’on collecte',
    "Sur toi : ton e-mail, ton mot de passe (chiffré), ton pseudo, tes avis et tes réponses, les fiches que tu crées, " +
    "tes signalements et tes demandes de récupération de fiche. " +
    "Sur une personne notée : un nom, un @Instagram facultatif et une ville. Jamais d’adresse, de téléphone ni de photo."],
  ['Pourquoi',
    "Uniquement pour faire fonctionner l’appli : afficher les fiches et les avis, limiter les abus et modérer. " +
    "Rien n’est vendu, rien n’est utilisé pour de la publicité, aucun profilage."],
  ['Ton consentement',
    "En créant ton compte, tu acceptes que ces données servent à ces fins, et seulement à celles-là. " +
    "Tu peux retirer ton consentement à tout moment en supprimant ton compte. Il faut avoir 18 ans ou plus pour t’inscrire."],
  ['Ce qui est public',
    "Les fiches, les avis, les réponses et le pseudo de leur auteur sont visibles par tout le monde, même sans compte. " +
    "Ton e-mail et tes signalements ne sont jamais publics. Un signalement « Danger » n’est vu que par la modération."],
  ['Hébergement hors du Québec',
    "Les données sont hébergées par Supabase Inc., sur des serveurs Amazon Web Services situés aux États-Unis (région us-east-2). " +
    "L’évaluation des facteurs relatifs à la vie privée qu’exige ce transfert n’est pas encore faite : elle le sera avant l’ouverture de l’appli au public."],
  ['Combien de temps',
    "Tes données sont gardées tant que ton compte existe, puis effacées dans les [durée] qui suivent sa suppression, " +
    "sauf ce que la loi nous oblige à garder."],
  ['Tes droits',
    "Tu peux demander à consulter tes données, à les corriger, à les supprimer, à en recevoir une copie dans un format courant, " +
    "ou retirer ton consentement. Tu peux modifier ou supprimer tes avis depuis « Mon compte ». " +
    "Pour le reste, écris à [e-mail de contact] : on te répond dans les 30 jours."],
  ['Si une fiche parle de toi',
    "Récupère-la pour répondre aux avis, ou utilise « Supprimer ma fiche » : elle ne pourra plus être recréée. " +
    "Tu peux aussi la signaler avec le motif « C’est moi et je veux la supprimer », ou demander par e-mail qu’on cesse de diffuser une information sur toi."],
  ['Modération',
    "Les avis doivent respecter la charte de la communauté. Un avis signalé par plusieurs personnes est masqué jusqu’à vérification, " +
    "puis supprimé s’il enfreint la charte."],
  ['En cas de fuite de données',
    "Si un incident de confidentialité présente un risque de préjudice sérieux, on prévient les personnes concernées " +
    "et la Commission d’accès à l’information, et on le consigne dans un registre."],
  ['Plainte',
    "Si tu n’es pas satisfait de notre réponse, tu peux porter plainte auprès de la Commission d’accès à l’information du Québec (cai.gouv.qc.ca)."],
  ['Éditeur et crédits',
    "[Nom de l’éditeur] — [adresse postale]. Données des villes : GeoNames (geonames.org), licence CC BY 4.0."],
];

export default function Legal() {
  return (
    <Ecran>
      <Titre>Confidentialité et mentions légales</Titre>
      {SECTIONS.map(([t, txt]) => (
        <Text key={t} style={{ color: C.texte, lineHeight: 21 }}>
          <Text style={{ fontWeight: '700' }}>{t}{'\n'}</Text>{txt}
        </Text>
      ))}
      <Doux>Dernière mise à jour : décembre 2026.</Doux>
    </Ecran>
  );
}
