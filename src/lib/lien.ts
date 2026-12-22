import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

// Lien « Note-moi » : l'adresse publique du site (EXPO_PUBLIC_SITE_URL) quand elle est connue.
export function lienNoteMoi(ficheId: string) {
  const site = process.env.EXPO_PUBLIC_SITE_URL
    ?? (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : null);
  return site ? `${site.replace(/\/$/, '')}/fiche/${ficheId}` : Linking.createURL(`/fiche/${ficheId}`);
}

// L'adresse de l'accueil, pour inviter quelqu'un. null dans l'appli native tant que le site n'a pas d'adresse.
export const lienSite = () => process.env.EXPO_PUBLIC_SITE_URL
  ?? (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : null);

// Partage natif ; sur ordinateur, copie dans le presse-papiers. Renvoie ce qui s'est passé.
export async function partager(message: string, url: string): Promise<'partage' | 'copie' | 'annule'> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) {
      try { await nav.share({ text: message, url }); return 'partage'; } catch { return 'annule'; }
    }
    await nav?.clipboard?.writeText(url);
    return 'copie';
  }
  const r = await Share.share(Platform.OS === 'ios' ? { message, url } : { message: `${message} ${url}` });
  return r.action === Share.sharedAction ? 'partage' : 'annule';
}
