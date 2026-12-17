import { Stack } from 'expo-router';
import { SessionProvider } from '@/lib/useSession';
import { C } from '@/components/ui';

export default function Layout() {
  return (
    <SessionProvider>
      <Stack screenOptions={{ headerStyle: { backgroundColor: C.fond }, headerTintColor: C.texte, headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ title: 'Avis' }} />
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
