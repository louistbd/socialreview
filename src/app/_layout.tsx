import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SessionProvider } from '@/lib/useSession';
import { C, F, POLICES } from '@/components/ui';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [pret, erreur] = useFonts(POLICES);
  useEffect(() => { if (pret || erreur) SplashScreen.hideAsync(); }, [pret, erreur]);
  if (!pret && !erreur) return null;

  return (
    <SessionProvider>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: C.fond }, headerTintColor: C.texte, headerShadowVisible: false,
        headerTitleStyle: { fontFamily: F.gras }, contentStyle: { backgroundColor: C.fond },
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
