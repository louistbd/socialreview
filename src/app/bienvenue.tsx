import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useOuvrirNoter } from '@/components/Barres';
import { Principe } from '@/components/Principe';
import { Bouton, Ecran, T } from '@/components/ui';

export default function CommentCaMarche() {
  const noter = useOuvrirNoter();
  return (
    <Ecran titre="Comment ça marche">
      <Text style={T.corps}>Cherche quelqu&apos;un, lis ses avis, et note ceux que tu connais.</Text>
      <View style={{ marginVertical: 8 }}><Principe /></View>
      <Bouton titre="Noter quelqu'un" onPress={() => noter()} />
      <Bouton titre="Lire la charte" variante="secondaire" onPress={() => router.push('/charte')} />
    </Ecran>
  );
}
