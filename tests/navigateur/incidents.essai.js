// Ce qui arrive dans la vraie vie : réseau coupé au milieu d'un envoi, retour arrière, session expirée, deux onglets,
// fiche ou compte supprimés ailleurs, changement d'heure, texte au maximum.
const { choisirRole, assert, preparer, avancer, bouton, champ, voir, nePasVoir, allerA, donnerNote } = require('./outils');
const { essai } = preparer();

const MOI = '00000000-0000-4000-8000-000000000001';
const REPRIS = "On a gardé ce que tu avais écrit. Relis, puis publie.";
const ecrire = async (page, texte, adresse = '/noter?fiche=f1&role=proprio') => {
  await page.goto(adresse);
  await donnerNote(page, 4);
  await avancer(page);
  await champ(page, "Ce qui s'est passé").fill(texte);
};
// Appelle la base comme un autre appareil le ferait.
const ailleurs = (page, uid, fonction, corps = {}) => page.base.repondre({
  methode: 'POST', url: `https://exemple.supabase.co/rest/v1/rpc/${fonction}`, corps,
  entetes: { authorization: `Bearer ${page.base.session(uid).access_token}` },
});
const connecter = async (page) => {
  await champ(page, 'Courriel').fill('demo@example.com');
  await champ(page, 'Mot de passe').fill('motdepasse');
  await bouton(page, 'Se connecter').click();
};

essai('réponse perdue : réessayer ne crée pas la fiche en double', { connecte: true }, async (page) => {
  await page.goto('/noter');
  await champ(page, 'Nom ou @').fill('Dominique Imaginaire');
  await bouton(page, /Créer la fiche/).click();
  await page.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
  await avancer(page);
  await choisirRole(page, 'Coloc');
  await donnerNote(page, 4);
  await avancer(page);
  let envois = 0;
  await page.route('**/rpc/noter_v4', (route) => {
    if (envois++) return route.fallback();
    const q = route.request(); // la base l'a bien reçu, mais la réponse n'arrive jamais
    page.base.repondre({ methode: 'POST', url: q.url(), entetes: q.headers(), corps: q.postDataJSON() });
    return route.abort();
  });
  await avancer(page, 'Publier mon avis');
  await voir(page, /Impossible de joindre Avisé/);
  await avancer(page, 'Publier mon avis');
  await allerA(page, /^\/fiche\//);
  assert.equal(page.base.tables.fiches.filter((f) => f.nom === 'Dominique Imaginaire').length, 1);
});

essai('réseau muet : l’envoi s’arrête au bout de 20 s, le texte reste', { connecte: true }, async (page) => {
  await page.clock.install();
  await ecrire(page, 'Répond vite.');
  await page.route('**/rpc/noter_v4', () => {});
  await avancer(page, 'Publier mon avis');
  await page.getByRole('button', { name: 'Publication…' }).waitFor();
  await page.clock.fastForward(21000);
  await voir(page, /Impossible de joindre Avisé/);
  assert.equal(await champ(page, "Ce qui s'est passé").inputValue(), 'Répond vite.');
});

essai('retour arrière, puis rechargement : l’avis commencé est gardé', { connecte: true }, async (page) => {
  await page.goto('/fiche/f1');
  await bouton(page, 'Noter Camille').click();
  await choisirRole(page, 'Proprio');
  await donnerNote(page, 4);
  await avancer(page);
  await champ(page, "Ce qui s'est passé").fill('Répond vite.');
  await page.goBack();
  await allerA(page, '/fiche/f1');
  await bouton(page, 'Noter Camille').click();
  await voir(page, REPRIS);
  assert.equal(await champ(page, "Ce qui s'est passé").inputValue(), 'Répond vite.');
  await page.reload();
  await voir(page, REPRIS);
  // Quitter exprès l'efface.
  await page.getByRole('button', { name: 'Fermer sans publier' }).click();
  await bouton(page, 'Quitter').click();
  await page.goto('/noter?fiche=f1');
  await voir(page, /^Tu as connu .+ comment/);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('avise.brouillon')), null);
});

essai('session expirée pendant un avis : on se reconnecte et on le retrouve', { connecte: true }, async (page) => {
  await ecrire(page, 'Répond vite.');
  await page.route('**/auth/v1/token*', (route) => route.fulfill({
    status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }),
  }));
  await page.evaluate(() => {
    const cle = 'sb-exemple-auth-token', s = JSON.parse(localStorage.getItem(cle));
    localStorage.setItem(cle, JSON.stringify({ ...s, expires_at: 1, expires_in: 1 }));
  });
  await avancer(page, 'Publier mon avis');
  await bouton(page, "J'ai déjà un compte").click();
  await page.unroute('**/auth/v1/token*');
  await connecter(page);
  await voir(page, REPRIS);
  await avancer(page, 'Publier mon avis');
  await allerA(page, /^\/fiche\/f1/);
  assert.equal(page.base.tables.avis.find((a) => a.author_id === MOI && a.fiche_id === 'f1').texte, 'Répond vite.');
});

essai('deux onglets : déconnecté dans l’un, l’autre le voit et ne garde rien', { connecte: true }, async (page) => {
  await ecrire(page, 'Répond vite.');
  const second = await page.context().newPage();
  await second.goto('/reglages');
  await bouton(second, 'Se déconnecter').click();
  await bouton(page, "J'ai déjà un compte").waitFor();
  await nePasVoir(page, 'Répond vite.');
});

