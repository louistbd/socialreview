import React, { createContext, ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Animated, Appearance, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, useWindowDimensions, View, type StyleProp, type ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CSS_COULEURS, PALETTES, VARIABLES, type Couleur } from './couleurs';
import { Icone, type NomIcone } from './Icone';

// Les couleurs, sombres ou claires selon le téléphone (couleurs.ts, DESIGN.md). Toujours passer par C, jamais par un code.
// Web : des variables CSS, qui changent en direct. iOS et Android : le mode est lu à l'ouverture de l'appli et gardé
// jusqu'à la prochaine, sinon la moitié des écrans (déjà dessinés) resterait dans l'autre mode.
export const CLAIR = Platform.OS !== 'web' && Appearance.getColorScheme() === 'light';
export const C: Record<Couleur, string> = Platform.OS === 'web' ? VARIABLES : CLAIR ? PALETTES.clair : PALETTES.sombre;
if (Platform.OS !== 'web') Appearance.setColorScheme(CLAIR ? 'light' : 'dark');
else if (typeof document !== 'undefined') document.head.appendChild(document.createElement('style')).textContent = CSS_COULEURS;

// Une police par graisse : sur Android, fontWeight ne choisit pas la graisse d'une police chargée.
// Web : une police du téléphone en attendant la nôtre, de la même famille (sinon le navigateur met du Times).
const attente = (nom: string, secours: string) => (Platform.OS === 'web' ? `${nom}, ${secours}` : nom);
export const F = {
  normal: attente('InstrumentSans_400Regular', 'system-ui, sans-serif'), moyen: attente('InstrumentSans_500Medium', 'system-ui, sans-serif'),
  demi: attente('InstrumentSans_600SemiBold', 'system-ui, sans-serif'),
  // Les titres, les notes et les rangs. Jamais du texte à lire.
  gros: attente('PassionOne_700Bold', 'Impact, "Arial Narrow", sans-serif'),
};

// Échelle typographique (DESIGN.md).
export const T = StyleSheet.create({
  grand: { fontFamily: F.gros, fontSize: 46, lineHeight: 45, color: C.texte },
  titre: { fontFamily: F.gros, fontSize: 38, lineHeight: 38, color: C.texte },
  section: { fontFamily: F.gros, fontSize: 26, lineHeight: 28, color: C.texte },
  corps: { fontFamily: F.normal, fontSize: 16, lineHeight: 23, color: C.texte },
  label: { fontFamily: F.moyen, fontSize: 15, lineHeight: 20, color: C.texte },
  doux: { fontFamily: F.normal, fontSize: 14, lineHeight: 20, color: C.doux },
  mention: { fontFamily: F.normal, fontSize: 13, lineHeight: 18, color: C.faible },
});

const natif = Platform.OS !== 'web';
export const web = Platform.OS === 'web';

// Respecte « réduire les animations » du téléphone ou du navigateur (prefers-reduced-motion).
export function useMoinsDeMouvement() {
  const [moins, setMoins] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMoins);
    const abo = AccessibilityInfo.addEventListener('reduceMotionChanged', setMoins);
    return () => abo.remove();
  }, []);
  return moins;
}

// Web : tous les titres sont des <h1> sans niveau ; à étaler sur les titres de section.
export const NIVEAU_2 = (web ? { 'aria-level': 2 } : {}) as object;
// Très gros texte (réglage du téléphone) : les grands titres grandissent moins, le corps grandit sans limite.
export const MAX_TITRE = 1.6;

// Marge d'écran : 20 px sur les petits téléphones, 24 px au-delà.
export const useMarge = () => (useWindowDimensions().width < 375 ? 20 : 24);
// Ordinateur : barre latérale au lieu des onglets du bas.
export const LARGEUR_ORDI = 900;
export const LARGEUR_BARRE = 248;
export function useOrdi() {
  const { width } = useWindowDimensions();
  return web && width >= LARGEUR_ORDI;
}

