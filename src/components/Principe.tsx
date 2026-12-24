import { Text, View } from 'react-native';
import { T } from './ui';

// Comment marche Avisé, en quatre points : l'écran « Comment ça marche » et la feuille d'une fiche disent la même chose.
const POINTS: [string, string][] = [
  ['On note un rôle, pas une vie', 'En coloc, comme proprio, pour une vente, un achat, un service, ou en équipe. Chaque rôle a sa propre note.'],
  ['Chaque avis est signé', "D'un pseudo. Un avis à 2 étoiles ou moins attend 24 h avant d'être publié. Un compte de moins de 7 jours porte la mention «\u00a0nouveau compte\u00a0»."],
  ['La personne a son mot à dire', 'Elle peut récupérer sa fiche, répondre, contester un avis ou faire retirer sa fiche.'],
  ['On peut tout signaler', 'La modération relit selon la charte. Il n\'y a pas de classement des pires.'],
];
export const Principe = () => (
  <View style={{ gap: 16 }}>
    {POINTS.map(([titre, texte]) => (
      <View key={titre} style={{ gap: 2 }}>
        <Text style={T.nom}>{titre}</Text>
        <Text style={[T.corps, { fontSize: 15, lineHeight: 22 }]}>{texte}</Text>
      </View>
    ))}
  </View>
);
