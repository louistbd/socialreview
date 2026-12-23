import { Tabs } from 'expo-router';
import { BarreOnglets } from '@/components/Barres';
import { C } from '@/components/ui';

// Web : le rendu web de NativeTabs est basique (doc Expo 58), on dessine la barre nous-mêmes.
// L'accueil attend sur du jaune, comme la page de départ : pas d'éclair blanc à l'ouverture.
// En bas sur téléphone ; sur ordinateur, la barre latérale du layout racine la remplace.
export default function Onglets() {
  return (
    <Tabs tabBar={() => <BarreOnglets />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.fond } }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil', sceneStyle: { backgroundColor: C.jaune } }} />
      <Tabs.Screen name="top" options={{ title: 'Top du mois' }} />
      <Tabs.Screen name="chercher" options={{ title: 'Chercher' }} />
      <Tabs.Screen name="moi" options={{ title: 'Moi' }} />
    </Tabs>
  );
}
