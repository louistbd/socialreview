import { useState, useSyncExternalStore } from 'react';
import { Platform, Text, View } from 'react-native';
import { Icone, type NomIcone } from './Icone';
import { C, F, Feuille, Groupe, Ligne, T } from './ui';

// Avisé sur l'écran d'accueil, depuis le site. Une ligne dans Moi, jamais une fenêtre qui s'ouvre toute seule.
type Invite = Event & { prompt: () => Promise<unknown> };
let invite: Invite | null = null;
let installee = false;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());
const surWeb = Platform.OS === 'web' && typeof window !== 'undefined';

// Le navigateur ne propose l'installation qu'une fois, au chargement : on la garde pour la ligne de Moi (importé par _layout.tsx).
if (surWeb) {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e as Invite; prevenir(); });
  window.addEventListener('appinstalled', () => { invite = null; installee = true; prevenir(); });
}

// Hors du composant : le compilateur de React relirait `invite` après l'avoir vidée.
async function proposer() {
  const i = invite;
  invite = null; // ne sert qu'une fois ; le navigateur en renvoie une si la personne refuse
  await i?.prompt().catch(() => {});
  prevenir();
}

type Etat = 'rien' | 'bouton' | 'iphone' | 'android' | 'ailleurs';
function lire(): Etat {
  if (!surWeb || installee) return 'rien';
  const nav = window.navigator;
  if (window.matchMedia('(display-mode: standalone)').matches || (nav as { standalone?: boolean }).standalone) return 'rien';
  if (invite) return 'bouton';
  const ua = nav.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1); // un iPad se présente comme un Mac
  // Le navigateur intégré d'Instagram ou de Messenger ne sait pas installer un site.
  if (/Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok/.test(ua)) return 'ailleurs';
  // Ordinateur sans proposition du navigateur : rien à dire de sûr, donc pas de ligne.
  return ios ? 'iphone' : /Android/.test(ua) ? 'android' : 'rien';
}

const ETAPES: Record<'iphone' | 'android' | 'ailleurs', [NomIcone, string][]> = {
  iphone: [
    ['partager', 'Touche Partager, dans la barre du navigateur. Tu ne le vois pas ? Touche d\'abord les trois points.'],
    ['plus', 'Choisis «\u00a0Sur l\'écran d\'accueil\u00a0». Il faut parfois descendre un peu.'],
    ['coche', 'Touche Ajouter. À la première ouverture, reconnecte-toi une fois.'],
  ],
  android: [
    ['plusOptions', 'Ouvre le menu du navigateur.'],
    ['plus', 'Choisis «\u00a0Installer\u00a0» ou «\u00a0Ajouter à l\'écran d\'accueil\u00a0».'],
    ['coche', 'Confirme.'],
  ],
  ailleurs: [
    ['plusOptions', 'Ouvre le menu de cette page.'],
    ['lien', 'Choisis «\u00a0Ouvrir dans le navigateur\u00a0».'],
    ['moi', 'Reviens ici, dans Moi : la suite sera indiquée.'],
  ],
};

export function Installer() {
  const etat = useSyncExternalStore((f) => { abonnes.add(f); return () => { abonnes.delete(f); }; }, lire, () => 'rien' as Etat);
  const [ouvert, setOuvert] = useState(false);
  if (etat === 'rien') return null;
  return (
    <>
      <Groupe>
        <Ligne titre="Avisé sur ton écran d'accueil" detail="Il s'ouvre comme une appli, sans rien télécharger."
          gauche={<Icone nom="plus" couleur={C.accent} />} onPress={() => (etat === 'bouton' ? proposer() : setOuvert(true))} />
      </Groupe>
      {etat !== 'bouton' && (
        <Feuille visible={ouvert} onClose={() => setOuvert(false)} titre="Sur ton écran d'accueil">
          {ETAPES[etat].map(([icone, texte], i) => (
            <View key={texte} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.accentFond, alignItems: 'center', justifyContent: 'center' }}>
                <Icone nom={icone} taille={20} couleur={C.accent} />
              </View>
              <Text style={[T.corps, { flex: 1 }]}><Text style={{ fontFamily: F.demi }}>{i + 1}.</Text> {texte}</Text>
            </View>
          ))}
        </Feuille>
      )}
    </>
  );
}
