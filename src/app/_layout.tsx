import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { BarreLaterale } from '@/components/Barres';
import { C, F, POLICES, useOrdi } from '@/components/ui';
import { SessionProvider } from '@/lib/useSession';

SplashScreen.preventAutoHideAsync();

// Web : barres de défilement et contrôles sombres, couleur de la barre du téléphone, pas de flash au toucher.
if (typeof document !== 'undefined') {
  document.documentElement.style.colorScheme = 'dark';
  document.documentElement.style.backgroundColor = C.fond;
  const meta = (nom: string, contenu: string) => {
    const m = document.querySelector(`meta[name="${nom}"]`) ?? document.head.appendChild(document.createElement('meta'));
    m.setAttribute('name', nom);
    m.setAttribute('content', contenu);
  };
  meta('theme-color', C.fond);
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = 'body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '@media (prefers-reduced-motion: reduce){*{animation-duration:0s!important;transition-duration:0s!important}}';
}

// Règle de visibilité : seul l'accueil public peut être indexé par les moteurs de recherche.
function Indexation() {
  const chemin = usePathname();
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const m = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'));
    m.setAttribute('name', 'robots');
    m.setAttribute('content', chemin === '/' ? 'index, follow' : 'noindex, nofollow');
  }, [chemin]);
  return null;
}

// Un lien ouvert directement (/fiche/…, carte story, « Note-moi ») garde l'Accueil sous lui :
// la flèche de retour y mène, au lieu de laisser l'écran sans retour ni onglets.
export const unstable_settings = { anchor: '(onglets)' };

export default function Layout() {
  const [pret, erreur] = useFonts(POLICES);
  const ordi = useOrdi();
  useEffect(() => { if (pret || erreur) SplashScreen.hideAsync(); }, [pret, erreur]);
  if (!pret && !erreur) return null;

  const pile = (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: C.fond }, headerTintColor: C.texte, headerShadowVisible: false,
      headerTitleStyle: { fontFamily: F.demi, fontSize: 17 }, headerTitleAlign: 'center', headerBackButtonDisplayMode: 'minimal',
      contentStyle: { backgroundColor: C.fond },
    }}>
      <Stack.Screen name="(onglets)" options={{ headerShown: false, title: 'Avisé' }} />
      <Stack.Screen name="fiche/[id]" options={{ title: '' }} />
      {/* Noter : une feuille qui monte du bas, avec ses propres en-tête et barre de progression. */}
      <Stack.Screen name="noter" options={{ presentation: Platform.OS === 'web' ? 'transparentModal' : 'modal', animation: 'slide_from_bottom', headerShown: false, title: 'Noter' }} />
      <Stack.Screen name="connexion" options={{ presentation: 'modal', animation: 'slide_from_bottom', headerShown: false, title: 'Connexion' }} />
      <Stack.Screen name="nouveau-mot-de-passe" options={{ title: 'Mot de passe' }} />
      <Stack.Screen name="story" options={{ presentation: 'modal', animation: 'slide_from_bottom', headerShown: false, title: 'Carte story' }} />
      <Stack.Screen name="admin" options={{ title: 'Modération' }} />
      <Stack.Screen name="legal" options={{ title: 'Mentions légales' }} />
      <Stack.Screen name="charte" options={{ title: 'Charte' }} />
      <Stack.Screen name="conditions" options={{ title: 'Conditions' }} />
      <Stack.Screen name="supprimer-compte" options={{ title: 'Supprimer ton compte Avisé' }} />
    </Stack>
  );

  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Indexation />
      {ordi ? (
        <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.fond }}>
          <BarreLaterale />
          <View style={{ flex: 1 }}>{pile}</View>
        </View>
      ) : pile}
    </SessionProvider>
  );
}
