import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { BarreLaterale } from '@/components/Barres';
import { PALETTES } from '@/components/couleurs';
import { C, CLAIR, F, POLICES, T, useMoinsDeMouvement, useOrdi } from '@/components/ui';
import { CONFIGUREE } from '@/lib/supabase';
import { SessionProvider } from '@/lib/useSession';

SplashScreen.preventAutoHideAsync();

// Web : la langue pour les lecteurs d'écran, la couleur de la barre du téléphone dans les deux modes, l'anneau de focus
// au clavier, pas de flash au toucher. Les couleurs elles-mêmes sont posées par ui.tsx.
if (typeof document !== 'undefined') {
  document.documentElement.lang = 'fr-CA';
  document.documentElement.style.backgroundColor = C.fond;
  for (const [mode, p] of [['dark', PALETTES.sombre], ['light', PALETTES.clair]] as const) {
    const m = document.head.appendChild(document.createElement('meta'));
    m.name = 'theme-color';
    m.media = `(prefers-color-scheme: ${mode})`;
    m.content = p.fond;
  }
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = 'body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    `[tabindex]:not([role=slider]):focus-visible,a:focus-visible{outline:2px solid ${C.accent};outline-offset:2px}` +
    '@media (prefers-reduced-motion: reduce){*{animation-duration:0s!important;transition-duration:0s!important}}';
}

// La carte story est dessinée sur du noir : son écran reste sombre, même si le téléphone est en mode clair.
function ModeStory() {
  const story = usePathname() === '/story';
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (story) document.documentElement.dataset.mode = 'sombre';
    else delete document.documentElement.dataset.mode;
  }, [story]);
  return null;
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
  const monter = useMoinsDeMouvement() ? 'fade' as const : 'slide_from_bottom' as const;
  useEffect(() => { if (pret || erreur) SplashScreen.hideAsync(); }, [pret, erreur]);
  // Sur le web, le texte s'affiche tout de suite avec une police du système : l'accueil s'ouvre plus vite.
  if (!pret && !erreur && Platform.OS !== 'web') return null;
  if (!CONFIGUREE) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: C.fond }}>
        <Text accessibilityRole="header" style={T.titre}>Il manque le fichier .env</Text>
        <Text style={T.corps}>Copie .env.example en .env, remplis les deux lignes, puis relance l&apos;appli. Le README explique comment.</Text>
      </View>
    );
  }

  const pile = (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: C.fond }, headerTintColor: C.texte, headerShadowVisible: false,
      headerTitleStyle: { fontFamily: F.demi, fontSize: 17 }, headerTitleAlign: 'center', headerBackButtonDisplayMode: 'minimal',
      contentStyle: { backgroundColor: C.fond },
    }}>
      <Stack.Screen name="(onglets)" options={{ headerShown: false, title: 'Avisé' }} />
      <Stack.Screen name="fiche/[id]" options={{ title: '' }} />
      {/* Noter : une feuille qui monte du bas, avec ses propres en-tête et barre de progression. */}
      <Stack.Screen name="noter" options={{ presentation: Platform.OS === 'web' ? 'transparentModal' : 'modal', animation: monter, headerShown: false, title: 'Noter' }} />
      <Stack.Screen name="connexion" options={{ presentation: 'modal', animation: monter, headerShown: false, title: 'Connexion' }} />
      <Stack.Screen name="nouveau-mot-de-passe" options={{ title: 'Mot de passe' }} />
      <Stack.Screen name="story" options={{ presentation: 'modal', animation: monter, headerShown: false, title: 'Carte story' }} />
      <Stack.Screen name="admin" options={{ title: 'Modération' }} />
      <Stack.Screen name="legal" options={{ title: 'Mentions légales' }} />
      <Stack.Screen name="charte" options={{ title: 'Charte' }} />
      <Stack.Screen name="conditions" options={{ title: 'Conditions' }} />
      <Stack.Screen name="retrait" options={{ title: 'Une fiche parle de moi' }} />
      <Stack.Screen name="supprimer-compte" options={{ title: 'Supprimer ton compte Avisé' }} />
    </Stack>
  );

  return (
    <SessionProvider>
      <StatusBar style={CLAIR ? 'dark' : 'light'} />
      <ModeStory />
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
