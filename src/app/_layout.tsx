import { useFonts } from 'expo-font';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BarreLaterale } from '@/components/Barres';
import '@/components/Installer';
import { POLICES } from '@/components/polices';
import { poserTitre } from '@/components/useTitre';
import { AuBordDeLaColonne, BoutonIcone, C, CLAIR, F, T, useMoinsDeMouvement, useOrdi } from '@/components/ui';
import { noterEcran } from '@/lib/ecran';
import { CONFIGUREE } from '@/lib/supabase';
import { SessionProvider } from '@/lib/useSession';

SplashScreen.preventAutoHideAsync();

// Web : l'anneau de focus au clavier, pas de flash au toucher, pas de mot seul en fin de texte. Les couleurs sont posées par
// ui.tsx ; la langue, le manifeste, les icônes, le fond de départ et la couleur de la barre du téléphone sont dans public/index.html.
if (typeof document !== 'undefined') {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '#root [dir=auto]{text-wrap:pretty}@media (min-width:768px){#root h1[dir=auto],#root h2[dir=auto]{text-wrap:balance}}html,body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    // Un appui un peu long sur un bouton ne sélectionne pas son texte.
    '[role=button],[role=link],[role=tab],[role=radio],[role=checkbox]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    `[tabindex]:not([role=slider]):focus-visible,a:focus-visible{outline:2px solid ${C.texte};outline-offset:2px}` +
    '@media (prefers-reduced-motion: reduce){*{animation-duration:0s!important;transition-duration:0s!important}}';
  // La page elle-même ne défile jamais, seuls les écrans défilent. Mais en se fermant, le clavier de l'iPhone la laisse parfois
  // décalée, et le doigt tombe à côté des boutons (WebKit 254861) : dès qu'on n'écrit plus, on la remet en place.
  const recaler = () => {
    const ecrit = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
    const zoom = (window.visualViewport?.scale ?? 1) > 1.01;
    if (!ecrit && !zoom && (window.scrollX || window.scrollY || window.visualViewport?.offsetTop)) window.scrollTo(0, 0);
  };
  document.addEventListener('focusout', () => { setTimeout(recaler, 50); setTimeout(recaler, 400); });
  window.addEventListener('scroll', recaler, { passive: true });
  window.visualViewport?.addEventListener('resize', recaler);
}

// Expo Router l'affiche à la place d'un écran qui plante.
export { Panne as ErrorBoundary } from '@/components/Panne';

// Un titre par écran : l'historique et les lecteurs d'écran s'y retrouvent. Une fiche pose le sien (useTitre).
const TITRES: Record<string, string> = {
  '/top': 'Top du moment', '/bienvenue': 'Comment ça marche', '/chercher': 'Chercher', '/moi': 'Moi', '/reglages': 'Réglages', '/noter': "Noter quelqu'un", '/connexion': 'Connexion',
  '/nouveau-mot-de-passe': 'Nouveau mot de passe', '/story': 'Carte story', '/admin': 'Modération', '/legal': 'Mentions légales',
  '/charte': 'Charte', '/conditions': 'Conditions', '/supprimer-compte': 'Supprimer ton compte', '/retrait': 'Une fiche parle de moi',
};
function Titres() {
  const chemin = usePathname();
  useEffect(() => { noterEcran(chemin); }, [chemin]);
  useEffect(() => { if (!chemin.startsWith('/fiche/')) poserTitre(chemin === '/' ? undefined : TITRES[chemin] ?? 'Page introuvable'); }, [chemin]);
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

// Web : expo-router 58 annonce des marges à zéro (SafeAreaProvider), alors la barre du bas passait sous le trait de l'iPhone.
// On les mesure nous-mêmes. Sur iOS et Android, expo-router le fait déjà.
const Marges = Platform.OS === 'web' ? SafeAreaProvider : Fragment;

// Ces écrans ont déjà leur grand titre : le répéter dans l'en-tête fait doublon, à l'œil comme au lecteur d'écran.
const rien = () => null;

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
      // Web : le bouton d'expo-router s'annonce « Avisé, back » et ne fait que 30 px de haut.
      ...(Platform.OS === 'web' && { headerLeft: () => (
        <AuBordDeLaColonne cote="gauche"><BoutonIcone nom="retour" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></AuBordDeLaColonne>
      ) }),
    }}>
      <Stack.Screen name="(onglets)" options={{ headerShown: false, title: 'Avisé' }} />
      <Stack.Screen name="fiche/[id]" options={{ title: '', headerTitle: rien }} />
      {/* Noter : une feuille qui monte du bas, avec ses propres en-tête et barre de progression. */}
      <Stack.Screen name="noter" options={{ presentation: Platform.OS === 'web' ? 'transparentModal' : 'modal', animation: monter, headerShown: false, title: 'Noter' }} />
      <Stack.Screen name="connexion" options={{ presentation: 'modal', animation: monter, headerShown: false, title: 'Connexion' }} />
      <Stack.Screen name="bienvenue" options={{ title: 'Comment ça marche', headerTitle: rien }} />
      <Stack.Screen name="reglages" options={{ title: 'Réglages', headerTitle: rien }} />
      <Stack.Screen name="nouveau-mot-de-passe" options={{ title: 'Mot de passe' }} />
      <Stack.Screen name="story" options={{ presentation: 'modal', animation: monter, headerShown: false, title: 'Carte story' }} />
      <Stack.Screen name="admin" options={{ title: 'Modération', headerTitle: rien }} />
      <Stack.Screen name="legal" options={{ title: 'Mentions légales', headerTitle: rien }} />
      <Stack.Screen name="charte" options={{ title: 'Charte', headerTitle: rien }} />
      <Stack.Screen name="conditions" options={{ title: 'Conditions', headerTitle: rien }} />
      <Stack.Screen name="retrait" options={{ title: 'Une fiche parle de moi', headerTitle: rien }} />
      <Stack.Screen name="supprimer-compte" options={{ title: 'Supprimer ton compte Avisé', headerTitle: rien }} />
    </Stack>
  );

  return (
    <Marges>
      <SessionProvider>
        <StatusBar style={CLAIR ? 'dark' : 'light'} />
        <Indexation />
        <Titres />
        {ordi ? (
          <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.fond }}>
            <BarreLaterale />
            <View style={{ flex: 1 }}>{pile}</View>
          </View>
        ) : pile}
      </SessionProvider>
    </Marges>
  );
}