// Grand écran : la flèche de retour et « ··· » restent près du contenu, au lieu de partir au bord de la fenêtre.
export function AuBordDeLaColonne({ cote, children }: { cote: 'gauche' | 'droite'; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const bord = useOrdi() ? Math.max(0, (width - LARGEUR_BARRE - 600) / 2 - 72) : 0;
  return <View style={cote === 'gauche' ? { marginLeft: bord } : { marginRight: bord }}>{children}</View>;
}

// Vrai sur le jaune : les boutons, les liens et les champs y gardent les mêmes couleurs dans les deux modes.
export const SurJaune = createContext(false);

// Un écran qui défile. `plein` : pas d'en-tête de navigation au-dessus, on respecte donc l'encoche, et le haut est jaune.
// `titre` : le grand titre. `bandeau` : ce qui va dans le jaune, sous le titre ou à sa place. `affiche` : de bord à bord, avant tout le reste.
export function Ecran({ children, titre, droite, plein, onRefresh, large, bandeau, affiche }: {
  children?: ReactNode; titre?: string; droite?: ReactNode; plein?: boolean; onRefresh?: () => Promise<unknown>; large?: boolean; bandeau?: ReactNode; affiche?: ReactNode;
}) {
  const marge = useMarge();
  const { top, bottom } = useSafeAreaInsets();
  const ordi = useOrdi();
  const { width } = useWindowDimensions();
  // Un long pseudo rétrécit pour tenir sur sa ligne, plutôt que d'être coupé au milieu ; un titre ordinaire garde sa taille.
  const mot = Math.max(1, ...(titre ?? '').split(/\s+/).map((m) => m.length));
  const taille = Math.round(Math.min(46, Math.max(24, (Math.min(width - 2 * marge, 600) - (droite ? 144 : 0)) / (mot * 0.6))));
  const [rafraichit, setRafraichit] = useState(false);
  const tirer = onRefresh && (async () => { setRafraichit(true); await onRefresh(); setRafraichit(false); });
  const colonne = [s.colonne, large && { maxWidth: 1040 }];
  const tete = titre && (
    <View style={s.titreLigne}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={[T.grand, { flex: 1, minWidth: 0, fontSize: taille, lineHeight: taille }, plein && { color: C.surJaune }, web && ({ overflowWrap: 'anywhere' } as object)]}>{titre}</Text>
      {droite}
    </View>
  );
  return (
    <ScrollView
      style={{ backgroundColor: C.fond }} keyboardShouldPersistTaps="handled"
      // Sur le web, « on-drag » enlève le champ des mains à tout défilement, même quand le navigateur défile pour le montrer.
      keyboardDismissMode={web ? 'none' : 'on-drag'}
      automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior={plein ? 'never' : 'automatic'}
      refreshControl={tirer && natif ? <RefreshControl refreshing={rafraichit} onRefresh={tirer} tintColor={plein ? C.surJaune : C.accent} colors={['#111111']} progressBackgroundColor="#FFFFFF" /> : undefined}
      contentContainerStyle={{ paddingBottom: 40 + (plein ? 0 : bottom) }}>
      {plein && (
        <View style={[s.bandeau, { paddingHorizontal: marge, paddingTop: top + (ordi ? 40 : 16) }]}>
          {/* iOS : on tire l'écran vers le bas, et c'est encore du jaune. */}
          {natif && <View style={{ position: 'absolute', left: 0, right: 0, top: -800, height: 800, backgroundColor: C.jaune }} />}
          {natif && <StatusBar style="dark" />}
          <SurJaune.Provider value><View style={colonne}>{tete}{bandeau}</View></SurJaune.Provider>
        </View>
      )}
      {affiche}
      <View style={{ paddingHorizontal: marge, paddingTop: plein || affiche ? 24 : 12, alignItems: 'center' }}>
        <View style={colonne}>
          {!plein && tete && <View style={{ marginBottom: 8 }}>{tete}</View>}
          {children}
        </View>
      </View>
    </ScrollView>
  );
}

type Variante = 'plein' | 'secondaire' | 'discret' | 'danger';
const v0 = (variante?: Variante, secondaire?: boolean): Variante => variante ?? (secondaire ? 'secondaire' : 'plein');
export function Bouton({ titre, onPress, secondaire, variante, desactive, chargement, titreChargement, fait, icone, petit, label }: {
  titre: string; onPress: () => void; secondaire?: boolean; variante?: Variante; desactive?: boolean; chargement?: boolean;
  titreChargement?: string; fait?: string; icone?: NomIcone; petit?: boolean; label?: string;
}) {
  const jaune = useContext(SurJaune);
  const survol = v0(variante, secondaire) === 'secondaire' ? C.bord : C.haute;
  const v: Variante = v0(variante, secondaire);
  const off = desactive || chargement || !!fait;
  const plein = v === 'plein' && !desactive;
  const couleur = plein ? (jaune ? '#FFFFFF' : C.surBouton) : jaune ? C.surJaune : desactive ? C.faible : v === 'danger' ? C.erreur : C.texte;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off} accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: chargement }} aria-busy={chargement}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.bouton, petit && s.boutonPetit, !plein && (v === 'discret' ? s.boutonDiscret : s.boutonSec),
        v === 'danger' && !desactive && { backgroundColor: C.erreurFond },
        jaune ? { backgroundColor: plein ? '#111111' : v === 'discret' ? 'transparent' : '#FFFFFF' }
          : hovered && !off && { backgroundColor: plein ? C.boutonSurvol : survol },
        jaune && hovered && !off && plein && { backgroundColor: '#333333' },
        pressed && { transform: [{ scale: 0.97 }] }, pressed && !jaune && { backgroundColor: plein ? C.boutonPresse : survol },
      ]}>
      <View style={s.rangee}>
        {fait ? <Icone nom="coche" couleur={couleur} /> : chargement ? <ActivityIndicator color={couleur} /> : icone ? <Icone nom={icone} couleur={couleur} /> : null}
        {(!chargement || titreChargement) && (
          <Text style={[s.boutonTxt, petit && { fontSize: 15 }, { color: couleur }]}>{fait ?? (chargement ? titreChargement : titre)}</Text>
        )}
      </View>
    </Pressable>
  );
}

