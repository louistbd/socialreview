// Vérifie le site en ligne, en lecture seule : node scripts/controle-en-ligne.js https://mon-site.vercel.app
// Pages, en-têtes de vercel.json, cache, secrets oubliés dans le code livré, puis chaque page ouverte dans un navigateur, sans compte.
// N'écrit jamais rien : une demande qui pourrait écrire dans la base est coupée et signalée.
// Codes de sortie : 0 tout va bien, 1 un problème, 2 rien de cassé mais le navigateur n'a pas pu tourner (Playwright absent).
/* eslint-env node */
const fs = require('fs');
const path = require('path');

const INCONNUE = '/fiche/00000000-0000-4000-8000-000000000000';
const PERDUE = '/_sitemap'; // le plan du site d'expo-router, remplacé par « Page introuvable »
const PAGES = ['/', '/noter', '/chercher', '/top', '/moi', '/connexion', '/legal', '/conditions', '/charte', '/supprimer-compte', '/retrait', '/bienvenue',
  '/nouveau-mot-de-passe', INCONNUE, PERDUE];
// Les fonctions que l'appli appelle sans compte, toutes en lecture (fonctions « stable » des migrations).
const LECTURES = ['chercher_villes', 'a_la_une', 'top_du_mois', 'stats_par_role', 'qualites_de', 'repartition_de'];
const SECRETS = [
  ['une clé secrète Supabase (sb_secret_)', /sb_secret_[A-Za-z0-9_-]{6,}/],
  ['l’adresse de connexion à la base (postgres://)', /postgres(ql)?:\/\/[^\s"'`]+/],
  ['une clé privée', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
// Une clé Supabase d'ancien format dit son rôle : « anon » est faite pour être publique, « service_role » ouvre tout.
const cleAdmin = (code) => [...code.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)].some(([, milieu]) => {
  try { return JSON.parse(Buffer.from(milieu, 'base64url')).role === 'service_role'; } catch { return false; }
});

const demander = async (adresse) => {
  const r = await fetch(adresse, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  return { statut: r.status, entetes: r.headers, corps: await r.text() };
};
// En même temps, mais pas plus de `n` à la fois.
const parPaquets = async (liste, n, faire) => {
  const file = [...liste];
  await Promise.all(Array.from({ length: n }, async () => { while (file.length) await faire(file.shift()); }));
};

// `ouvrirPage`, `ecrans` : pour l'essayer sur une fausse base, sans tout ouvrir à chaque fois. Renvoie { problemes, reussis, navigateur }.
async function controler(site, { ouvrirPage, ecrans = PAGES } = {}) {
  const base = site.replace(/\/+$/, '');
  const problemes = [], reussis = [];
  const verdict = (nom, soucis) => { if (soucis.length) problemes.push(...soucis.map((s) => `${nom} : ${s}`)); else reussis.push(nom); };

  let accueil;
  try { accueil = await demander(`${base}/`); } catch (e) {
    return { problemes: [`Le site ne répond pas (${e.cause?.code ?? e.name}). Vérifie l'adresse.`], reussis, navigateur: false };
  }
  if ([401, 403].includes(accueil.statut) || /vercel\.com\/(sso|login)/.test(accueil.entetes.get('location') ?? '')) {
    return { problemes: ['Vercel demande de se connecter pour voir ce site : tes amis ne pourront pas l’ouvrir. '
      + 'Prends l’adresse de production, ou retire la protection (Vercel, Settings, Deployment Protection).'], reussis, navigateur: false };
  }
  if (accueil.statut >= 300 && accueil.statut < 400) {
    return { problemes: [`Cette adresse renvoie vers ${accueil.entetes.get('location')}. Relance avec celle-là.`], reussis, navigateur: false };
  }

  // 1. Chaque adresse ouverte directement répond l'appli.
  const reponses = new Map([['/', accueil]]);
  const soucisPages = [];
  await parPaquets(PAGES.slice(1), 4, async (p) => {
    try { reponses.set(p, await demander(base + p)); } catch { soucisPages.push(`${p} ne répond pas`); }
  });
  const estAppli = (r) => /id="root"/.test(r.corps) && /<script[^>]+_expo\/static\/js/.test(r.corps);
  for (const [p, r] of reponses) {
    if (r.statut !== 200) soucisPages.push(`${p} répond ${r.statut}${r.statut === 404 ? ' (page introuvable : la règle « rewrites » de vercel.json manque)' : ''}`);
    else if (!estAppli(r)) soucisPages.push(`${p} ne renvoie pas l'appli`);
  }
  verdict('Pages ouvertes directement', soucisPages);

  // L'installation sur l'écran d'accueil : un fichier de réglages et ses icônes. Absents, Vercel enverrait la page d'accueil à la place.
  const soucisInstall = [];
  const lireFichier = async (f) => {
    try { return await demander(base + f); } catch { return null; }
  };
  const manifeste = await lireFichier('/manifest.webmanifest');
  let reglages = null;
  try { reglages = JSON.parse(manifeste.corps); } catch { soucisInstall.push('/manifest.webmanifest manque ou n’est pas lisible'); }
  if (reglages && !/json/.test(manifeste.entetes.get('content-type') ?? '')) soucisInstall.push(`/manifest.webmanifest est envoyé comme « ${manifeste.entetes.get('content-type')} », pas comme du JSON`);
  const icones = new Set([...(reglages?.icons ?? []).map((i) => i.src), ...[...accueil.corps.matchAll(/<link[^>]+rel="[^"]*icon[^"]*"[^>]*>/g)].map((m) => m[0].match(/href="([^"]+)"/)?.[1])]);
  if (reglages && !reglages.icons?.length) soucisInstall.push('/manifest.webmanifest ne donne aucune icône');
  await parPaquets([...icones].filter((i) => i?.startsWith('/')), 4, async (i) => {
    const r = await lireFichier(i);
    if (r?.statut !== 200 || !/^image\//.test(r.entetes.get('content-type') ?? '')) soucisInstall.push(`l’icône ${i} manque`);
  });
  verdict('Installation sur l’écran d’accueil', soucisInstall);

  // 2. Le code livré : tous les morceaux, en suivant les noms cités dans les autres.
  const code = new Map();
  const soucisCode = [];
  let aLire = [...accueil.corps.matchAll(/\/_expo\/static\/js\/[^"'\s]+\.js/g)].map((m) => m[0]);
  while (aLire.length) {
    const suite = new Set();
    await parPaquets(aLire, 8, async (f) => {
      try {
        const r = await demander(base + f);
        code.set(f, r);
        if (r.statut !== 200 || /<!doctype html/i.test(r.corps.slice(0, 50))) return soucisCode.push(`${f} manque sur le site`);
        for (const m of r.corps.matchAll(/\/_expo\/static\/js\/[^"'\s\\]+\.js/g)) suite.add(m[0]);
      } catch { code.set(f, null); soucisCode.push(`${f} ne répond pas`); }
    });
    aLire = [...suite].filter((f) => !code.has(f));
  }
  if (!code.size) soucisCode.push('aucun fichier trouvé dans la page d’accueil');
  verdict(`Code livré complet (${code.size} fichiers)`, soucisCode);

  // 3. Aucun secret. On dit où, jamais la valeur.
  const livre = [...reponses, ...code].filter(([, r]) => r);
  const soucisSecrets = livre.flatMap(([f, r]) => [
    ...SECRETS.filter(([, motif]) => motif.test(r.corps)).map(([nom]) => nom), ...(cleAdmin(r.corps) ? ['une clé Supabase « service_role »'] : []),
  ].map((nom) => `${f} contient ${nom}. Tout le monde peut la lire : change-la tout de suite dans Supabase`));
  const plan = [...code.keys()][0];
  if (plan) {
    const r = await demander(`${base}${plan}.map`).catch(() => null);
    if (r?.statut === 200 && /"sources"/.test(r.corps.slice(0, 5000))) soucisSecrets.push('le code source complet est en ligne (fichiers .map)');
  }
  verdict('Aucun secret dans le code livré', soucisSecrets);

  // 4. Les réglages de vercel.json, sur toutes les pages et tous les fichiers de code.
  const { headers } = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'), 'utf8'));
  const mauvais = new Map(); // un réglage faux partout ne donne qu'une ligne
  for (const [p, r] of [...reponses, ...code]) {
    if (!r) continue;
    for (const regle of headers) {
      if (!new RegExp(`^${regle.source}$`).test(p)) continue;
      for (const { key, value } of regle.headers) {
        const recu = r.entetes.get(key);
        const souci = `${key} devrait être « ${value} », reçu « ${recu ?? 'rien'} »`;
        if (recu !== value) mauvais.set(souci, [...(mauvais.get(souci) ?? []), p]);
      }
    }
  }
  verdict('Réglages de sécurité et de cache (vercel.json)', [...mauvais].map(([souci, ou]) => `${souci} (${ou[0]}${ou.length > 1 ? ` et ${ou.length - 1} autres adresses` : ''})`));
  verdict('Site caché des moteurs de recherche', [...reponses].filter(([, r]) => !/noindex/.test(r.entetes.get('x-robots-tag') ?? '')).map(([p]) => `${p} peut être référencée`));
  // Une page gardée trop longtemps montrerait l'ancienne version après une mise à jour.
  verdict('Une mise à jour se voit tout de suite', [...reponses].filter(([, r]) => /immutable|max-age=[1-9]\d{2,}/.test(r.entetes.get('cache-control') ?? ''))
    .map(([p, r]) => `${p} est gardée en mémoire par les navigateurs (${r.entetes.get('cache-control')})`));

  // 5. Dans un vrai navigateur, sans compte.
  let navigateur = null, ouvrir = ouvrirPage;
  if (!ouvrir) {
    let playwright;
    try { playwright = require('playwright'); } catch { return { problemes, reussis, navigateur: false }; }
    navigateur = await playwright.chromium.launch();
    ouvrir = async () => (await navigateur.newContext({ ...playwright.devices['iPhone 13'], defaultBrowserType: undefined, locale: 'fr-CA' })).newPage();
  }
  const soucisEcran = [], soucisEnv = [], soucisConsole = new Set(), soucisBase = new Set();
  const versBase = (adresse) => /\/(rest|auth|storage|functions)\/v1\//.test(adresse ?? '');
  await parPaquets(ecrans, 3, async (p) => {
    if (soucisEcran.length >= 3) return; // tout est cassé : inutile d'attendre chaque page
    const page = await ouvrir();
    page.on('pageerror', (e) => soucisConsole.add(`${p} : ${e.message.slice(0, 200)}`));
    // Les demandes à la base ont leur propre ligne, en clair, plutôt que le message du navigateur.
    page.on('response', (r) => {
      if (!versBase(r.url()) || r.status() < 400) return;
      // Prévu tant que la migration v6_identites n'est pas appliquée : l'appli se replie toute seule (src/lib/identite.ts).
      if ([400, 404].includes(r.status()) && /recuperee|rpc\/(mes_fiches|admin_moi|lister_retours)|\/retours\b/.test(decodeURIComponent(r.url())) && !/owner_id/.test(r.url())) return;
      soucisBase.add([401, 403].includes(r.status()) ? `elle refuse le site (${r.status()}) : vérifie EXPO_PUBLIC_SUPABASE_KEY dans Vercel, puis redéploie`
        : `erreur ${r.status()} sur ${new URL(r.url()).pathname} (une migration manque peut-être)`);
    });
    page.on('requestfailed', (q) => {
      const raison = q.failure()?.errorText ?? '';
      if (versBase(q.url()) && !/ABORTED|ERR_FAILED/.test(raison)) soucisBase.add(`injoignable (${raison}) : vérifie EXPO_PUBLIC_SUPABASE_URL dans Vercel, et que le projet Supabase n'est pas en pause`);
    });
    page.on('console', (m) => { if (m.type() === 'error' && !versBase(m.location().url)) soucisConsole.add(`${p} : ${m.text().slice(0, 200)}`); });
    await page.route('**/{rest,auth,storage,functions}/v1/**', (route) => {
      const q = route.request();
      const fonction = new URL(q.url()).pathname.match(/\/rpc\/(\w+)$/)?.[1];
      if (['GET', 'HEAD', 'OPTIONS'].includes(q.method()) || LECTURES.includes(fonction)) return route.fallback();
      soucisConsole.add(`${p} : l'appli a voulu écrire (${q.method()} ${new URL(q.url()).pathname}), coupé`);
      return route.abort();
    });
    try {
      await page.goto(base + p, { waitUntil: 'load', timeout: 20000 });
      // Le contenu, pas seulement les onglets du bas : au moins 60 caractères.
      await page.waitForFunction(() => document.body.innerText.trim().length >= 60, null, { timeout: 12000 }).catch(() => soucisEcran.push(`${p} reste vide`));
      await page.waitForTimeout(1500);
      const texte = await page.locator('body').innerText();
      if (/Il manque le fichier \.env/.test(texte)) soucisEnv.push('le site ne connaît pas sa base : remplis EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_KEY dans Vercel (Settings, Environment Variables), puis redéploie');
      else if (p === PERDUE && !/Cette page n'existe pas/.test(texte)) soucisEcran.push(`${p} devrait dire « Cette page n'existe pas »`);
      else if (/Impossible de joindre Avisé|Ça n'a pas chargé|Quelque chose n'a pas marché|Avisé ne répond pas/.test(texte)) soucisEcran.push(`${p} affiche une erreur : la base ne répond pas bien`);
    } catch (e) { soucisEcran.push(`${p} ne s'ouvre pas (${e.message.split('\n')[0].slice(0, 120)})`); }
    await page.context().close();
  });
  await navigateur?.close();
  verdict('Variables de la base remplies dans Vercel', [...new Set(soucisEnv)]);
  verdict('La base répond', [...soucisBase]);
  verdict('Chaque page s’affiche', soucisEcran);
  verdict('Aucune erreur dans le navigateur', [...soucisConsole]);
  return { problemes, reussis, navigateur: true };
}
module.exports = { controler, PAGES };

async function principal() {
  const site = process.argv[2];
  if (!/^https?:\/\/[^/]+/.test(site ?? '')) {
    console.log('Donne l’adresse du site, par exemple : node scripts/controle-en-ligne.js https://mon-site.vercel.app');
    return 1;
  }
  console.log(`Je regarde ${site} (rien n'est modifié)…\n`);
  const { problemes, reussis, navigateur } = await controler(new URL(site).origin);
  for (const r of reussis) console.log(`OK       ${r}`);
  for (const p of problemes) console.log(`PROBLÈME ${p}`);
  if (problemes.length) { console.log(`\n${problemes.length} problème(s) à régler.`); return 1; }
  if (!navigateur) {
    console.log('\nRien de cassé, mais les pages N’ONT PAS été ouvertes dans un navigateur : Playwright manque.');
    console.log('Pour le faire : npm install --no-save playwright, puis npx playwright install chromium');
    return 2;
  }
  console.log('\nLe site en ligne marche.');
  return 0;
}
if (require.main === module) principal().then((c) => { process.exitCode = c; });
