import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, type ScrollViewInstance, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ACCUEIL_ESSAI, consigneVue } from '@/components/Essai';
import { Etoiles } from '@/components/Etoiles';
import { Logo } from '@/components/Logo';
import { ASSIETTE } from '@/components/Objets';
import { Place } from '@/components/Podium';
import { BoutonIcone, F, MAX_TITRE, SurJaune, T, useMoinsDeMouvement, virgule } from '@/components/ui';
import { useEchap } from '@/components/useEchap';
import { Buste, Trombine, Vignette } from '@/components/Visage';
import { haptique } from '@/lib/haptique';
import { marquerPresentation } from '@/lib/presentation';
import { VERSION_ESSAI } from '@/lib/reglages';
import type { Humeur } from '@/lib/visage';
import { useSession } from '@/lib/useSession';

// La présentation : on comprend Avisé en s'en servant. En haut la scène, sur le jaune ; en bas le comptoir, noir.
// Tout est inventé et rien ne part dans la base : ni la note, ni le prénom.
const JAUNE = '#FFCF1A', NOIR = '#111111', BLANC = '#FFFFFF', GRIS = '#C6C6C6';
const natif = Platform.OS !== 'web';

const ASSIETTES = 9;
const REPLIQUES = [
  'La vaisselle date de septembre.', 'Elle trempe. Depuis mardi, elle trempe.', 'Ça va, si tu laves ta fourchette avant de manger.',
  'Une tasse qui traîne, rien de grave.', 'Fait sa vaisselle, et la mienne. Je ne déménage plus.',
];
const HUMEURS: Humeur[] = ['penaud', 'gene', 'neutre', 'content', 'fier'];
const palier = (note: number) => Math.max(0, Math.ceil(note) - 1);