// Lien d'action en texte : zone tactile de 44 px même si le texte est petit.
export function Action({ titre, onPress, icone, couleur: demandee, label }: { titre: string; onPress: () => void; icone?: NomIcone; couleur?: string; label?: string }) {
  const jaune = useContext(SurJaune);
  const couleur = demandee ?? (jaune ? C.surJaune : C.texte);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}>
      {icone && <Icone nom={icone} taille={18} couleur={couleur} />}
      <Text style={[T.label, { color: couleur, textDecorationLine: 'underline' }]}>{titre}</Text>
    </Pressable>
  );
}

// Bouton rond d'icône (fermer, options) : 44 × 44.
export function BoutonIcone({ nom, onPress, label, couleur = C.texte, fond }: { nom: NomIcone; onPress: () => void; label: string; couleur?: string; fond?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.boutonIcone, fond && { backgroundColor: '#FFFFFF' }, (pressed || hovered) && { backgroundColor: fond ? '#E4E4E4' : C.haute }]}>
      <Icone nom={nom} taille={22} couleur={fond ? '#111111' : couleur} />
    </Pressable>
  );
}

// Champ de saisie : label toujours visible, et les états focus, valide, invalide, désactivé et chargement.
export function Champ({
  label, optionnel, icone, prefixe, aide, erreur, valide, chargement, max, style, multiline, editable = true, onFocus, onBlur, grand, viser, ...props
}: TextInputProps & {
  label: string; optionnel?: boolean; icone?: NomIcone; prefixe?: string; aide?: ReactNode; erreur?: string | null;
  valide?: boolean; chargement?: boolean; max?: number; grand?: boolean;
  // Passe à vrai : le curseur va dans le champ.
  viser?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const [hauteur, setHauteur] = useState(0);
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  // Sur le web, onContentSizeChange ne suit pas la saisie : on mesure la zone de texte nous-mêmes.
  useLayoutEffect(() => {
    if (!multiline || Platform.OS !== 'web' || !ref.current) return;
    const zone = ref.current as unknown as HTMLTextAreaElement;
    zone.style.height = 'auto';
    setHauteur(zone.scrollHeight);
  }, [multiline, props.value]);
  useEffect(() => { if (viser) ref.current?.focus(); }, [viser]);
  const longueur = typeof props.value === 'string' ? props.value.length : 0;
  const jaune = useContext(SurJaune);
  const bordure = erreur ? C.erreur : jaune ? '#111111' : focus ? C.texte : C.bordChamp;
  const taille = grand ? 20 : 16;
  return (
    <View style={{ gap: 8, opacity: editable ? 1 : 0.5 }}>
      <Text style={[T.label, jaune && { color: C.surJaune }]}>
        {label}{optionnel && <Text style={{ color: C.faible, fontFamily: F.normal }}>  facultatif</Text>}
      </Text>
      <View style={[s.champ, grand && { minHeight: 60 }, { borderColor: bordure }, multiline && s.champMulti, jaune && { backgroundColor: '#FFFFFF', borderWidth: 2 }]}>
        {icone && <View style={s.icone}><Icone nom={icone} couleur={jaune ? '#111111' : focus ? C.texte : C.doux} /></View>}
        {prefixe && <Text style={[T.corps, { fontSize: taille, color: C.doux, marginLeft: icone ? -4 : 16 }]}>{prefixe}</Text>}
        <TextInput
          ref={ref} placeholderTextColor={C.faible} selectionColor={C.accent} cursorColor={C.accent}
          accessibilityLabel={label} editable={editable} multiline={multiline} maxLength={max ?? props.maxLength}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          onContentSizeChange={multiline ? (e) => setHauteur(e.nativeEvent.contentSize.height) : undefined}
          {...props}
          style={[
            s.saisie, { fontSize: taille }, jaune && { color: '#111111' }, (icone || prefixe) && { paddingLeft: prefixe ? 1 : 0 },
            multiline && { minHeight: 140, height: Math.min(Math.max(140, hauteur), 320), textAlignVertical: 'top', paddingTop: 15, paddingBottom: max ? 36 : 15 },
            style,
          ]}
        />
        {chargement && <ActivityIndicator color={C.doux} style={{ marginRight: 16 }} />}
        {!chargement && valide && !erreur && <View style={{ marginRight: 14 }}><Icone nom="coche" couleur={C.ok} /></View>}
        {max !== undefined && (
          <Text style={[T.mention, s.compteur, longueur >= max ? { color: C.erreur } : longueur >= max * 0.9 && { color: C.texte }]}
            accessibilityLabel={`${longueur} caractères sur ${max}`}>
            {longueur} / {max}
          </Text>
        )}
      </View>
      {erreur ? <Erreur texte={erreur} /> : aide ? (typeof aide === 'string' ? <Text style={[T.mention, jaune && { color: C.surJaune }]}>{aide}</Text> : aide) : null}
    </View>
  );
}

// Case à cocher : toute la ligne se touche, et c'est une vraie case pour les lecteurs d'écran.
export function Case({ coche, onChange, label, aide, children }: { coche: boolean; onChange: (v: boolean) => void; label: string; aide?: string; children?: ReactNode }) {
  const moins = useMoinsDeMouvement();
  const [echelle] = useState(() => new Animated.Value(1));
  const basculer = () => {
    onChange(!coche);
    if (moins) return;
    echelle.setValue(0.82);
    Animated.spring(echelle, { toValue: 1, speed: 28, bounciness: 9, useNativeDriver: natif }).start();
  };
  return (
    <Pressable onPress={basculer} accessibilityRole="checkbox" accessibilityState={{ checked: coche }} aria-checked={coche}
      accessibilityLabel={web && aide ? `${label}. ${aide}` : label} accessibilityHint={aide} style={({ pressed }) => [s.case, pressed && { opacity: 0.8 }]}>
      <Animated.View style={[s.boite, coche && s.boiteCochee, { transform: [{ scale: echelle }] }]}>
        {coche && <Icone nom="coche" taille={16} couleur={C.surBouton} />}
      </Animated.View>
      <View style={{ flex: 1, gap: 4 }}>
        {children ?? <Text style={T.corps}>{label}</Text>}
        {aide && <Text style={T.mention}>{aide}</Text>}
      </View>
    </Pressable>
  );
}

// Puce à choisir (rôle, qualités, filtre) : seule ou parmi plusieurs. Avec `aide`, une carte de deux lignes.
export function Puce({ titre, choisie, onPress, seule, aide, style, desactive }: {
  titre: string; choisie: boolean; onPress: () => void; seule?: boolean; aide?: string; style?: StyleProp<ViewStyle>; desactive?: boolean;
}) {
  const jaune = useContext(SurJaune);
  const couleur = jaune ? (choisie ? '#FFFFFF' : '#111111') : choisie ? C.surBouton : C.texte;
  return (
    <Pressable onPress={onPress} disabled={desactive} accessibilityRole={seule ? 'radio' : 'checkbox'}
      accessibilityState={seule ? { selected: choisie, disabled: desactive } : { checked: choisie, disabled: desactive }} aria-checked={choisie} accessibilityLabel={aide ? `${titre}. ${aide}` : titre}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.puce, aide && s.puceAide, choisie && s.puceChoisie, !choisie && !jaune && (pressed || hovered) && { backgroundColor: C.haute },
        jaune && { borderColor: '#111111', backgroundColor: choisie ? '#111111' : 'transparent' },
        pressed && { transform: [{ scale: 0.97 }] }, desactive && { opacity: 0.4 }, style,
      ]}>
      {aide ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[T.label, { color: couleur, fontFamily: F.demi }]}>{titre}</Text>
          </View>
          <Text style={[T.mention, { color: choisie ? C.surBouton : C.doux }]}>{aide}</Text>
        </>
      ) : (
        <>
          {choisie && !seule && <Icone nom="coche" taille={16} couleur={couleur} />}
          <Text style={[T.label, { color: couleur, flexShrink: 1 }]}>{titre}</Text>
        </>
      )}
    </Pressable>
  );
}

