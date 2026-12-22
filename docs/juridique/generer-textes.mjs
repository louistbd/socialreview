// Recopie les textes juridiques de ce dossier dans src/lib/textes.ts (seul changement : des espaces insécables).
//   node docs/juridique/generer-textes.mjs            écrit le fichier
//   node docs/juridique/generer-textes.mjs --verifier échoue si textes.ts n'est pas à jour
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const CONTACT = '[À REMPLIR PAR LOUIS : courriel de contact]';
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
const litteral = (s) => `\`${s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\``;

// Gardée avec l'accord donné à l'inscription : elle change dès qu'un des deux textes acceptés change.
const version = createHash('sha256').update(corps(SOURCES.CHARTE) + corps(SOURCES.CONDITIONS)).digest('hex').slice(0, 12);

const sortie = [
  `// Fichier généré par docs/juridique/generer-textes.mjs : modifie les sources dans docs/juridique, pas ce fichier.
// Les [À REMPLIR PAR LOUIS] restent visibles tant qu'ils ne sont pas remplis.
export const CONTACT = '${CONTACT}';
// Version de la charte et des conditions, à envoyer à l'inscription (version_textes).
export const VERSION_TEXTES = '${version}';`,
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
