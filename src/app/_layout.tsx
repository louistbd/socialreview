import { useFonts } from 'expo-font';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { BarreLaterale } from '@/components/Barres';
import { PALETTES } from '@/components/couleurs';
import '@/components/Installer';
import { POLICES } from '@/components/polices';
import { poserTitre } from '@/components/useTitre';
import { AuBordDeLaColonne, BoutonIcone, C, CLAIR, F, T, useMoinsDeMouvement, useOrdi } from '@/components/ui';
import { noterEcran } from '@/lib/ecran';
import { presentationVue } from '@/lib/presentation';
import { CONFIGUREE } from '@/lib/supabase';
import { SessionProvider } from '@/lib/useSession';

SplashScreen.preventAutoHideAsync();

// Web : l'anneau de focus au clavier, pas de flash au toucher, pas de mot seul en fin de texte. Les couleurs sont posées par
// ui.tsx ; la langue, le manifeste, les icônes et la couleur de la barre du téléphone sont dans public/index.html.
if (typeof document !== 'undefined') {
  // Le fond jaune du départ reste jusqu'au premier écran (Titres) : blanc plus tôt, on voyait un éclair et une demi-étoile.
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '#root [dir=auto]{text-wrap:pretty}@media (min-width:900px){#root h1[dir=auto],#root h2[dir=auto]{text-wrap:balance}}html,body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    // Un appui un peu long sur un bouton ne sélectionne pas son texte.
    '[role=button],[role=link],[role=tab],[role=radio],[role=checkbox]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    // Jaune puis noir : l'anneau se voit sur le blanc, sur le noir et sur le jaune.
    `[tabindex]:not([role=slider]):focus-visible,a:focus-visible{outline:2px solid ${PALETTES.clair.jaune};outline-offset:2px;box-shadow:0 0 0 6px ${PALETTES.clair.surJaune}}` +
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

// Première visite : la présentation se télécharge en même temps que l'accueil. Sinon, un téléphone lent montre un écran vide avant elle.
if (typeof window !== 'undefined' && window.location?.pathname === '/') {
  presentationVue().then((vue) => { if (!vue) import('./bienvenue').catch(() => {}); });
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

// Expo Router l'affiche à la place d'un écran qui plante.
export { Panne as ErrorBoundary } from '@/components/Panne';

// Un titre par écran : l'historique et les lecteurs d'écran s'y retrouvent. Une fiche pose le sien (useTitre).
const TITRES: Record<string, string> = {
  '/top': 'Top du mois', '/bienvenue': 'Comment ça marche', '/chercher': 'Chercher', '/moi': 'Moi', '/noter': "Noter quelqu'un", '/connexion': 'Connexion',
  '/nouveau-mot-de-passe': 'Nouveau mot de passe', '/story': 'Carte story', '/admin': 'Modération', '/legal': 'Mentions légales',
  '/charte': 'Charte', '/conditions': 'Conditions', '/supprimer-compte': 'Supprimer ton compte', '/retrait': 'Une fiche parle de moi',
};
function Titres() {
  const chemin = usePathname();
  useEffect(() => { noterEcran(chemin); }, [chemin]);
  // Le haut du téléphone (heure, batterie) : jaune au-dessus d'un haut d'écran jaune, sinon comme la page.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const jaune = ['/', '/top', '/chercher', '/moi', '/bienvenue'].includes(chemin);
    const mode = document.documentElement.dataset.mode === 'sombre' || !window.matchMedia('(prefers-color-scheme: light)').matches ? 'sombre' : 'clair';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', jaune ? PALETTES.clair.jaune : PALETTES[mode].fond);
    // Si le téléphone laisse voir un bout de page sous l'appli, il a la couleur du bas de l'écran.
    document.documentElement.style.backgroundColor = chemin === '/bienvenue' ? PALETTES.clair.surJaune : C.fond;
  }, [chemin]);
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

// La présentation prend toute la fenêtre.
const Laterale = () => (usePathname() === '/bienvenue' ? null : <BarreLaterale />);

// Un lien ouvert directement (/fiche/…, carte story, « Note-moi ») garde l'Accueil sous lui :
// la flèche de retour y mène, au lieu de laisser l'écran sans retour ni onglets.
export const unstable_settings = { anchor: '(onglets)' };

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
      <Stack.Screen name="bienvenue" options={{ presentation: 'modal', animation: 'fade', headerShown: false, title: 'Comment ça marche', contentStyle: { backgroundColor: C.jaune } }} />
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
    <SessionProvider>
      <StatusBar style={CLAIR ? 'dark' : 'light'} />
      <ModeStory />
      <Indexation />
      <Titres />
      {ordi ? (
        <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.fond }}>
          <Laterale />
          <View style={{ flex: 1 }}>{pile}</View>
        </View>
      ) : pile}
    </SessionProvider>
  );
}
