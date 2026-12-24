// Recopie les textes juridiques de ce dossier dans src/lib/textes.ts (seul changement : des espaces insécables).
//   node docs/juridique/generer-textes.mjs            écrit le fichier
//   node docs/juridique/generer-textes.mjs --verifier échoue si textes.ts n'est pas à jour
import { readFileSync, writeFileSync } from 'node:fs';

// Le dépôt est public : le nom et le courriel viennent des variables de l'hébergeur du site, jamais d'ici.
const CONTACT = '[À REMPLIR PAR LOUIS : courriel de contact]';
const RESPONSABLE = '[À REMPLIR PAR LOUIS : nom du responsable]';
const SOURCES = {
  CHARTE: 'charte-v3.md', MENTIONS: 'mentions-legales-v3.md', CONDITIONS: 'conditions-utilisation.md',
  SUPPRIMER_COMPTE: 'supprimer-compte.md',
};
const cible = new URL('../../src/lib/textes.ts', import.meta.url);

// Le titre (#) et les notes de travail (>) du haut ne s'affichent pas dans l'appli.
const corps = (fichier) => {
  const lignes = readFileSync(new URL(fichier, import.meta.url), 'utf8').split('\n');
  const debut = lignes.findIndex((l) => l.trim() && !l.startsWith('# ') && !l.startsWith('>'));
  return lignes.slice(debut).join('\n').trim();
};
// Espaces insécables avant : ; ? ! » et après «, pour qu'aucun signe ne se retrouve seul en début de ligne.
const insecables = (s) => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const litteral = (s) => `\`${s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\``
  .replace(/\[À REMPLIR PAR LOUIS\s:\s+courriel\s+de\s+contact\]/g, '${CONTACT}')
  .replace(/\[À REMPLIR PAR LOUIS\s:\s+nom\s+du\s+responsable\]/g, '${RESPONSABLE}');

const sortie = [
  `// Fichier généré par docs/juridique/generer-textes.mjs : modifie les sources dans docs/juridique, pas ce fichier.
import { VERSION_ESSAI } from './reglages';

// Pendant l'essai entre amis, chacun a reçu le lien de quelqu'un qu'il connaît : c'est à cette personne qu'on écrit. À l'ouverture
// au public (VERSION_ESSAI à false), les [À REMPLIR PAR LOUIS] reviennent tant que les deux variables ne sont pas remplies.
const INVITE = "la personne qui t'a envoyé le lien";
export const COURRIEL: string | null = process.env.EXPO_PUBLIC_CONTACT || null;
export const CONTACT: string = COURRIEL ?? (VERSION_ESSAI ? INVITE : '${CONTACT}');
export const RESPONSABLE: string = process.env.EXPO_PUBLIC_RESPONSABLE || (VERSION_ESSAI ? INVITE : '${RESPONSABLE}');`,
  ...Object.entries(SOURCES).map(([nom, f]) => `export const ${nom} = ${litteral(insecables(corps(f)))};`),
].join('\n\n') + '\n';

if (process.argv.includes('--verifier')) {
  if (readFileSync(cible, 'utf8') !== sortie) {
    console.error('src/lib/textes.ts n’est pas à jour : lance node docs/juridique/generer-textes.mjs');
    process.exit(1);
  }
  console.log('src/lib/textes.ts est à jour.');
} else {
  writeFileSync(cible, sortie);
  console.log('src/lib/textes.ts écrit.');
}
