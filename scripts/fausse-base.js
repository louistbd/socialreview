// Essayer Avisé dans un navigateur avec une FAUSSE base (personnes inventées, aucun réseau).
//
// 1. EXPO_PUBLIC_SUPABASE_URL=https://exemple.supabase.co EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_test npx expo export -p web
// 2. node scripts/fausse-base.js      ouvre chaque écran et vérifie qu'il s'affiche sans erreur
//
// `npm run verifier` fait tout : types, lint, tests, export et parcours (tests/navigateur).
//
// Dans un script :
//   const { servir, lancerNavigateur, ouvrir, journal } = require('./fausse-base');
//   const navigateur = await lancerNavigateur();             // ne sort jamais de l'ordinateur
//   const serveur = await servir(8099);                      // sert dist/
//   const page = await ouvrir(navigateur, { connecte: true }); // une page, avec sa propre base
//   await page.goto('http://localhost:8099/fiche/f1');       // fiches d'exemple : f1 à f6 (f3 est à la personne connectée)
//   journal                                                  // les erreurs vues, vide si tout va bien (page.journal : celles d'une page)
//
// La base simulée et ses règles sont dans base-simulee.js. Playwright n'est pas une dépendance du projet.
/* eslint-env node */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { creerBase, UID } = require('./base-simulee');

const DIST = path.join(__dirname, '../dist');
const SUPABASE = 'https://exemple.supabase.co';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain',
};
const CORS = {
  'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*',
};

// Les en-têtes que Vercel met sur chaque page, dont la politique de sécurité : un parcours échoue si elle bloque l'appli.
const POUR_TOUT = require('../vercel.json').headers.find((h) => h.source === '/(.*)').headers;

const journal = [];

// Sert dist/ comme Vercel : une adresse qui n'est pas un fichier ouvre l'appli.
const servir = (port = 8099) => new Promise((resolve, reject) => {
  const serveur = http.createServer((requete, reponse) => {
    let fichier = path.join(DIST, decodeURIComponent(requete.url.split('?')[0]));
    if (!fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) fichier = path.join(DIST, 'index.html');
    for (const { key, value } of POUR_TOUT) reponse.setHeader(key, value);
    reponse.setHeader('content-type', TYPES[path.extname(fichier)] ?? 'application/octet-stream');
    fs.createReadStream(fichier).pipe(reponse);
  });
  serveur.on('error', reject);
  serveur.listen(port, () => resolve(serveur));
});

// Une erreur qui vient de l'appli ou d'une migration manquante, pas un refus normal (mauvais mot de passe, 2 rôles…).
// Tant que v6_identites n'est pas appliquée, l'appli essaie le nouveau nom puis revient à l'ancien : prévu (src/lib/identite.ts).
// De même pour les retours des testeurs : sans leur migration, le bouton n'apparaît pas (src/components/Essai.tsx).
const repli = (r) => /recuperee|mes_fiches|admin_moi|public\.retours|lister_retours/.test(r.corps?.message ?? '');
const anormale = (r) => !repli(r) && r.status >= 300 && /^(PGRST(?!116)|42703$|FAUSSE_BASE$)/.test(r.corps?.error_code ?? r.corps?.code ?? '');