// Étiquette en lecture seule (qualités d'une fiche, badges).
export const Etiquette = ({ children, icone }: { children: ReactNode; icone?: NomIcone }) => (
  <View style={s.etiquette}>
    {icone && <Icone nom={icone} taille={15} couleur={C.accent} />}
    <Text style={[T.doux, { color: C.texte, flexShrink: 1 }]}>{children}</Text>
  </View>
);

// Groupe de lignes (réglages, résultats) : des lignes à même la page, séparées par un filet.
export function Groupe({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const enfants = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {enfants.map((e, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: C.bord }}>{e}</View>
      ))}
    </View>
  );
}

export function Ligne({ titre, detail, gauche, droite, onPress, label, danger, chevron = !!onPress }: {
  titre: string; detail?: ReactNode; gauche?: ReactNode; droite?: ReactNode; onPress?: () => void; label?: string; danger?: boolean; chevron?: boolean;
}) {
  const { fontScale, width } = useWindowDimensions();
  const grosTexte = fontScale > 1.3 || width < 300; // Web : le zoom à 200 % rétrécit la fenêtre.
  const contenu = (
    <>
      {gauche}
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={[T.corps, danger && { color: C.erreur }]} numberOfLines={grosTexte ? undefined : 2}>{titre}</Text>
        {typeof detail === 'string' ? <Text style={T.mention} numberOfLines={grosTexte ? undefined : 2}>{detail}</Text> : detail}
      </View>
      {droite}
      {chevron && <Icone nom="chevron" taille={18} couleur={C.faible} />}
    </>
  );
  if (!onPress) return <View style={s.ligne}>{contenu}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.ligne, (pressed || hovered) && { backgroundColor: C.haute }]}>
      {contenu}
    </Pressable>
  );
}

