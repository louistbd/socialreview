import { Text } from 'react-native';
import { C, Doux, Ecran, Titre } from '@/components/ui';

// ponytail: textes minimaux. Louis doit compléter les [crochets] et les faire relire avant toute publication.
const SECTIONS: [string, string][] = [
  ['Éditeur', "[Nom de l'éditeur à compléter] — [adresse ou e-mail de contact à compléter]."],
  ['Hébergement', 'Les données sont hébergées par Supabase Inc. (serveurs Amazon Web Services, région us-east-2, États-Unis).'],
  ['Données collectées',
    "Ton e-mail et ton mot de passe (chiffré) pour la connexion, ton pseudo, les avis que tu publies, les fiches que tu crées, " +
    'tes signalements et tes demandes de récupération. Une fiche contient un nom, un @Instagram facultatif et une région, jamais une adresse.'],
  ['Pourquoi', "Uniquement pour faire fonctionner l'appli : afficher les fiches et les avis, et modérer. Rien n'est vendu ni utilisé pour de la publicité."],
  ['Ce qui est public', 'Les fiches, les avis, les réponses et le pseudo de leur auteur sont visibles par tout le monde, même sans compte.'],
  ['Tes droits',
    "Tu peux modifier ou supprimer tes avis depuis « Mon compte ». Si une fiche te concerne, récupère-la puis utilise « Supprimer ma fiche » : " +
    "elle ne pourra plus être recréée. Tu peux aussi la signaler avec le motif « C'est moi et je veux la supprimer ». " +
    "Pour toute autre demande (accès, rectification, suppression de ton compte), écris à [e-mail de contact à compléter]."],
  ['Modération', 'Les contenus signalés (harcèlement, faux, personne mineure) sont examinés et supprimés si besoin.'],
];

export default function Legal() {
  return (
    <Ecran>
      <Titre>Mentions légales et confidentialité</Titre>
      {SECTIONS.map(([t, txt]) => (
        <Text key={t} style={{ color: C.texte, lineHeight: 21 }}>
          <Text style={{ fontWeight: '700' }}>{t}{'\n'}</Text>{txt}
        </Text>
      ))}
      <Doux>Dernière mise à jour : décembre 2026.</Doux>
    </Ecran>
  );
}
