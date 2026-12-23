import React, { createContext, ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Animated, Appearance, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, useWindowDimensions, View, type StyleProp, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CSS_COULEURS, PALETTES, SUR_TEINTE, TEINTES, VARIABLES, type Couleur } from './couleurs';
import { Icone, type NomIcone } from './Icone';

// Les couleurs, sombres ou claires selon le téléphone (couleurs.ts, DESIGN.md). Toujours passer par C, jamais par un code.
// Web : des variables CSS, qui changent en direct. iOS et Android : le mode est lu à l'ouverture de l'appli et gardé
// jusqu'à la prochaine, sinon la moitié des écrans (déjà dessinés) resterait dans l'autre mode.
export const CLAIR = Platform.OS !== 'web' && Appearance.getColorScheme() === 'light';
export const C: Record<Couleur, string> = Platform.OS === 'web' ? VARIABLES : CLAIR ? PALETTES.clair : PALETTES.sombre;
if (Platform.OS !== 'web') Appearance.setColorScheme(CLAIR ? 'light' : 'dark');
else if (typeof document !== 'undefined') document.head.appendChild(document.createElement('style')).textContent = CSS_COULEURS;

// Une police par graisse : sur Android, fontWeight ne choisit pas la graisse d'une police chargée.
export const F = {
  normal: 'InstrumentSans_400Regular', moyen: 'InstrumentSans_500Medium',
  demi: 'InstrumentSans_600SemiBold',
};

// Échelle typographique (DESIGN.md).
export const T = StyleSheet.create({
  grand: { fontFamily: F.demi, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: C.texte },
  titre: { fontFamily: F.demi, fontSize: 28, lineHeight: 34, letterSpacing: -0.7, color: C.texte },
  section: { fontFamily: F.demi, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: C.texte },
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

// Un écran qui défile. `titre` : grand titre en tête, comme les écrans principaux d'une appli.
// `plein` : pas d'en-tête de navigation au-dessus, on respecte donc l'encoche.
export function Ecran({ children, titre, droite, plein, onRefresh, large, sousTitre }: {
  children: ReactNode; titre?: string; droite?: ReactNode; plein?: boolean; onRefresh?: () => Promise<unknown>; large?: boolean;
  sousTitre?: ReactNode;
}) {
  const marge = useMarge();
  const { top, bottom } = useSafeAreaInsets();
  const ordi = useOrdi();
  const { width } = useWindowDimensions();
  // Un long pseudo rétrécit pour tenir sur sa ligne, plutôt que d'être coupé au milieu ; un titre ordinaire reste à 34.
  const mot = Math.max(1, ...(titre ?? '').split(/\s+/).map((m) => m.length));
  const taille = Math.round(Math.min(34, Math.max(20, (Math.min(width - 2 * marge, 600) - (droite ? 60 : 0)) / (mot * 0.56))));
  const [rafraichit, setRafraichit] = useState(false);
  const tirer = onRefresh && (async () => { setRafraichit(true); await onRefresh(); setRafraichit(false); });
  return (
    <ScrollView
      style={{ backgroundColor: C.fond }} keyboardShouldPersistTaps="handled"
      // Sur le web, « on-drag » enlève le champ des mains à tout défilement, même quand le navigateur défile pour le montrer.
      keyboardDismissMode={web ? 'none' : 'on-drag'}
      automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="automatic"
      refreshControl={tirer && natif ? <RefreshControl refreshing={rafraichit} onRefresh={tirer} tintColor={C.accent} colors={[C.accent]} progressBackgroundColor={C.carte} /> : undefined}
      contentContainerStyle={{
        paddingHorizontal: marge, paddingTop: (plein ? top : 0) + (ordi ? 40 : plein && web ? 24 : 12), paddingBottom: 40 + (plein ? 0 : bottom),
        alignItems: 'center',
      }}>
      <View style={[s.colonne, large && { maxWidth: 1040 }]}>
        {titre && (
          <View style={{ gap: 6, marginBottom: 8 }}>
            <View style={s.titreLigne}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={[T.grand, { flex: 1, minWidth: 0 }, taille < 34 && { fontSize: taille, lineHeight: taille + 6, letterSpacing: -0.5 }, web && ({ overflowWrap: 'anywhere' } as object)]}>{titre}</Text>
              {droite}
            </View>
            {sousTitre}
          </View>
        )}
        {children}
      </View>
    </ScrollView>
  );
}

// Vrai dans une Carte ou une Feuille : un bouton secondaire de la même couleur que son support ne se verrait pas.
const SurCarte = createContext(false);

type Variante = 'plein' | 'secondaire' | 'discret' | 'danger';
export function Bouton({ titre, onPress, secondaire, variante, desactive, chargement, titreChargement, fait, icone, petit, label }: {
  titre: string; onPress: () => void; secondaire?: boolean; variante?: Variante; desactive?: boolean; chargement?: boolean;
  titreChargement?: string; fait?: string; icone?: NomIcone; petit?: boolean; label?: string;
}) {
  const surCarte = useContext(SurCarte);
  const survol = surCarte ? C.bord : C.haute;
  const v: Variante = variante ?? (secondaire ? 'secondaire' : 'plein');
  const off = desactive || chargement || !!fait;
  const plein = v === 'plein' && !desactive;
  const couleur = plein ? C.surAmbre : desactive ? C.faible : v === 'danger' ? C.erreur : v === 'discret' ? C.accent : C.texte;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off} accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: chargement }} aria-busy={chargement}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.bouton, petit && s.boutonPetit, !plein && (v === 'discret' ? s.boutonDiscret : surCarte ? s.boutonSurCarte : s.boutonSec),
        v === 'danger' && !desactive && { backgroundColor: C.erreurFond },
        hovered && !off && { backgroundColor: plein ? C.accentSurvol : survol },
        pressed && { backgroundColor: plein ? C.accentPresse : survol, transform: [{ scale: 0.98 }] },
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
export function Action({ titre, onPress, icone, couleur = C.accent, label }: { titre: string; onPress: () => void; icone?: NomIcone; couleur?: string; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          {icone && <Icone nom={icone} taille={18} couleur={couleur} />}
          <Text style={[T.doux, { color: couleur, fontFamily: F.moyen }, hovered && { textDecorationLine: 'underline' }]}>{titre}</Text>
        </>
      )}
    </Pressable>
  );
}