// Titre de section, avec une action à droite si besoin. `premiere` : juste sous le haut de l'écran, sans marge.
export const Section = ({ titre, action, premiere }: { titre: string; action?: ReactNode; premiere?: boolean }) => (
  <View style={[s.titreLigne, !premiere && { marginTop: 28 }]}>
    <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { flex: 1 }]}>{titre}</Text>
    {action}
  </View>
);

// Bloc gris qui pulse pendant le chargement (immobile si on réduit les animations).
export function Squelette({ h = 16, l = '100%', rond = 8 }: { h?: number; l?: number | `${number}%`; rond?: number }) {
  const moins = useMoinsDeMouvement();
  const [op] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    if (moins) return;
    const boucle = Animated.loop(Animated.sequence([
      Animated.timing(op, { toValue: 1, duration: 700, useNativeDriver: natif }),
      Animated.timing(op, { toValue: 0.55, duration: 700, useNativeDriver: natif }),
    ]));
    boucle.start();
    return () => boucle.stop();
  }, [moins, op]);
  return <Animated.View style={{ height: h, width: l, borderRadius: rond, backgroundColor: C.haute, opacity: op }} />;
}

// Squelette d'une ligne de liste (pastille + deux lignes de texte).
export const SqueletteLigne = () => (
  <View accessible accessibilityRole="progressbar" accessibilityLabel="Chargement" style={[s.ligne, { gap: 14 }]}>
    <Squelette h={44} l={44} rond={22} />
    <View style={{ flex: 1, gap: 8 }}><Squelette h={14} l="55%" /><Squelette h={12} l="35%" /></View>
  </View>
);

