import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

// Une adresse de l'appli : celle du site (EXPO_PUBLIC_SITE_URL) quand elle est connue.
function adresse(chemin: string) {
  const site = lienSite();
  return site ? `${site.replace(/\/$/, '')}${chemin}` : Linking.createURL(chemin);
}

// Lien « Note-moi » : ouvre Noter sur la bonne personne, directement à « À quel titre ? ». Sans compte, l'écran invite à en
// créer un, puis reprend au même endroit.
export const lienNoteMoi = (ficheId: string) => adresse(`/noter?fiche=${ficheId}`);
export const lienFiche = (ficheId: string) => adresse(`/fiche/${ficheId}`);
export const MESSAGE_NOTE_MOI = 'Coloc, vente, service : on a eu affaire ensemble ? Note-moi sur Avisé. Ça prend trente secondes.';

// L'adresse de l'accueil, pour inviter quelqu'un. null dans l'appli native tant que le site n'a pas d'adresse.
export const lienSite = () => process.env.EXPO_PUBLIC_SITE_URL // vide dans .env : comme absente
  || (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : null);

// Partage natif ; sur ordinateur, copie dans le presse-papiers. Renvoie ce qui s'est passé.
// 'echec' : rien n'a pu être copié (site ouvert sans https, permission refusée) : montrer le lien à l'écran.
export async function partager(message: string, url: string): Promise<'partage' | 'copie' | 'annule' | 'echec'> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) {
      try { await nav.share({ text: message, url }); return 'partage'; }
      catch (e) { if ((e as Error).name === 'AbortError') return 'annule'; } // sinon, on essaie de copier
    }
    try {
      if (!nav?.clipboard) return 'echec';
      await nav.clipboard.writeText(url);
      return 'copie';
    } catch { return 'echec'; }
  }
  try {
    const r = await Share.share(Platform.OS === 'ios' ? { message, url } : { message: `${message} ${url}` });
    return r.action === Share.sharedAction ? 'partage' : 'annule';
  } catch { return 'echec'; }
}

// La phrase à afficher après un partage ; null s'il n'y a rien à dire.
export const suitePartage = (r: Awaited<ReturnType<typeof partager>>, url: string, copie = 'Lien copié.') =>
  (r === 'copie' ? copie : r === 'echec' ? `Copie ce lien pour le partager : ${url}` : null);