// Bouton rond d'icône (fermer, options) : 44 × 44.
export function BoutonIcone({ nom, onPress, label, couleur = C.texte, fond }: { nom: NomIcone; onPress: () => void; label: string; couleur?: string; fond?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.boutonIcone, fond && { backgroundColor: C.carte }, (pressed || hovered) && { backgroundColor: C.haute }]}>
      <Icone nom={nom} taille={22} couleur={couleur} />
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
  const bordure = erreur ? C.erreur : focus ? C.accent : C.bordChamp;
  const taille = grand ? 20 : 16;
  return (
    <View style={{ gap: 8, opacity: editable ? 1 : 0.5 }}>
      <Text style={T.label}>
        {label}{optionnel && <Text style={{ color: C.faible, fontFamily: F.normal }}>  facultatif</Text>}
      </Text>
      <View style={[s.champ, grand && { minHeight: 60 }, { borderColor: bordure }, focus && !erreur && s.champFocus, multiline && s.champMulti]}>
        {icone && <View style={s.icone}><Icone nom={icone} couleur={focus ? C.accent : C.doux} /></View>}
        {prefixe && <Text style={[T.corps, { fontSize: taille, color: C.doux, marginLeft: icone ? -4 : 16 }]}>{prefixe}</Text>}
        <TextInput
          ref={ref} placeholderTextColor={C.faible} selectionColor={C.accent} cursorColor={C.accent}
          accessibilityLabel={label} editable={editable} multiline={multiline} maxLength={max ?? props.maxLength}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          onContentSizeChange={multiline ? (e) => setHauteur(e.nativeEvent.contentSize.height) : undefined}
          {...props}
          style={[
            s.saisie, { fontSize: taille }, (icone || prefixe) && { paddingLeft: prefixe ? 1 : 0 },
            multiline && { minHeight: 140, height: Math.min(Math.max(140, hauteur), 320), textAlignVertical: 'top', paddingTop: 15, paddingBottom: max ? 36 : 15 },
            style,
          ]}
        />
        {chargement && <ActivityIndicator color={C.doux} style={{ marginRight: 16 }} />}
        {!chargement && valide && !erreur && <View style={{ marginRight: 14 }}><Icone nom="coche" couleur={C.ok} /></View>}
        {max !== undefined && (
          <Text style={[T.mention, s.compteur, longueur >= max ? { color: C.erreur } : longueur >= max * 0.9 && { color: C.accent }]}
            accessibilityLabel={`${longueur} caractères sur ${max}`}>
            {longueur} / {max}
          </Text>
        )}
      </View>
      {erreur ? <Erreur texte={erreur} /> : aide ? (typeof aide === 'string' ? <Text style={T.mention}>{aide}</Text> : aide) : null}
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
        {coche && <Icone nom="coche" taille={16} couleur={C.surAmbre} />}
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
  const couleur = choisie ? C.surAmbre : C.texte;
  return (
    <Pressable onPress={onPress} disabled={desactive} accessibilityRole={seule ? 'radio' : 'checkbox'}
      accessibilityState={seule ? { selected: choisie, disabled: desactive } : { checked: choisie, disabled: desactive }} aria-checked={choisie} accessibilityLabel={aide ? `${titre}. ${aide}` : titre}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.puce, aide && s.puceAide, choisie && s.puceChoisie, !choisie && (pressed || hovered) && { backgroundColor: C.haute },
        pressed && { transform: [{ scale: 0.97 }] }, desactive && { opacity: 0.4 }, style,
      ]}>
      {aide ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {choisie && <Icone nom="coche" taille={16} couleur={couleur} />}
            <Text style={[T.label, { color: couleur, fontFamily: F.demi }]}>{titre}</Text>
          </View>
          <Text style={[T.mention, { color: choisie ? C.surAmbre : C.doux }]}>{aide}</Text>
        </>
      ) : (
        <>
          {choisie && <Icone nom="coche" taille={16} couleur={couleur} />}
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

// L'initiale de la personne, sur une teinte qui ne dépend que de son nom.
export function Monogramme({ nom, taille = 44 }: { nom: string; taille?: number }) {
  const propre = nom.replace(/^@/, '');
  let h = 0;
  for (const c of propre) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const lettres = propre.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((m) => [...m][0].toUpperCase()).join('') || '?';
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden
      style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: TEINTES[h % TEINTES.length], alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ fontFamily: F.demi, fontSize: taille * 0.38, color: SUR_TEINTE, letterSpacing: -0.3 }}>{lettres}</Text>
    </View>
  );
}

