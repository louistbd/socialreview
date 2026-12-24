import React, { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Animated, Appearance, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, useWindowDimensions, View, type ScrollViewInstance, type StyleProp, type ViewStyle,
} from 'react-native';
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
};

// Échelle typographique (DESIGN.md). Une seule famille : la graisse fait la différence, pas la taille.
export const T = StyleSheet.create({
  grand: { fontFamily: F.demi, fontSize: 28, lineHeight: 34, letterSpacing: -0.4, color: C.texte },
  titre: { fontFamily: F.demi, fontSize: 22, lineHeight: 28, letterSpacing: -0.2, color: C.texte },
  section: { fontFamily: F.demi, fontSize: 17, lineHeight: 23, color: C.texte },
  corps: { fontFamily: F.normal, fontSize: 16, lineHeight: 23, color: C.texte },
  nom: { fontFamily: F.demi, fontSize: 15, lineHeight: 20, color: C.texte },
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

// Marge d'écran : 16 px sur téléphone, 24 px au-delà.
export const useMarge = () => (useWindowDimensions().width < 600 ? 16 : 24);
// Une seule colonne, partout : la largeur d'un téléphone large, centrée sur les grands écrans.
export const COLONNE = 600;

// La barre de navigation : en bas sur un téléphone, des icônes à gauche sur une tablette, des icônes et des mots sur un ordinateur.
export function useLargeurBarre(): 0 | 76 | 244 {
  const { width } = useWindowDimensions();
  return !web || width < 768 ? 0 : width < 1160 ? 76 : 244;
}
// Vrai quand la barre est à gauche : tablette et ordinateur, sur le web.
export const useOrdi = () => useLargeurBarre() > 0;

// Grand écran : la flèche de retour et « ··· » restent près du contenu, au lieu de partir au bord de la fenêtre.
export function AuBordDeLaColonne({ cote, children }: { cote: 'gauche' | 'droite'; children: ReactNode }) {
  const barre = useLargeurBarre();
  const { width } = useWindowDimensions();
  const bord = barre ? Math.max(0, (width - barre - COLONNE) / 2 - 24) : 0;
  return <View style={cote === 'gauche' ? { marginLeft: bord } : { marginRight: bord }}>{children}</View>;
}

// Le haut d'un onglet : une ligne fine qui reste en place quand on défile.
function EnTete({ children }: { children: ReactNode }) {
  const marge = useMarge();
  const { top } = useSafeAreaInsets();
  const ordi = useOrdi();
  return (
    <View style={[s.tete, { paddingTop: top + (ordi ? 16 : 0), paddingHorizontal: marge }]}>
      <View style={[s.teteLigne, { minHeight: ordi ? 60 : 52 }]}>{children}</View>
    </View>
  );
}

// Un écran qui défile. `tete` : le haut d'un onglet, à la place de l'en-tête de navigation (un texte devient le titre).
// `titre` : le titre d'une page, dans la page. `droite` : à côté du titre.
export function Ecran({ children, titre, droite, tete, onRefresh, large }: {
  children?: ReactNode; titre?: string; droite?: ReactNode; tete?: ReactNode; onRefresh?: () => Promise<unknown>; large?: boolean;
}) {
  const marge = useMarge();
  const { bottom } = useSafeAreaInsets();
  const [rafraichit, setRafraichit] = useState(false);
  const tirer = onRefresh && (async () => { setRafraichit(true); await onRefresh(); setRafraichit(false); });
  return (
    <View style={{ flex: 1, backgroundColor: C.fond }}>
      {tete !== undefined && (
        <EnTete>
          {typeof tete === 'string'
            ? <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} numberOfLines={1} style={[T.titre, { flex: 1, minWidth: 0 }]}>{tete}</Text> : tete}
          {droite}
        </EnTete>
      )}
      <ScrollView
        style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        // Sur le web, « on-drag » enlève le champ des mains à tout défilement, même quand le navigateur défile pour le montrer.
        keyboardDismissMode={web ? 'none' : 'on-drag'}
        automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="automatic"
        refreshControl={tirer && natif ? <RefreshControl refreshing={rafraichit} onRefresh={tirer} tintColor={C.texte} colors={['#000000']} progressBackgroundColor="#FFFFFF" /> : undefined}
        contentContainerStyle={{ paddingHorizontal: marge, paddingTop: 16, paddingBottom: 40 + (tete === undefined ? bottom : 0), alignItems: 'center' }}>
        <View style={[s.colonne, large && { maxWidth: 1040 }]}>
          {titre && (
            <View style={[s.titreLigne, { marginBottom: 4 }]}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_TITRE} style={[T.grand, { flex: 1, minWidth: 0 }]}>{titre}</Text>
              {droite}
            </View>
          )}
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

type Variante = 'plein' | 'secondaire' | 'discret' | 'danger';
export function Bouton({ titre, onPress, variante: v = 'plein', desactive, chargement, titreChargement, fait, icone, petit, label }: {
  titre: string; onPress: () => void; variante?: Variante; desactive?: boolean; chargement?: boolean;
  titreChargement?: string; fait?: string; icone?: NomIcone; petit?: boolean; label?: string;
}) {
  const off = desactive || chargement || !!fait;
  const plein = v === 'plein' && !desactive;
  const couleur = plein ? C.surBouton : desactive ? C.faible : v === 'danger' ? C.erreur : C.texte;
  const survol = plein ? C.boutonSurvol : v === 'secondaire' ? C.bord : C.haute;
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={off} accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: chargement }} aria-busy={chargement}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.bouton, petit && s.boutonPetit, !plein && (v === 'discret' ? s.boutonDiscret : s.boutonSec),
        v === 'danger' && !desactive && { backgroundColor: C.erreurFond },
        hovered && !off && v !== 'danger' && { backgroundColor: survol }, pressed && { opacity: 0.7 },
      ]}>
      <View style={s.rangee}>
        {fait ? <Icone nom="coche" couleur={couleur} /> : chargement ? <ActivityIndicator color={couleur} /> : icone ? <Icone nom={icone} couleur={couleur} /> : null}
        {(!chargement || titreChargement) && (
          <Text style={[s.boutonTxt, petit && { fontSize: 15, lineHeight: 19 }, { color: couleur }]}>{fait ?? (chargement ? titreChargement : titre)}</Text>
        )}
      </View>
    </Pressable>
  );
}