// État vide : dit quoi faire, pas seulement qu'il n'y a rien.
export function Vide({ titre, texte, action, onAction }: { titre: string; texte?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.vide}>
      <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>{titre}</Text>
      {texte && <Text style={[T.corps, { color: C.doux }]}>{texte}</Text>}
      {action && onAction && <View style={{ marginTop: 8 }}><Bouton titre={action} onPress={onAction} /></View>}
    </View>
  );
}

// Feuille qui monte du bas (actions, choix). Au centre de l'écran sur ordinateur.
export function Feuille({ visible, onClose, titre, children }: { visible: boolean; onClose: () => void; titre: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  const ordi = useOrdi();
  const moins = useMoinsDeMouvement();
  return (
    <Modal visible={visible} transparent animationType={moins ? 'none' : ordi ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.feuilleFond, ordi && { justifyContent: 'center', alignItems: 'center' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" accessibilityRole="button" />
        <View accessibilityViewIsModal style={[s.feuille, { paddingBottom: 20 + bottom }, ordi && { borderRadius: 14, paddingTop: 16, width: 460, maxWidth: '92%' }]}>
          {!ordi && <View style={s.poignee} />}
          <View style={[s.titreLigne, { marginBottom: 4 }]}>
            <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { flex: 1 }]}>{titre}</Text>
            <BoutonIcone nom="fermer" label="Fermer" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 560 }} contentContainerStyle={{ gap: 14 }}><SurJaune.Provider value={false}>{children}</SurJaune.Provider></ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export const Erreur = ({ texte }: { texte: string | null }) =>
  texte ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.rangee, { alignItems: 'flex-start', gap: 8 }]}>
      <View style={{ marginTop: 1 }}><Icone nom="alerte" taille={18} couleur={C.erreur} /></View>
      <Text style={[T.doux, { color: C.erreur, flex: 1 }]}>{texte}</Text>
    </View>
  ) : null;

