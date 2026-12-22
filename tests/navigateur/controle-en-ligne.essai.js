// Le contrôle du site en ligne, essayé sur un serveur local qui imite Vercel (il lit vercel.json), puis sur des sites abîmés exprès.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { lancerNavigateur, ouvrir } = require('../../scripts/fausse-base');
const { controler } = require('../../scripts/controle-en-ligne');

const DIST = path.join(__dirname, '../../dist');
const VERCEL = JSON.parse(fs.readFileSync(path.join(__dirname, '../../vercel.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const jwt = (role) => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ role })).toString('base64url'), 'c2ln'].join('.');

// `abimer(chemin, reponse)` change { statut, entetes, corps } avant l'envoi.
const fauxVercel = (abimer = () => {}) => new Promise((resolve) => {
  const serveur = http.createServer((q, r) => {
    const chemin = decodeURIComponent(q.url.split('?')[0]);
    let fichier = path.join(DIST, chemin);
    const existe = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
    if (!existe(fichier)) fichier = VERCEL.rewrites.some((x) => new RegExp(`^${x.source}$`).test(chemin)) ? path.join(DIST, 'index.html') : null;
    const reponse = {
      statut: fichier ? 200 : 404, corps: fichier ? fs.readFileSync(fichier) : 'NOT_FOUND',
      entetes: { 'content-type': TYPES[path.extname(fichier ?? '')] ?? 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' },
    };
    for (const regle of VERCEL.headers) {
      if (new RegExp(`^${regle.source}$`).test(chemin)) for (const { key, value } of regle.headers) reponse.entetes[key.toLowerCase()] = value;
    }
    abimer(chemin, reponse);
    r.writeHead(reponse.statut, reponse.entetes).end(reponse.corps);
  }).listen(0, () => resolve(serveur));
});

let navigateur;
before(async () => { navigateur = await lancerNavigateur(); });
after(async () => { await navigateur?.close(); });
const essayer = async (abimer, ecrans) => {
  const serveur = await fauxVercel(abimer);
  try { return await controler(`http://localhost:${serveur.address().port}`, { ecrans, ouvrirPage: () => ouvrir(navigateur) }); } finally { serveur.close(); serveur.closeAllConnections(); }
};
const entree = (chemin) => /\/entry-.*\.js$/.test(chemin);
const ajouter = (texte) => (c, r) => { if (entree(c)) r.corps = `${r.corps}\n;/* ${texte} */`; };

test('un site en bon état : aucun problème', async () => {
  const { problemes, reussis } = await essayer();
  assert.deepEqual(problemes, []);
  assert.equal(reussis.length, 11);
});
test('une clé « anon » est publique : pas d’alerte', async () => {
  assert.deepEqual((await essayer(ajouter(jwt('anon')), [])).problemes, []);
});

const RATES = [
  ['pages profondes introuvables', (c, r) => { if (c === '/noter') Object.assign(r, { statut: 404, corps: 'NOT_FOUND' }); }, /\/noter répond 404/],
  ['un en-tête manque', (_, r) => { delete r.entetes['content-security-policy']; }, /Content-Security-Policy devrait être/],
  ['référencé par Google', (_, r) => { delete r.entetes['x-robots-tag']; }, /peut être référencée/],
  ['le code n’est pas gardé en cache', (c, r) => { if (entree(c)) r.entetes['cache-control'] = 'no-store'; }, /Cache-Control devrait être .*reçu « no-store » \(.*entry-/],
  ['la page est gardée trop longtemps', (c, r) => { if (c === '/') r.entetes['cache-control'] = 'public, max-age=86400'; }, /gardée en mémoire/],
  ['réglages d’installation absents', (c, r) => { if (c === '/manifest.webmanifest') r.corps = '<!doctype html>'; }, /manifest\.webmanifest manque/],
  ['réglages d’installation mal envoyés', (c, r) => { if (c === '/manifest.webmanifest') r.entetes['content-type'] = 'text/html'; }, /pas comme du JSON/],
  ['une icône manque', (c, r) => { if (c === '/icones/512.png') Object.assign(r, { corps: '<!doctype html>', entetes: { ...r.entetes, 'content-type': 'text/html' } }); }, /icône \/icones\/512\.png manque/],
  ['clé secrète', ajouter(`sb_secret_${'x'.repeat(20)}`), /sb_secret_\)\. Tout le monde/],
  ['clé service_role', ajouter(jwt('service_role')), /service_role/],
  ['adresse de la base', ajouter('postgresql://postgres:mdp@db.exemple.test:5432/postgres'), /postgres:\/\//],
  ['un morceau de code manque', (c, r) => { if (/\/noter-.*\.js$/.test(c)) Object.assign(r, { statut: 404, corps: 'NOT_FOUND' }); }, /noter-.*manque sur le site/],
  ['variables non remplies', (c, r) => { if (entree(c)) r.corps = `document.getElementById('root').textContent = 'Il manque le fichier .env. ${'Texte. '.repeat(10)}'`; }, /remplis EXPO_PUBLIC_SUPABASE_URL/, ['/']],
  ['une erreur au démarrage', (c, r) => { if (entree(c)) r.corps = 'throw new Error("cassé")'; }, /reste vide/, ['/']],
  ['site protégé par Vercel', (_, r) => { r.statut = 401; }, /Vercel demande de se connecter/],
];
// Les défauts qu'on voit sans ouvrir de page n'en ouvrent pas.
for (const [nom, abimer, attendu, ecrans = []] of RATES) {
  test(`site abîmé : ${nom}`, async () => {
    const { problemes } = await essayer(abimer, ecrans);
    assert.ok(problemes.some((p) => attendu.test(p)), `attendu ${attendu}, reçu : ${problemes.join(' | ') || 'rien'}`);
    assert.ok(problemes.every((p) => !p.includes('x'.repeat(20))), 'la valeur d’un secret ne s’affiche pas');
  });
}
test('une demande d’écriture est coupée avant la base', async () => {
  let vues = 0;
  const { problemes } = await (async () => {
    const serveur = await fauxVercel((c, r) => {
      if (entree(c)) r.corps = `${r.corps}\n;fetch('https://exemple.supabase.co/rest/v1/avis', { method: 'POST', body: '{}' }).catch(() => {});`;
    });
    try {
      return await controler(`http://localhost:${serveur.address().port}`, {
        ecrans: ['/'],
        ouvrirPage: async () => { const p = await ouvrir(navigateur); const d = p.base.repondre; p.base.repondre = (q) => { if (q.methode === 'POST' && !/rpc/.test(q.url)) vues++; return d(q); }; return p; },
      });
    } finally { serveur.close(); serveur.closeAllConnections(); }
  })();
  assert.ok(problemes.some((p) => /a voulu écrire/.test(p)));
  assert.equal(vues, 0);
});
for (const [nom, repondre, attendu] of [
  ['mauvaise clé', (r) => r.fulfill({ status: 401, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"message":"Invalid API key"}' }), /vérifie EXPO_PUBLIC_SUPABASE_KEY/],
  ['base injoignable', (r) => r.abort('namenotresolved'), /vérifie EXPO_PUBLIC_SUPABASE_URL/],
]) {
  test(`site abîmé : ${nom}`, async () => {
    const serveur = await fauxVercel();
    try {
      const { problemes } = await controler(`http://localhost:${serveur.address().port}`, {
        ecrans: ['/'], ouvrirPage: async () => { const p = await ouvrir(navigateur); await p.context().unroute('https://exemple.supabase.co/**'); await p.context().route('https://exemple.supabase.co/**', repondre); return p; },
      });
      assert.ok(problemes.some((p) => attendu.test(p)), problemes.join(' | ') || 'rien');
    } finally { serveur.close(); serveur.closeAllConnections(); }
  });
}