// Un navigateur qui ne connaît que localhost : même une requête partie pendant la fermeture d'une page ne sort pas.
// NAVIGATEUR=webkit (Safari) ou firefox : les mêmes parcours ailleurs que dans Chromium. Eux passent par un relais qui n'existe pas.
const MOTEUR = process.env.NAVIGATEUR || 'chromium';
const lancerNavigateur = () => require('playwright')[MOTEUR].launch(MOTEUR === 'chromium'
  ? { args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] }
  : { proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost' } });

// Une page au format téléphone, dans un contexte neuf.
// - connecte : true (alex_demo, admin, propriétaire de f3) ou l'id d'un autre compte ('a1' : marie_test, 'x' : propriétaire de f1…)
// - vide : une base sans avis (seule la fiche f1 existe)
// - appareil : un nom d'appareil Playwright ; largeur : une largeur en pixels, à la place
// - base : une base déjà ouverte (page.base), pour voir la même chose depuis deux comptes
// - avant : la base d'avant la migration v6_identites (AVISE_AVANT=1 pour rejouer tous les parcours ainsi)
// - rpc, confirmerCourriel : voir creerBase ; contexte : options Playwright en plus
// - presentation : laisser la présentation s'ouvrir, comme à une vraie première visite
async function ouvrir(navigateur, { connecte = false, vide = false, appareil = 'iPhone 13', largeur, base, rpc, avant, confirmerCourriel, presentation = false, contexte } = {}) {
  const { devices } = require('playwright');
  const { defaultBrowserType, ...telephone } = devices[appareil];
  const taille = largeur && (largeur < 900
    ? { viewport: { width: largeur, height: largeur < 375 ? 568 : 844 } }
    : { viewport: { width: largeur, height: 800 }, isMobile: false, hasTouch: false, userAgent: undefined, deviceScaleFactor: 1 });
  // Même heure que « America/Montreal », un ancien nom que Playwright refuse avec Firefox.
  // LANGUE=fr-FR FUSEAU=Europe/Paris : les mêmes parcours sur l'appareil d'une personne en France.
  const reglages = { ...telephone, locale: process.env.LANGUE || 'fr-CA', timezoneId: process.env.FUSEAU || 'America/Toronto', ...taille, ...contexte };
  if (MOTEUR === 'firefox') delete reglages.isMobile; // Playwright ne sait pas le faire avec Firefox : même largeur, sans zoom de téléphone
  const c = await navigateur.newContext(reglages);
  // AVISE_PG : un vrai PostgreSQL local répond à la place (tests/navigateur/vraie-base.sh).
  const b = base ?? (process.env.AVISE_PG ? require('./vraie-base').creerVraieBase({ vide, confirmerCourriel }) : creerBase({ vide, rpc, avant, confirmerCourriel }));
  const aMoi = []; // les erreurs de cette page seulement
  const noter = (ligne) => { journal.push(ligne); aMoi.push(ligne); };

  // La présentation s'ouvre à la toute première visite. Ailleurs que dans son essai, on la dit déjà vue.
  if (!presentation) await c.addInitScript(() => localStorage.setItem('avise.presentation', 'vue'));
  if (connecte) {
    const session = b.session(connecte === true ? UID : connecte);
    // Une seule fois par onglet : après une déconnexion, recharger la page ne reconnecte pas.
    await c.addInitScript((s) => {
      if (sessionStorage.getItem('fausse-base')) return;
      sessionStorage.setItem('fausse-base', 'connecte');
      localStorage.setItem('sb-exemple-auth-token', JSON.stringify(s));
    }, session);
  }
  // Rien ne sort de l'ordinateur : une autre adresse (la vraie base, si dist/ a été exporté avec elle) est coupée et signalée.
  await c.route(/^https?:\/\/(?!localhost[:/])/, (route) => {
    noter(`RÉSEAU ${new URL(route.request().url()).host} : adresse coupée, exporte avec ${SUPABASE}`);
    return route.abort();
  });
  await c.route(`${SUPABASE}/**`, (route) => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: CORS });
    const nom = new URL(q.url()).pathname.replace(/^\/\w+\/v1\//, '');
    const corps = q.postData() ? q.postDataJSON() : null;
    if (nom === 'rpc/noter_v4') journal.push(`noter_v4 ${JSON.stringify(corps)}`);
    const r = b.repondre({ methode: q.method(), url: q.url(), entetes: q.headers(), corps });
    if (anormale(r)) noter(`BASE ${q.method()} ${nom} ${r.status} ${r.corps.message ?? r.corps.msg}`);
    return route.fulfill({
      status: r.status, headers: { ...CORS, ...r.entetes }, contentType: 'application/json',
      body: r.corps === undefined ? '' : JSON.stringify(r.corps),
    });
  });

  if (!base && b.fermer) c.on('close', () => b.fermer());

  const page = await c.newPage();
  page.base = b;
  page.journal = aMoi;
  page.on('pageerror', (e) => {
    // WebKit appelle « access control checks » une demande interrompue parce qu'on quitte la page. La fausse base autorise toujours tout.
    if (MOTEUR === 'webkit' && /exemple\.supabase\.co\/.* due to access control checks/.test(e.message)) return;
    noter(`ERR ${page.url()} ${e.message}`);
  });
  page.on('console', (m) => {
    // Le navigateur signale chaque refus de la base (400, 422…) : `anormale` trie déjà ceux qui comptent.
    if (m.type() !== 'error' || (m.location().url ?? '').startsWith(SUPABASE)) return;
    // Firefox appelle ainsi une demande coupée exprès par un essai (réseau en panne), sans dire d'où elle vient.
    if (MOTEUR === 'firefox' && /^\[JavaScript Error: "Cross-Origin Request Blocked/.test(m.text()) && m.text().includes(SUPABASE)) return;
    // Firefox : une police interrompue parce qu'on quitte la page (2152398850 = NS_BINDING_ABORTED). Une police absente a un autre code.
    if (MOTEUR === 'firefox' && /downloadable font: download failed.*status=2152398850/s.test(m.text())) return;
    noter(`console ${page.url()} ${m.text().slice(0, 200)}`);
  });
  return page;
}

module.exports = { servir, lancerNavigateur, ouvrir, journal };

const ECRANS = ['/', '/top', '/chercher', '/moi', '/fiche/f1', '/noter', '/connexion', '/admin', '/charte'];

async function principal() {
  const serveur = await servir();
  const navigateur = await lancerNavigateur();
  for (const [nom, options] of [['sans compte, base vide', { vide: true }], ['connecté', { connecte: true }]]) {
    const page = await ouvrir(navigateur, options);
    for (const ecran of ECRANS) {
      await page.goto(`http://localhost:8099${ecran}`);
      // Un écran peut en ouvrir un autre (/noter sans compte mène à la connexion) : on laisse 5 s au texte pour arriver.
      await page.waitForFunction(() => document.body.innerText.trim(), null, { timeout: 5000 })
        .catch(() => journal.push(`VIDE ${nom} ${ecran}`));
      await page.waitForTimeout(500);
    }
  }
  await navigateur.close();
  serveur.close();
  console.log(journal.join('\n') || "Tous les écrans s'ouvrent sans erreur.");
  process.exitCode = journal.length ? 1 : 0;
}
if (require.main === module) principal();
