import { Tabs } from 'expo-router';
import { BarreOnglets } from '@/components/Barres';
import { C } from '@/components/ui';

// Web : le rendu web de NativeTabs est basique (doc Expo 58), on dessine la barre nous-mêmes.
// En bas sur téléphone ; à partir d'une tablette, la barre de gauche du layout racine la remplace.
export default function Onglets() {
  return (
    <Tabs tabBar={() => <BarreOnglets />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.fond } }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="chercher" options={{ title: 'Chercher' }} />
      <Tabs.Screen name="top" options={{ title: 'Top du moment' }} />
      <Tabs.Screen name="moi" options={{ title: 'Moi' }} />
    </Tabs>
  );
}
