import { Directory, File, Paths } from 'expo-file-system'; // livré avec le paquet expo : rien à installer
import { Platform, Share } from 'react-native';

export type Suite = 'telecharge' | 'annule';

// Enregistre un fichier texte là où la personne le choisit. Le web a sa version : fichier.web.ts.
export async function enregistrerFichier(nom: string, contenu: string): Promise<Suite> {
  if (Platform.OS === 'ios') {
    // La feuille de partage d'iOS propose « Enregistrer dans Fichiers ».
    const f = new File(Paths.cache, nom);
    try {
      await f.write(contenu);
      const r = await Share.share({ url: f.uri });
      return r.action === Share.sharedAction ? 'telecharge' : 'annule';
    } finally { if (f.exists) f.delete(); } // des données personnelles : pas de copie oubliée
  }
  // Android : Share n'envoie que du texte ; on demande un dossier.
  let dossier: Directory;
  try { dossier = await Directory.pickDirectoryAsync(); } catch { return 'annule'; }
  await dossier.createFile(nom, 'application/json').write(contenu);
  return 'telecharge';
}