// Groupe de lignes (réglages, résultats) : une surface, des lignes séparées par un filet.
export function Groupe({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const enfants = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[s.groupe, style]}>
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

// Trois ou quatre choses à savoir : rien à toucher, donc pas de carte, sinon on les prend pour des boutons.
export const Points = ({ points }: { points: [NomIcone, string, string][] }) => (
  <View style={{ gap: 18 }}>
    {points.map(([icone, titre, detail]) => (
      <View key={titre} style={{ flexDirection: 'row', gap: 14 }}>
        <View style={s.pointIcone}><Icone nom={icone} taille={20} couleur={C.accent} /></View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[T.corps, { fontFamily: F.demi }]}>{titre}</Text>
          <Text style={T.doux}>{detail}</Text>
        </View>
      </View>
    ))}
  </View>
);

// Titre de section, avec une action à droite si besoin.
export const Section = ({ titre, action }: { titre: string; action?: ReactNode }) => (
  <View style={[s.titreLigne, { marginTop: 24 }]}>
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
export function Vide({ icone, titre, texte, action, onAction }: { icone: NomIcone; titre: string; texte?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.vide}>
      <View style={s.videIcone}><Icone nom={icone} taille={26} couleur={C.accent} /></View>
      <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { textAlign: 'center' }]}>{titre}</Text>
      {texte && <Text style={[T.doux, { textAlign: 'center', maxWidth: 340 }]}>{texte}</Text>}
      {action && onAction && <View style={{ marginTop: 8, alignSelf: 'stretch' }}><Bouton titre={action} onPress={onAction} /></View>}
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
        <View accessibilityViewIsModal style={[s.feuille, { paddingBottom: 20 + bottom }, ordi && { borderRadius: 20, width: 460, maxWidth: '92%' }]}>
          {!ordi && <View style={s.poignee} />}
          <View style={[s.titreLigne, { marginBottom: 4 }]}>
            <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { flex: 1 }]}>{titre}</Text>
            <BoutonIcone nom="fermer" label="Fermer" onPress={onClose} couleur={C.doux} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 560 }} contentContainerStyle={{ gap: 14 }}><SurCarte.Provider value>{children}</SurCarte.Provider></ScrollView>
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