// Deux boutons courts côte à côte, comme sous un profil, chacun à la largeur de son texte au moins. L'un sous l'autre s'il
// n'y a pas la place (texte très gros).
export function DeuxBoutons({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{React.Children.toArray(children).filter(Boolean).map((e, i) => <View key={i} style={[{ flexGrow: 1, flexBasis: 120 }, web && ({ minWidth: 'fit-content' } as object)]}>{e}</View>)}</View>;
}

// Lien d'action en texte : zone tactile de 44 px même si le texte est petit.
export function Action({ titre, onPress, icone, couleur = C.texte, label }: { titre: string; onPress: () => void; icone?: NomIcone; couleur?: string; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}>
      {icone && <Icone nom={icone} taille={18} couleur={couleur} />}
      <Text style={[T.label, { color: couleur, flexShrink: 1, textDecorationLine: 'underline' }]}>{titre}</Text>
    </Pressable>
  );
}

// Bouton rond d'icône (fermer, options) : 44 × 44.
export function BoutonIcone({ nom, onPress, label, couleur = C.texte, taille = 24 }: { nom: NomIcone; onPress: () => void; label: string; couleur?: string; taille?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.boutonIcone, hovered && { backgroundColor: C.haute }, pressed && { opacity: 0.6 }]}>
      <Icone nom={nom} taille={taille} couleur={couleur} />
    </Pressable>
  );
}

