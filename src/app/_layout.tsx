import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SessionProvider } from '@/lib/useSession';
import { C, F, POLICES } from '@/components/ui';

SplashScreen.preventAutoHideAsync();

// Web : barres de défilement et contrôles sombres, couleur de la barre du téléphone, pas de flash au toucher.
if (typeof document !== 'undefined') {
  document.documentElement.style.colorScheme = 'dark';
  document.documentElement.style.backgroundColor = C.fond;
  const meta = document.querySelector('meta[name="theme-color"]') ?? document.head.appendChild(document.createElement('meta'));
  meta.setAttribute('name', 'theme-color');
  meta.setAttribute('content', C.fond);
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = 'body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}';
}

export default function Layout() {
  const [pret, erreur] = useFonts(POLICES);
  useEffect(() => { if (pret || erreur) SplashScreen.hideAsync(); }, [pret, erreur]);
  if (!pret && !erreur) return null;

  return (
    <SessionProvider>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: C.fond }, headerTintColor: C.texte, headerShadowVisible: false,
        headerTitleStyle: { fontFamily: F.demi, fontSize: 17 }, headerTitleAlign: 'center', contentStyle: { backgroundColor: C.fond },
      }}>
        <Stack.Screen name="index" options={{ title: 'Avisé' }} />
        <Stack.Screen name="noter" options={{ title: 'Noter' }} />
        <Stack.Screen name="fiche/[id]" options={{ title: 'Fiche' }} />
        <Stack.Screen name="compte" options={{ title: 'Mon compte' }} />
        <Stack.Screen name="admin" options={{ title: 'Admin' }} />
        <Stack.Screen name="legal" options={{ title: 'Mentions légales' }} />
        <Stack.Screen name="charte" options={{ title: 'Charte' }} />
        <Stack.Screen name="connexion" options={{ title: 'Connexion', presentation: 'modal' }} />
      </Stack>
    </SessionProvider>
  );
}