// Message de confirmation discret (réussite).
export const Info = ({ texte }: { texte: string | null }) =>
  texte ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.rangee, { alignItems: 'flex-start', gap: 8 }]}>
      <View style={{ marginTop: 1 }}><Icone nom="coche" taille={18} couleur={C.ok} /></View>
      <Text style={[T.doux, { color: C.texte, flex: 1 }]}>{texte}</Text>
    </View>
  ) : null;

export const Titre = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={T.titre}>{children}</Text>;
export const Doux = ({ children }: { children: ReactNode }) => <Text style={T.doux}>{children}</Text>;
export const Carte = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <SurCarte.Provider value><View style={[s.carte, style]}>{children}</View></SurCarte.Provider>
);

export const virgule = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

const s = StyleSheet.create({
  colonne: { width: '100%', maxWidth: 600, gap: 16 },
  titreLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rangee: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bouton: { backgroundColor: C.ambre, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center', minHeight: 54 },
  boutonPetit: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12 },
  boutonSec: { backgroundColor: C.carte },
  boutonSurCarte: { backgroundColor: C.haute },
  boutonDiscret: { backgroundColor: 'transparent' },
  boutonTxt: { flexShrink: 1, textAlign: 'center', fontFamily: F.demi, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  boutonIcone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  champ: { flexDirection: 'row', alignItems: 'center', minHeight: 52, backgroundColor: C.carte, borderRadius: 14, borderWidth: 1 },
  champFocus: { backgroundColor: C.haute },
  champMulti: { alignItems: 'stretch' },
  icone: { paddingLeft: 16, paddingRight: 10 },
  saisie: {
    flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 16, fontSize: 16, color: C.texte, fontFamily: F.normal,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : null),
  },
  compteur: { position: 'absolute', right: 14, bottom: 10 },
  case: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', minHeight: 44, paddingVertical: 10 },
  boite: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: C.doux, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  boiteCochee: { backgroundColor: C.ambre, borderColor: C.etoileTrait },
  carte: { backgroundColor: C.carte, borderRadius: 18, padding: 16, gap: 10 },
  puce: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 999,
    backgroundColor: C.carte, borderWidth: 1, borderColor: C.bord,
  },
  puceAide: { flexDirection: 'column', alignItems: 'flex-start', gap: 4, borderRadius: 16, paddingVertical: 12, minHeight: 72 },
  puceChoisie: { backgroundColor: C.ambre, borderColor: C.ambre },
  etiquette: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: C.haute },
  groupe: { backgroundColor: C.carte, borderRadius: 18, overflow: 'hidden' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
  vide: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 8 },
  pointIcone: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.accentFond, alignItems: 'center', justifyContent: 'center' },
  videIcone: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.accentFond, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  feuilleFond: { flex: 1, backgroundColor: C.voile, justifyContent: 'flex-end' },
  feuille: { backgroundColor: C.barre, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  poignee: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.bord, marginBottom: 6 },
});