// Des onglets soulignés (les rôles d'une fiche, du top). Ils défilent de côté s'il y en a trop, et celui qui est choisi reste visible.
export function Onglets<K extends string>({ choix, choisi, onChoix, label }: {
  choix: { cle: K; titre: string; detail?: string; point?: boolean }[]; choisi: K; onChoix: (k: K) => void; label: string;
}) {
  const marge = useMarge();
  const ref = useRef<ScrollViewInstance>(null);
  return (
    <View style={{ marginHorizontal: -marge, borderBottomWidth: 1, borderBottomColor: C.bord }}>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label}
        contentContainerStyle={{ paddingHorizontal: marge - 12, flexGrow: 1 }}>
        {choix.map((o) => {
          const on = o.cle === choisi;
          return (
            <Pressable key={o.cle} onPress={() => { if (!on) onChoix(o.cle); }} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
              accessibilityLabel={[o.titre, o.detail, o.point && 'nouveau'].filter(Boolean).join(', ')}
              onLayout={(e) => { if (on) ref.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 60), animated: false }); }}
              style={({ pressed }) => [s.onglet, choix.length < 4 && { flexGrow: 1 }, pressed && { opacity: 0.6 }]}>
              <Text style={[T.nom, !on && { fontFamily: F.moyen, color: C.faible }]}>{o.titre}</Text>
              {o.detail && <Text style={[T.doux, !on && { color: C.faible }]}>{o.detail}</Text>}
              {o.point && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.jaune }} />}
              {on && <View style={s.ongletTrait} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// Champ de saisie : label toujours visible, et les états focus, valide, invalide, désactivé et chargement.
export function Champ({
  label, optionnel, icone, prefixe, aide, erreur, valide, chargement, max, style, multiline, editable = true, onFocus, onBlur, recherche, onEffacer, viser, ...props
}: TextInputProps & {
  label: string; optionnel?: boolean; icone?: NomIcone; prefixe?: string; aide?: ReactNode; erreur?: string | null;
  valide?: boolean; chargement?: boolean; max?: number;
  // Un champ de recherche : gris, sans titre au-dessus (son nom est écrit dedans), avec une croix pour effacer.
  recherche?: boolean; onEffacer?: () => void;
  // Passe à vrai, ou change de nombre : le curseur va dans le champ.
  viser?: boolean | number;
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
  const bordure = erreur ? C.erreur : focus ? C.texte : recherche ? 'transparent' : C.bordChamp;
  return (
    <View style={{ gap: 6, opacity: editable ? 1 : 0.5 }}>
      {!recherche && <Text style={T.label}>{label}{optionnel && <Text style={{ color: C.faible, fontFamily: F.normal }}>  facultatif</Text>}</Text>}
      <View style={[s.champ, { borderColor: bordure }, multiline && s.champMulti, recherche && s.champRecherche]}>
        {(icone || recherche) && <View style={s.icone}><Icone nom={icone ?? 'chercher'} couleur={C.faible} /></View>}
        {prefixe && <Text style={[T.corps, { color: C.faible, marginLeft: icone ? -4 : 14 }]}>{prefixe}</Text>}
        <TextInput
          ref={ref} placeholder={recherche ? label : undefined} placeholderTextColor={C.faible} selectionColor={C.texte} cursorColor={C.texte}
          accessibilityLabel={label} editable={editable} multiline={multiline} maxLength={max ?? props.maxLength}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          onContentSizeChange={multiline ? (e) => setHauteur(e.nativeEvent.contentSize.height) : undefined}
          {...props}
          style={[
            s.saisie, recherche && { minHeight: 42 }, (icone || prefixe || recherche) && { paddingLeft: prefixe ? 1 : 0 },
            multiline && { minHeight: 112, height: Math.min(Math.max(112, hauteur), 320), textAlignVertical: 'top', paddingTop: 12, paddingBottom: max ? 32 : 12 },
            style,
          ]}
        />
        {chargement && <ActivityIndicator color={C.faible} style={{ marginRight: 14 }} />}
        {!chargement && valide && !erreur && <View style={{ marginRight: 14 }}><Icone nom="coche" couleur={C.ok} /></View>}
        {!chargement && onEffacer && longueur > 0 && <BoutonIcone nom="fermer" taille={18} label="Effacer" couleur={C.faible} onPress={() => { onEffacer(); ref.current?.focus(); }} />}
        {max !== undefined && (
          <Text style={[T.mention, s.compteur, longueur >= max ? { color: C.erreur } : longueur >= max * 0.9 && { color: C.texte }]}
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
        {coche && <Icone nom="coche" taille={16} couleur={C.surBouton} />}
      </Animated.View>
      <View style={{ flex: 1, gap: 4 }}>
        {children ?? <Text style={T.corps}>{label}</Text>}
        {aide && <Text style={T.mention}>{aide}</Text>}
      </View>
    </Pressable>
  );
}

// Puce à choisir (motif, qualités) : seule ou parmi plusieurs.
export function Puce({ titre, choisie, onPress, seule, style, desactive }: {
  titre: string; choisie: boolean; onPress: () => void; seule?: boolean; style?: StyleProp<ViewStyle>; desactive?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={desactive} accessibilityRole={seule ? 'radio' : 'checkbox'}
      accessibilityState={seule ? { selected: choisie, disabled: desactive } : { checked: choisie, disabled: desactive }} aria-checked={choisie} accessibilityLabel={titre}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.puce, hovered && { backgroundColor: C.bord }, choisie && s.puceChoisie, pressed && { opacity: 0.7 }, desactive && { opacity: 0.4 }, style,
      ]}>
      <Text style={[T.label, { color: choisie ? C.surBouton : C.texte, flexShrink: 1 }]}>{titre}</Text>
    </Pressable>
  );
}

// Groupe de lignes (réglages, options) : à même la page, sans cadre ni filet.
export const Groupe = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={style}>{children}</View>;

// `gros` : une personne, son nom en demi-gras.
export function Ligne({ titre, detail, gauche, droite, onPress, label, danger, gros, chevron = !!onPress }: {
  gros?: boolean; titre: string; detail?: ReactNode; gauche?: ReactNode; droite?: ReactNode; onPress?: () => void; label?: string; danger?: boolean; chevron?: boolean;
}) {
  const { fontScale, width } = useWindowDimensions();
  const grosTexte = fontScale > 1.3 || width < 300; // Web : le zoom à 200 % rétrécit la fenêtre.
  const contenu = (
    <>
      {gauche}
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={[T.corps, gros && T.nom, danger && { color: C.erreur }]} numberOfLines={grosTexte ? undefined : 2}>{titre}</Text>
        {typeof detail === 'string' ? <Text style={T.mention} numberOfLines={grosTexte ? undefined : 2}>{detail}</Text> : detail}
      </View>
      {droite}
      {chevron && <Icone nom="chevron" taille={18} couleur={C.faible} />}
    </>
  );
  if (!onPress) return <View style={s.ligne}>{contenu}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.ligne, hovered && { backgroundColor: C.haute }, pressed && { opacity: 0.6 }]}>
      {contenu}
    </Pressable>
  );
}