export default function Bienvenue() {
  const { session } = useSession();
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [i, setI] = useState(0);
  const [note, setNote] = useState(2);
  // Vue dès l'ouverture : la flèche de retour du navigateur ne doit pas la rouvrir sans fin.
  useEffect(() => { marquerPresentation(); }, []);
  // Sur un petit téléphone, l'étape d'avant a pu être défilée : la suivante commence en haut.
  const page = useRef<ScrollViewInstance>(null);
  useEffect(() => { page.current?.scrollTo({ y: 0, animated: false }); }, [i]);
  const fermer = () => { if (i === 3) consigneVue(); return router.canGoBack() ? router.back() : router.replace('/'); };
  useEchap(fermer);

  const largeur = Math.min(width, 480), petit = height < 700;
  // Ce qui reste au-dessus du comptoir, une fois le titre posé.
  const place = Math.max(130, Math.min(340, height - top - bottom - 455));
  const moyenne = (4 + 4.5 + note) / 3;
  const scenes = [
    { titre: 'Ton coloc, tu lui mets combien\u00a0?', haut: <Cuisine note={note} largeur={largeur} hauteur={place} />, bas: <DonneTaNote note={note} onChange={setNote} largeur={largeur} />, bouton: 'Valider ma note' },
    { titre: 'Les autres aussi ont noté Sacha.', haut: <Carte note={note} hauteur={place} />, bas: <LesAutres note={note} />, bouton: 'Suite' },
    { titre: 'Et chaque mois, il y a un podium.', haut: <LePodium moyenne={moyenne} largeur={largeur} />, bas: <Texte>Les mieux notés de ta ville, en coloc, en vente ou comme proprio. Le 1er du mois, tout le monde repart à zéro. Et il n&apos;y a pas de classement des pires.</Texte>, bouton: 'Suite' },
  ] as const;
  const suite = () => { haptique.leger(); setI((n) => n + 1); };

  return (
    <ScrollView ref={page} style={{ flex: 1, backgroundColor: JAUNE }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ paddingTop: top + 8, paddingHorizontal: 12, width: '100%', maxWidth: 600, alignSelf: 'center', minHeight: top + 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <SurJaune.Provider value>
          <View style={{ minWidth: 88, alignItems: 'flex-start' }}>
            {i > 0 ? <BoutonIcone nom="retour" label="Revenir en arrière" couleur={NOIR} onPress={() => setI(i - 1)} /> : <View style={{ paddingLeft: 12 }}><Logo taille={24} /></View>}
          </View>
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Étape ${i + 1} sur 4`} style={{ flexDirection: 'row', gap: 6 }}>
            {[0, 1, 2, 3].map((n) => <View key={n} style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: NOIR, backgroundColor: n <= i ? NOIR : 'transparent' }} />)}
          </View>
          <View style={{ minWidth: 88, alignItems: 'flex-end' }}>
            {i < 3 ? <Lien titre="Passer" onPress={() => setI(3)} couleur={NOIR} /> : <BoutonIcone nom="fermer" label="Fermer" couleur={NOIR} onPress={fermer} />}
          </View>
        </SurJaune.Provider>
      </View>

      {i < 3 ? (
        <>
          <Entree key={`h${i}`} style={{ zIndex: 1, flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', justifyContent: 'space-between', gap: 16 }}>
            <Titre petit={petit}>{scenes[i].titre}</Titre>
            {scenes[i].haut}
          </Entree>
          <Comptoir bottom={bottom} haut={petit ? 220 : 268}>
            <Entree key={`b${i}`} style={{ gap: 14, flexGrow: 1, justifyContent: 'center' }}>{scenes[i].bas}</Entree>
            <Gros titre={scenes[i].bouton} onPress={suite} />
          </Comptoir>
        </>
      ) : <Toi connecte={!!session} fermer={fermer} bottom={bottom} petit={petit} />}
    </ScrollView>
  );
}

// ——— 1. La vaisselle ———
function Cuisine({ note, largeur, hauteur: h }: { note: number; largeur: number; hauteur: number }) {
  const buste = Math.min(h, largeur * 0.72);
  const nb = Math.round((5 - note) * 2);
  const p = palier(note);
  const pousse = useRebond(p);
  return (
    <View style={{ height: h, width: largeur, alignSelf: 'center' }}>
      <Animated.View style={{ position: 'absolute', left: -largeur * 0.03, bottom: -2, transformOrigin: 'bottom', transform: [{ scaleY: pousse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
        <Buste nom="Sacha" taille={buste} humeur={HUMEURS[p]} />
      </Animated.View>
      <View style={{ position: 'absolute', right: largeur * 0.06, bottom: 0, width: 112, height: h }}>
        {Array.from({ length: ASSIETTES }, (_, k) => <Assiette key={k} k={k} la={k < nb} hauteur={h} />)}
      </View>
    </View>
  );
}

function Assiette({ k, la, hauteur }: { k: number; la: boolean; hauteur: number }) {
  const moins = useMoinsDeMouvement();
  const [y] = useState(() => new Animated.Value(la ? 1 : 0));
  useEffect(() => {
    if (moins) return y.setValue(la ? 1 : 0);
    const a = la ? Animated.spring(y, { toValue: 1, delay: k * 18, speed: 20, bounciness: 6, useNativeDriver: natif })
      : Animated.timing(y, { toValue: 0, duration: 200, useNativeDriver: natif });
    a.start();
    return () => a.stop();
  }, [la, moins, y, k]);
  // Plus la pile monte, plus elle penche.
  const x = Math.sin(k * 1.9) * (2 + k * 0.7), pas = Math.min(20, (hauteur - 24) / ASSIETTES);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x, bottom: k * pas, opacity: y.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-90, 0] }) }, { rotate: `${Math.sin(k * 2.3) * (1 + k * 0.4)}deg` }] }}>
      <Svg width={112} height={22} viewBox="-2 -2 52 12.5">
        <Path d={ASSIETTE} fill={k % 3 === 1 ? '#93D3F3' : k % 3 === 2 ? '#FF9AC1' : BLANC} stroke={NOIR} strokeWidth={1.4} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

function DonneTaNote({ note, onChange, largeur }: { note: number; onChange: (n: number) => void; largeur: number }) {
  return (
    <>
      <View style={{ alignItems: 'center' }}><Etoiles valeur={note} onChange={(n) => { haptique.choix(); onChange(n); }} taille={Math.min(54, (largeur - 88) / 5)} demi noir={false} contour={JAUNE} /></View>
      <Text accessibilityLiveRegion="polite" style={[T.corps, { fontSize: 18, lineHeight: 25, minHeight: 50, color: BLANC, textAlign: 'center' }]}>«&nbsp;{REPLIQUES[palier(note)]}&nbsp;»</Text>
      <Text style={[T.doux, { color: GRIS, textAlign: 'center' }]}>Fais glisser les étoiles, Sacha n&apos;existe pas.</Text>
    </>
  );
}

// ——— 2. La carte ———
const AUTRES = [{ nom: 'Inès', note: 4, texte: 'Loyer payé le 1er, à chaque fois.' }, { nom: 'Karim', note: 4.5, texte: 'Trompette le dimanche. Mais juste.' }];
const PAS_CARTE = 650;

// Les notes arrivent une par une ; la tienne en dernier. Avec « réduire les animations », tout est là d'emblée.
function useArrivees(nb: number) {
  const moins = useMoinsDeMouvement();
  const [arrivees, setArrivees] = useState(1);
  useEffect(() => {
    if (arrivees >= nb) return;
    const t = setTimeout(() => setArrivees((n) => n + 1), moins ? 0 : PAS_CARTE);
    return () => clearTimeout(t);
  }, [arrivees, nb, moins]);
  return arrivees;
}

function Carte({ note, hauteur }: { note: number; hauteur: number }) {
  const n = useArrivees(3);
  const notes = [...AUTRES.map((a) => a.note), note].slice(0, n);
  const pousse = useRebond(n);
  return (
    <View style={{ alignItems: 'center', marginBottom: -26 }}>
      <Animated.View style={{ transform: [{ rotate: '-3deg' }, { scale: pousse.interpolate({ inputRange: [0, 1], outputRange: [0.93, 1] }) }] }}>
        <Vignette nom="Sacha" largeur={Math.min(230, hauteur * 0.72)} note={notes.reduce((a, b) => a + b, 0) / notes.length} sous={`Coloc, ${n} avis`} humeur="content" />
      </Animated.View>
    </View>
  );
}

function LesAutres({ note }: { note: number }) {
  const n = useArrivees(3);
  const lignes = [...AUTRES, { nom: 'Toi', note, texte: REPLIQUES[palier(note)] }];
  return (
    <View style={{ gap: 10, paddingTop: 28 }}>
      {lignes.map((l, k) => (
        <Arrive key={l.nom} la={k < n}>
          <Trombine nom={l.nom} taille={38} />
          <Text style={[T.doux, { flex: 1, color: BLANC, fontSize: 15 }]}><Text style={{ fontFamily: F.demi }}>{l.nom}</Text>{`  ${l.texte}`}</Text>
          <Text style={{ fontFamily: F.gros, fontSize: 24, lineHeight: 26, color: JAUNE }}>{virgule(l.note)}</Text>
        </Arrive>
      ))}
      <Texte>Avant d&apos;emménager, tu regardes. Pareil pour un proprio, un vendeur ou un déménageur.</Texte>
    </View>
  );
}

function Arrive({ la, children }: { la: boolean; children: ReactNode }) {
  const moins = useMoinsDeMouvement();
  const [x] = useState(() => new Animated.Value(la ? 1 : 0));
  useEffect(() => {
    if (!la) return;
    if (moins) return x.setValue(1);
    const a = Animated.spring(x, { toValue: 1, speed: 16, bounciness: 8, useNativeDriver: natif });
    a.start();
    return () => a.stop();
  }, [la, moins, x]);
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40, opacity: x.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

// ——— 3. Le podium ———
function LePodium({ moyenne, largeur }: { moyenne: number; largeur: number }) {
  // La place de Sacha dépend de la note qu'on vient de donner.
  const ordre = [{ nom: 'Aïcha', note: 4.7 }, { nom: 'Lina', note: 4.1 }, { nom: 'Sacha', note: moyenne }].sort((a, b) => b.note - a.note);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Podium d'exemple : ${ordre.map((o, k) => `${k + 1}, ${o.nom}`).join(' ; ')}`} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
      {[2, 1, 3].map((rang) => <Place key={rang} rang={rang} largeur={largeur - 24} p={{ ...ordre[rang - 1], sous: 'Coloc' }} />)}
    </View>
  );
}