// Une chose à savoir avant de continuer (délai de 24 h, règle, stockage bloqué).
export const Note = ({ children }: { children: ReactNode }) => (
  <View accessibilityLiveRegion="polite" style={s.note}>{typeof children === 'string' ? <Text style={[T.doux, { color: C.texte }]}>{children}</Text> : children}</View>
);

// Message de confirmation discret (réussite).
export function Info({ texte }: { texte: string | null }) {
  const jaune = useContext(SurJaune);
  return texte ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.rangee, { alignItems: 'flex-start', gap: 8 }]}>
      <View style={{ marginTop: 1 }}><Icone nom="coche" taille={18} couleur={jaune ? C.surJaune : C.ok} /></View>
      <Text style={[T.doux, { color: jaune ? C.surJaune : C.texte, flex: 1 }]}>{texte}</Text>
    </View>
  ) : null;
}

export const Titre = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={T.titre}>{children}</Text>;
export const Doux = ({ children }: { children: ReactNode }) => <Text style={T.doux}>{children}</Text>;
export const Carte = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.carte, style]}>{children}</View>
);

export const virgule = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

const s = StyleSheet.create({
  colonne: { width: '100%', maxWidth: 600, gap: 16 },
  bandeau: { backgroundColor: C.jaune, paddingBottom: 24, alignItems: 'center' },
  titreLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rangee: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bouton: { backgroundColor: C.bouton, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', minHeight: 54 },
  boutonPetit: { minHeight: 44, paddingHorizontal: 16 },
  boutonSec: { backgroundColor: C.haute },
  boutonDiscret: { backgroundColor: 'transparent' },
  boutonTxt: { flexShrink: 1, textAlign: 'center', fontFamily: F.demi, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  boutonIcone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  champ: { flexDirection: 'row', alignItems: 'center', minHeight: 52, backgroundColor: C.carte, borderRadius: 10, borderWidth: 1.5 },
  champMulti: { alignItems: 'stretch' },
  icone: { paddingLeft: 16, paddingRight: 10 },
  saisie: {
    flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 16, fontSize: 16, color: C.texte, fontFamily: F.normal,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : null),
  },
  compteur: { position: 'absolute', right: 14, bottom: 10 },
  case: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', minHeight: 44, paddingVertical: 10 },
  boite: { width: 24, height: 24, borderRadius: 5, borderWidth: 1.5, borderColor: C.doux, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  boiteCochee: { backgroundColor: C.bouton, borderColor: C.bouton },
  carte: { borderRadius: 12, borderWidth: 1.5, borderColor: C.bord, padding: 16, gap: 10 },
  puce: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 10,
    backgroundColor: C.carte, borderWidth: 1.5, borderColor: C.bordChamp,
  },
  puceAide: { flexDirection: 'column', alignItems: 'flex-start', gap: 4, paddingVertical: 12, minHeight: 72 },
  puceChoisie: { backgroundColor: C.bouton, borderColor: C.bouton },
  etiquette: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 6, backgroundColor: C.haute },
  note: { padding: 14, borderRadius: 8, backgroundColor: C.haute, gap: 8 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 8, marginHorizontal: -8, paddingVertical: 12, borderRadius: 8 },
  vide: { gap: 10, paddingVertical: 20 },
  feuilleFond: { flex: 1, backgroundColor: C.voile, justifyContent: 'flex-end' },
  feuille: { backgroundColor: C.barre, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  poignee: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.bord, marginBottom: 6 },
});
