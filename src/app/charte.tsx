import { Text } from 'react-native';
import { C, Doux, Ecran, Titre } from '@/components/ui';

const SECTIONS: [string, string][] = [
  ['Ce qui est permis',
    "Donner ton avis honnête, bon ou mauvais, sur ton expérience avec la personne. " +
    "Parle de ce que tu as vécu, pas de rumeurs."],
  ['Ce qui est interdit',
    "• Accuser quelqu’un d’un crime.\n" +
    "• Les insultes et les propos haineux.\n" +
    "• Les infos privées : adresse, téléphone, santé, vie sexuelle.\n" +
    "• Les fiches ou avis sur des mineurs.\n" +
    "• Les menaces."],
  ['Un vrai danger ?',
    "Ne l’écris pas dans un avis : signale-le en privé avec le motif « Danger », seule la modération le verra. " +
    "En cas d’urgence, appelle le 911. Si tu vas mal, appelle ou texte le 988."],
  ['Si la règle n’est pas respectée',
    "Un avis signalé par plusieurs personnes est masqué jusqu’à vérification, puis supprimé s’il enfreint la charte. " +
    "Un compte qui l’enfreint plusieurs fois peut être supprimé."],
];

export default function Charte() {
  return (
    <Ecran>
      <Titre>Charte de la communauté</Titre>
      {SECTIONS.map(([t, txt]) => (
        <Text key={t} style={{ color: C.texte, lineHeight: 21 }}>
          <Text style={{ fontWeight: '700' }}>{t}{'\n'}</Text>{txt}
        </Text>
      ))}
      <Doux>Tu signes chaque avis avec ton pseudo : écris ce que tu dirais en face.</Doux>
    </Ecran>
  );
}