// ——— 4. Toi ———
function Toi({ connecte, fermer, bottom, petit }: { connecte: boolean; fermer: () => void; bottom: number; petit: boolean }) {
  const [prenom, setPrenom] = useState('');
  const nom = prenom.trim();
  const pousse = useRebond(nom);
  return (
    <>
      <Entree style={{ zIndex: 1, flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Titre petit={petit}>Et toi, tu as quelle tête&nbsp;?</Titre>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 18, paddingHorizontal: 24 }}>
          <Animated.View style={{ marginBottom: -28, transform: [{ rotate: '-4deg' }, { scale: pousse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>
            <Vignette nom={nom || '?'} largeur={petit ? 112 : 142} sous="Ta carte" />
          </Animated.View>
          <View style={{ flex: 1, gap: 6, paddingBottom: 20 }}>
            <Text style={[T.label, { color: NOIR }]}>Ton prénom</Text>
            <TextInput value={prenom} onChangeText={setPrenom} maxLength={24} accessibilityLabel="Ton prénom" autoCorrect={false} autoComplete="off" autoCapitalize="words" selectionColor={NOIR}
              style={[{ height: 54, borderWidth: 2, borderColor: NOIR, borderRadius: 10, backgroundColor: BLANC, paddingHorizontal: 14, fontFamily: F.normal, fontSize: 20, color: NOIR, minWidth: 0 }, !natif && ({ outlineStyle: 'none' } as object)]} />
            <Text style={[T.mention, { color: NOIR }]}>C&apos;est juste pour voir, rien n&apos;est gardé.</Text>
          </View>
        </View>
      </Entree>
      <Comptoir bottom={bottom}>
        <View style={{ gap: 12, paddingTop: 28 }}>
          <Texte>Quelqu&apos;un te note&nbsp;? Tu peux répondre, contester l&apos;avis ou faire retirer ta fiche.</Texte>
          {VERSION_ESSAI && <Text style={[T.doux, { color: GRIS }]}>{ACCUEIL_ESSAI}</Text>}
        </View>
        <View style={{ gap: 4 }}>
          <Gros titre={connecte ? "C'est parti" : 'Créer mon compte'} onPress={() => { consigneVue(); if (connecte) fermer(); else router.replace('/connexion?mode=inscription' as Href); }} />
          {!connecte && <View style={{ alignItems: 'center' }}><Lien titre="Regarder d'abord" onPress={fermer} couleur={BLANC} /></View>}
        </View>
      </Comptoir>
    </>
  );
}

// ——— Le décor ———
const Comptoir = ({ children, bottom, haut }: { children: ReactNode; bottom: number; haut?: number }) => (
  <View style={{ backgroundColor: NOIR, minHeight: haut, paddingTop: 20, paddingBottom: Math.max(bottom, 20), paddingHorizontal: 24 }}>
    <View style={{ width: '100%', maxWidth: 432, alignSelf: 'center', flexGrow: 1, gap: 20, justifyContent: 'space-between' }}>{children}</View>
  </View>
);

const Titre = ({ children, petit }: { children: ReactNode; petit: boolean }) => (
  <Text accessibilityRole="header" accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX_TITRE}
    style={[T.grand, { color: NOIR, paddingHorizontal: 24, paddingTop: 12 }, petit && { fontSize: 38, lineHeight: 38 }]}>{children}</Text>
);

const Texte = ({ children }: { children: ReactNode }) => <Text style={[T.corps, { color: BLANC }]}>{children}</Text>;

const Gros = ({ titre, onPress }: { titre: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button"
    style={({ pressed }) => [{ minHeight: 56, borderRadius: 10, backgroundColor: JAUNE, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }, pressed && { transform: [{ scale: 0.97 }] }]}>
    <Text style={{ fontFamily: F.demi, fontSize: 18, lineHeight: 24, color: NOIR }}>{titre}</Text>
  </Pressable>
);

const Lien = ({ titre, onPress, couleur }: { titre: string; onPress: () => void; couleur: string }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }, pressed && { opacity: 0.6 }]}>
    <Text style={[T.label, { color: couleur, textDecorationLine: 'underline' }]}>{titre}</Text>
  </Pressable>
);

// La scène arrive de la droite, comme une page qu'on tourne.
function Entree({ children, style }: { children: ReactNode; style?: object }) {
  const moins = useMoinsDeMouvement();
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (moins) return x.setValue(1);
    const a = Animated.timing(x, { toValue: 1, duration: 260, useNativeDriver: natif });
    a.start();
    return () => a.stop();
  }, [moins, x]);
  return <Animated.View style={[style, { opacity: x, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }] }]}>{children}</Animated.View>;
}

// Un petit rebond quand la valeur change.
function useRebond(valeur: unknown) {
  const moins = useMoinsDeMouvement();
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (moins) return v.setValue(1);
    v.setValue(0);
    const a = Animated.spring(v, { toValue: 1, speed: 22, bounciness: 14, useNativeDriver: natif });
    a.start();
    return () => a.stop();
  }, [valeur, moins, v]);
  return v;
}
