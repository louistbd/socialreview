// Une seule commande pour savoir si Avisé marche : npm run verifier
// En même temps : types, lint, tests, textes juridiques à jour, règles de la base (toutes les migrations sur un PostgreSQL
// jetable, s'il y en a un sur l'ordinateur), fausse base fidèle à la vraie. Puis l'export web avec une fausse base, puis les parcours dans un navigateur.
// Aucune clé, aucune connexion à la vraie base. Codes de sortie : 0 tout va bien, 1 quelque chose casse,
// 2 rien n'est cassé mais les parcours n'ont pas pu tourner (Playwright absent).
/* eslint-env node */
const { spawn, spawnSync } = require('child_process');
const { createHash } = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const racine = path.join(__dirname, '..');
const env = {
  ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1',
  EXPO_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co', EXPO_PUBLIC_SUPABASE_KEY: 'sb_publishable_test', EXPO_PUBLIC_SITE_URL: '',
};
const outil = (paquet, commande) => path.join(path.dirname(require.resolve(`${paquet}/package.json`, { paths: [racine] })), commande);

// Lance une étape avec Node (pas de npx : la même chose marche sous Windows) et n'affiche sa sortie que si elle échoue.
const etape = (nom, args, programme = process.execPath, plus = {}) => new Promise((resolve) => {
  const debut = Date.now();
  const p = spawn(programme, args, { cwd: racine, env: { ...env, ...plus } });
  let sortie = '';
  p.stdout.on('data', (d) => { sortie += d; });
  p.stderr.on('data', (d) => { sortie += d; });
  p.on('close', (code) => {
    console.log(`${code ? 'ÉCHEC' : 'OK   '}  ${nom} (${Math.round((Date.now() - debut) / 1000)} s)`);
    if (code) console.log(`${sortie.trim()}\n`);
    resolve({ ok: !code, sortie });
  });
});

// Les règles de la base demandent bash et PostgreSQL. Sous Windows, GitHub les vérifie à chaque envoi.
const REGLES = 'tests/db/local/lancer.sh';
const postgres = process.platform !== 'win32' && fs.existsSync(path.join(racine, REGLES))
  && spawnSync('bash', ['-c', 'ls -d /usr/lib/postgresql/*/bin || command -v initdb'], { stdio: 'ignore' }).status === 0;

// Avec les fins de ligne de Windows, la comparaison des textes juridiques échouerait à tort.
const finsWindows = fs.readFileSync(path.join(racine, 'src/lib/textes.ts'), 'utf8').includes('\r\n');

async function principal() {
  const expo = outil('expo', 'bin/cli');
  const bases = await Promise.all([
    etape('Types', [outil('typescript', 'bin/tsc'), '--noEmit']),
    etape('Lint', [expo, 'lint']),
    etape('Tests', [outil('jest', 'bin/jest.js'), '--selectProjects', 'app']),
    ...(finsWindows ? [] : [etape('Textes juridiques', ['docs/juridique/generer-textes.mjs', '--verifier'])]),
    ...(postgres ? [etape('Règles de la base', [REGLES], 'bash'),
      etape('Fausse base fidèle à la vraie', [REGLES], 'bash', { COMMANDE: 'node scripts/comparer-bases.js' }),
      etape('Dix personnes en même temps', [REGLES], 'bash', { COMMANDE: 'node tests/db/local/dix-amis.js' })] : []),
  ]);
  if (finsWindows) console.log('--     Textes juridiques : pas comparés ici (fins de ligne de Windows), GitHub les vérifie à chaque envoi');
  if (!postgres) console.log('--     Règles de la base : pas essayées ici (il faut PostgreSQL), GitHub les vérifie à chaque envoi');
  // Expo ne vide pas son cache quand app.json change (le plan du site, retiré, y revenait) : un cache par configuration.
  const config = createHash('md5');
  for (const f of ['app.json', 'package-lock.json']) config.update(fs.readFileSync(path.join(racine, f)));
  const cache = path.join(os.tmpdir(), `avise-${config.digest('hex').slice(0, 12)}`);
  fs.mkdirSync(cache, { recursive: true });
  const exporte = await etape('Export web', [expo, 'export', '-p', 'web'], process.execPath, { TMPDIR: cache, TEMP: cache, TMP: cache });
  let casse = [...bases, exporte].some((e) => !e.ok);

  let playwright = true;
  try { require.resolve('playwright'); } catch { playwright = false; }
  if (exporte.ok && playwright) {
    const dossier = path.join(racine, 'tests/navigateur');
    const essais = fs.readdirSync(dossier).filter((f) => f.endsWith('.essai.js')).map((f) => path.join(dossier, f));
    const [r, fonctions, ancienne] = await Promise.all([
      etape('Parcours dans le navigateur', ['--test', '--test-reporter=spec', ...essais]),
      etape('Parcours Fonctions', ['scripts/parcours-fonctions.js']),
      postgres ? etape('Appli sur l’ancienne base (avant la v6)', ['tests/navigateur/ancienne-base.sh'], 'bash') : { ok: true },
    ]);
    casse ||= !r.ok || !fonctions.ok || !ancienne.ok;
    const connus = new Set([...r.sortie.matchAll(/# défaut (\d+)|défaut connu (\d+)/g)].map((m) => Number(m[1] ?? m[2])));
    if (connus.size) console.log(`Défauts connus encore là : ${[...connus].sort((a, b) => a - b).join(', ')} (docs/qualite/defauts-v5.md)`);
  }

  if (casse) { console.log("\nQuelque chose casse : lis les lignes ÉCHEC ci-dessus."); return 1; }
  if (!playwright) {
    console.log('\nRien ne casse, mais les parcours dans le navigateur N’ONT PAS tourné : Playwright manque.');
    console.log('Pour les avoir : npm install --no-save playwright, puis npx playwright install chromium');
    return 2;
  }
  console.log('\nAvisé marche.');
  return 0;
}
principal().then((code) => { process.exitCode = code; });