// Titre de section, avec une action à droite si besoin. `premiere` : juste sous le haut de l'écran, sans marge.
export const Section = ({ titre, action, premiere }: { titre: string; action?: ReactNode; premiere?: boolean }) => (
  <View style={[s.titreLigne, { minHeight: 32 }, !premiere && { marginTop: 16 }]}>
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
      <Text accessibilityRole="header" {...NIVEAU_2} style={[T.titre, { textAlign: 'center' }]}>{titre}</Text>
      {texte && <Text style={[T.corps, { color: C.doux, textAlign: 'center' }]}>{texte}</Text>}
      {action && onAction && <View style={{ marginTop: 12, alignSelf: 'stretch', maxWidth: 360, width: '100%', marginHorizontal: 'auto' }}><Bouton titre={action} onPress={onAction} /></View>}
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
        <View accessibilityViewIsModal style={[s.feuille, { paddingBottom: 20 + bottom }, ordi && { borderRadius: 16, paddingTop: 14, width: 460, maxWidth: '92%' }]}>
          {!ordi && <View style={s.poignee} />}
          <View style={[s.titreLigne, { marginBottom: 4 }]}>
            <Text accessibilityRole="header" {...NIVEAU_2} style={[T.section, { flex: 1 }]}>{titre}</Text>
            <BoutonIcone nom="fermer" label="Fermer" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 560 }} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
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
  return texte ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.rangee, { alignItems: 'flex-start', gap: 8 }]}>
      <View style={{ marginTop: 1 }}><Icone nom="coche" taille={18} couleur={C.ok} /></View>
      <Text style={[T.doux, { color: C.texte, flex: 1 }]}>{texte}</Text>
    </View>
  ) : null;
}

export const Carte = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.carte, style]}>{children}</View>
);

export const virgule = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

const s = StyleSheet.create({
  colonne: { width: '100%', maxWidth: COLONNE, gap: 16 },
  tete: { alignItems: 'center', backgroundColor: C.fond, borderBottomWidth: 1, borderBottomColor: C.bord },
  teteLigne: { width: '100%', maxWidth: COLONNE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  titreLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rangee: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bouton: { backgroundColor: C.bouton, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  boutonPetit: { minHeight: 40, paddingHorizontal: 12, borderRadius: 8 },
  boutonSec: { backgroundColor: C.haute },
  boutonDiscret: { backgroundColor: 'transparent' },
  boutonTxt: { flexShrink: 1, textAlign: 'center', fontFamily: F.demi, fontSize: 16, lineHeight: 21 },
  boutonIcone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  onglet: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
  ongletTrait: { position: 'absolute', left: 12, right: 12, bottom: 0, height: 2, backgroundColor: C.texte },
  champ: { flexDirection: 'row', alignItems: 'center', minHeight: 48, backgroundColor: C.fond, borderRadius: 10, borderWidth: 1 },
  champMulti: { alignItems: 'stretch' },
  champRecherche: { minHeight: 44, backgroundColor: C.haute },
  icone: { paddingLeft: 12, paddingRight: 8 },
  saisie: {
    flex: 1, minWidth: 0, minHeight: 46, paddingHorizontal: 14, fontSize: 16, color: C.texte, fontFamily: F.normal,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : null),
  },
  compteur: { position: 'absolute', right: 12, bottom: 8 },
  case: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44, paddingVertical: 10 },
  boite: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: C.bordChamp, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  boiteCochee: { backgroundColor: C.bouton, borderColor: C.bouton },
  carte: { borderRadius: 12, borderWidth: 1, borderColor: C.bord, padding: 16, gap: 10 },
  puce: { flexDirection: 'row', alignItems: 'center', minHeight: 40, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: C.haute },
  puceChoisie: { backgroundColor: C.bouton },
  note: { padding: 14, borderRadius: 10, backgroundColor: C.haute, gap: 8 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 8, marginHorizontal: -8, paddingVertical: 10, borderRadius: 8 },
  vide: { gap: 8, paddingVertical: 32, alignItems: 'center' },
  feuilleFond: { flex: 1, backgroundColor: C.voile, justifyContent: 'flex-end' },
  feuille: { backgroundColor: C.feuille, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  poignee: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: C.bordChamp, marginBottom: 2 },
});
