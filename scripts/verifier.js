// Une seule commande pour savoir si Avisé marche : npm run verifier
// Types, lint et tests en même temps, puis l'export web avec une fausse base, puis les parcours dans un navigateur.
// Aucune clé, aucune connexion à la vraie base. Codes de sortie : 0 tout va bien, 1 quelque chose casse,
// 2 rien n'est cassé mais les parcours n'ont pas pu tourner (Playwright absent).
/* eslint-env node */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const racine = path.join(__dirname, '..');
const env = {
  ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1',
  EXPO_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co', EXPO_PUBLIC_SUPABASE_KEY: 'sb_publishable_test', EXPO_PUBLIC_SITE_URL: '',
};
const outil = (paquet, commande) => path.join(path.dirname(require.resolve(`${paquet}/package.json`, { paths: [racine] })), commande);

// Lance une étape avec Node (pas de npx : la même chose marche sous Windows) et n'affiche sa sortie que si elle échoue.
const etape = (nom, args) => new Promise((resolve) => {
  const debut = Date.now();
  const p = spawn(process.execPath, args, { cwd: racine, env });
  let sortie = '';
  p.stdout.on('data', (d) => { sortie += d; });
  p.stderr.on('data', (d) => { sortie += d; });
  p.on('close', (code) => {
    console.log(`${code ? 'ÉCHEC' : 'OK   '}  ${nom} (${Math.round((Date.now() - debut) / 1000)} s)`);
    if (code) console.log(`${sortie.trim()}\n`);
    resolve({ ok: !code, sortie });
  });
});

async function principal() {
  const expo = outil('expo', 'bin/cli');
  const bases = await Promise.all([
    etape('Types', [outil('typescript', 'bin/tsc'), '--noEmit']),
    etape('Lint', [expo, 'lint']),
    etape('Tests', [outil('jest', 'bin/jest.js'), '--selectProjects', 'app']),
  ]);
  const exporte = await etape('Export web', [expo, 'export', '-p', 'web']);
  let casse = [...bases, exporte].some((e) => !e.ok);

  let playwright = true;
  try { require.resolve('playwright'); } catch { playwright = false; }
  if (exporte.ok && playwright) {
    const dossier = path.join(racine, 'tests/navigateur');
    const essais = fs.readdirSync(dossier).filter((f) => f.endsWith('.essai.js')).map((f) => path.join(dossier, f));
    const r = await etape('Parcours dans le navigateur', ['--test', '--test-reporter=spec', ...essais]);
    casse ||= !r.ok;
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