essai('la fiche est supprimée pendant qu’on écrit : le message le dit', { connecte: true }, async (page) => {
  await ecrire(page, 'Répond vite.');
  ailleurs(page, 'x', 'supprimer_ma_fiche', { p_fiche_id: 'f1' });
  await avancer(page, 'Publier mon avis');
  await voir(page, "Cette fiche vient d'être supprimée.");
});

essai('compte supprimé sur un autre appareil : le message le dit, puis on est déconnecté', { connecte: true }, async (page) => {
  await ecrire(page, 'Répond vite.');
  ailleurs(page, MOI, 'supprimer_mon_compte');
  await avancer(page, 'Publier mon avis');
  await voir(page, /Ton compte n'existe plus/);
  await page.goto('/moi');
  await bouton(page, 'Créer un compte').waitFor();
});

essai('1000 caractères et des emojis : publiés sans rien casser', { connecte: true }, async (page) => {
  const texte = `${'é'.repeat(990)}🎉🎉🎉🎉🎉`; // 1000 exactement
  await ecrire(page, texte);
  await voir(page, '1000 / 1000');
  await avancer(page, 'Publier mon avis');
  await allerA(page, /^\/fiche\/f1/);
  assert.equal(page.base.tables.avis.find((a) => a.author_id === MOI && a.fiche_id === 'f1').texte, texte);
  page.base.tables.fiches.find((f) => f.id === 'f1').nom = '🎉Zoé 👩‍👧Exemple';
  await page.reload();
  await voir(page, '🎉Zoé 👩‍👧Exemple');
  assert.ok(await page.evaluate(() => [...document.body.innerText].every((c) => !/^[\ud800-\udfff]$/.test(c))), 'un emoji est coupé en deux');
});

essai('deux amis créent la même fiche au même instant : l’avis s’ajoute à celle qui existe', { connecte: true }, async (page) => {
  let envois = 0;
  await page.route('**/rpc/noter_v4', (route) => (envois++ ? route.fallback() : route.fulfill({
    status: 409, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ code: '23505', message: 'duplicate key value violates unique constraint "fiches_insta_key"', details: null, hint: null }),
  })));
  await page.goto('/noter?fiche=f1&role=proprio');
  await donnerNote(page, 4);
  await avancer(page);
  await avancer(page, 'Publier mon avis');
  await allerA(page, /^\/fiche\/f1/);
  assert.equal(envois, 2);
});

const RIEN = { status: 404, contentType: 'text/plain', body: 'The page could not be found' };
essai('nouvelle version mise en ligne pendant la visite : la page se recharge et l’écran s’ouvre', { connecte: true }, async (page) => {
  await page.goto('/');
  let absents = 1;
  await page.route(/\/_expo\/.*\/noter-/, (route) => (absents-- > 0 ? route.fulfill(RIEN) : route.fallback()));
  await bouton(page, "Noter quelqu'un").first().click();
  await voir(page, 'Qui veux-tu noter ?');
  page.journal.splice(0, Infinity, ...page.journal.filter((l) => !/404 \(|Loading module .*noter-|Error: .*noter-|\/noter Error$/s.test(l))); // l'absence voulue ; Firefox la note « Error », sans détail
});

essai('Avisé ouvert pile pendant une mise en ligne : la page se redemande toute seule', {}, async (page) => {
  let absents = 2;
  await page.route(/\/_expo\/.*\/entry-/, (route) => (absents-- > 0 ? route.fulfill(RIEN) : route.fallback()));
  await page.goto('/');
  await voir(page, 'Des avis sur les gens, comme sur les restos');
  page.journal.splice(0, Infinity, ...page.journal.filter((l) => !/404 \(|entry-|MIME/s.test(l))); // l'absence voulue
});

essai('les fichiers de départ ne reviennent jamais : trois essais, puis on arrête', {}, async (page) => {
  let ouvertures = 0; // les pages, pas les fichiers : Firefox redemande deux fois un fichier absent
  page.on('request', (r) => { if (r.isNavigationRequest()) ouvertures++; });
  await page.route(/\/_expo\/.*\/entry-/, (route) => route.fulfill(RIEN));
  await page.goto('/');
  await page.getByText("C'est long… Vérifie ta connexion, puis recharge la page.").waitFor({ timeout: 11000 }); // après 1 s, 2 s, puis 3 s
  await page.waitForTimeout(1500);
  assert.equal(ouvertures, 4);
  page.journal.length = 0;
});

essai('un écran qui ne se charge jamais : dit quoi faire, sans recharger sans fin', { connecte: true }, async (page) => {
  let demandes = 0;
  await page.route(/\/_expo\/.*\/noter-/, (route) => { demandes++; return route.fulfill(RIEN); });
  await page.goto('/noter');
  await voir(page, "Cet écran n'a pas pu s'ouvrir");
  await voir(page, /Fais une capture de cet écran/);
  await voir(page, /^Code : /);
  await page.waitForTimeout(1500);
  assert.ok(demandes <= 4, `${demandes} chargements`);
  page.journal.length = 0;
});

essai('le code principal n’arrive pas : la page dit quoi faire', {}, async (page) => {
  await page.route(/\/_expo\/.*\/entry-/, (route) => route.fulfill(RIEN));
  await page.goto('/');
  await page.getByText("C'est long… Vérifie ta connexion, puis recharge la page.").waitFor({ timeout: 16000 });
  page.journal.length = 0;
});
