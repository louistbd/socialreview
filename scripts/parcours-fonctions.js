// Les parcours du pôle Fonctions, joués dans un navigateur avec la fausse base (voir fausse-base.js pour construire dist/) :
// lien « Note-moi » sans compte, écrans de la personne qui possède sa fiche, récupération, Modération, pannes, doubles touches.
// node scripts/parcours-fonctions.js [dossier des captures] [clair]
/* eslint-env node */
/* eslint-disable import/no-unresolved */
const { AsyncLocalStorage } = require('async_hooks');
const { servir, lancerNavigateur, ouvrir: ouvrirBase, journal } = require('./fausse-base');
const enCours = new AsyncLocalStorage(); // les pages de chaque parcours, pour dire où il s'est arrêté
const ouvrir = async (...a) => { const p = await ouvrirBase(...a); enCours.getStore()?.push(p); await p.emulateMedia({ colorScheme: clair ? 'light' : 'dark' }); return p; };
const PORT = 8111 + (process.argv[3] ? 1 : 0), U = `http://localhost:${PORT}`, captures = process.argv[2], clair = process.argv[3] === 'clair';
const MOI = '00000000-0000-4000-8000-000000000001';
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
const jour = (n) => new Date(Date.now() - n * 864e5).toISOString();
const resultats = [];
const verifier = (nom, ok, detail) => resultats.push([!!ok, nom, ok ? '' : detail]);
const texte = async (p) => (await p.locator('body').innerText()).replace(/\s+/g, ' ');
// waitFor plutôt qu'une pause fixe : le test va aussi vite que l'appli.
const voir = async (p, nom, t, ms = 6000) => {
  const ok = await p.getByText(t).filter({ visible: true }).first().waitFor({ timeout: ms }).then(() => true, () => false);
  verifier(nom, ok, ok ? '' : `« ${t} » absent. Écran : ${(await texte(p)).slice(-300)}`);
};
const photo = (p, nom) => captures && p.waitForTimeout(450).then(() => p.screenshot({ path: `${captures}/${nom}.png` }));
const bouton = (p, nom) => p.getByRole('button', { name: nom, exact: typeof nom === 'string' }).filter({ visible: true }).last();

// La feuille est arrivée et la précédente est partie (0,25 s) : avant, l'ancienne garde le curseur et Échap ne fait rien.
const posee = (p) => p.waitForFunction(() => { const m = document.querySelectorAll('[aria-modal="true"]:not([data-ecran])'); return m.length === 1 && m[0].getAttribute('role') === 'dialog'; });

// Remplace la réponse de la fausse base pour une table ou une fonction. reponse(corps, url, methode) : données, ou { erreur }, ou
// 'panne' (réseau coupé), ou undefined (laisser la fausse base répondre). `appels` garde les écritures.
async function base(p, regles, appels = []) {
  await p.route('https://exemple.supabase.co/**', async (r) => {
    const q = r.request(), u = new URL(q.url()), nom = u.pathname.split('/').pop(), m = q.method();
    if (m === 'OPTIONS') return r.fulfill({ status: 200, headers: H });
    let corps = null; try { corps = q.postDataJSON(); } catch { /* pas de corps */ }
    if (m !== 'GET' && m !== 'HEAD') appels.push([m, nom, corps]);
    const d = regles[nom]?.(corps, u, m);
    if (d === undefined) return r.fallback();
    if (d === 'panne') return r.abort();
    const lent = m !== 'GET' && m !== 'HEAD' ? 250 : 0; // laisse le temps à une double touche d'arriver
    if (lent) await new Promise((ok) => setTimeout(ok, lent));
    if (d?.erreur) return r.fulfill({ status: 400, headers: H, contentType: 'application/json', body: JSON.stringify({ code: d.code ?? 'P0001', message: d.erreur }) });
    const un = (q.headers().accept || '').includes('pgrst.object');
    return r.fulfill({ status: 200, headers: { ...H, 'content-range': `0-0/${d?.length ?? 0}` }, contentType: 'application/json', body: JSON.stringify(un ? d?.[0] ?? null : d) });
  });
  return appels;
}
const avis = (id, note, role, t, plus = {}) => ({ id, note, texte: t, role, relation: 'coloc', qualites: [], created_at: jour(4), visible_le: jour(4), author_id: `a${id}`, fiche_id: 'f3',
  masque: false, auteur: { pseudo: `test_${id}` }, nb_utiles: 0, mon_utile: false, compte_recent: false, reponse: null, ...plus });
const compte = (l, appels, m, n) => appels.filter((x) => x[0] === m && x[1] === n).length === l;

const PARCOURS = {
  async 'lien Note-moi sans compte'(b) {
    const p = await ouvrir(b);
    await base(p, {
      token: () => p.base.session(MOI),
    });
    await p.goto(`${U}/noter?fiche=f1`);
    await voir(p, 'Note-moi sans compte : la personne est nommée', 'Tu connais Camille Exemple ?');
    await photo(p, 'note-moi-sans-compte');
    await bouton(p, "J'ai déjà un compte").click();
    await voir(p, 'Note-moi : la connexion s\'ouvre', 'Mot de passe oublié ?');
    await p.getByLabel('Courriel').fill('demo@example.com');
    await p.getByLabel('Mot de passe', { exact: true }).fill('secret123');
    await bouton(p, 'Se connecter').click();
    await voir(p, 'Note-moi : après la connexion, reprise à « À quel titre ? »', /^Tu as connu .+ comment/);
    verifier('Note-moi : la fiche est gardée', p.url().includes('/noter?fiche=f1'), p.url());
  },
  async 'noter sans compte'(b) {
    const p = await ouvrir(b);
    await p.goto(`${U}/noter`);
    await voir(p, '/noter sans compte : mène à la connexion', 'Connecte-toi pour noter');
    await photo(p, 'noter-sans-compte');
    await bouton(p, 'Créer mon compte').click();
    await voir(p, '/noter sans compte : inscription', 'Crée ton compte');
  },
  async 'noter sans compte, réseau muet'(b) {
    const p = await ouvrir(b);
    await p.addInitScript(() => localStorage.setItem('sb-exemple-auth-token', JSON.stringify({ access_token: 'e30.e30.x', refresh_token: 'r', token_type: 'bearer', expires_in: 1, expires_at: 1, user: { id: 'x' } })));
    await p.route('**/auth/v1/**', () => {});
    await p.goto(`${U}/noter`);
    await voir(p, 'session expirée et réseau muet : pas de chargement sans fin', 'Connecte-toi pour noter', 12000);
  },
  async 'noter : pièges'(b) {
    const p = await ouvrir(b, { connecte: true });
    const appels = await base(p, { avis: () => [] });
    await p.goto(`${U}/noter?fiche=f3`); await voir(p, 'ma propre fiche : dit tout de suite', "C'est ta fiche");
    await p.goto(`${U}/noter?fiche=zzz`); await voir(p, 'fiche inconnue', 'Fiche introuvable');
    await bouton(p, "Noter quelqu'un d'autre").click(); await voir(p, 'fiche inconnue : on repart', 'Qui veux-tu noter ?');
    await p.goto(`${U}/noter?fiche=f1&role=proprio`);
    await p.getByRole('slider').press('ArrowRight');
    await bouton(p, 'Continuer').dblclick();
    await voir(p, 'double touche : le mot reste affiché', 'Tu veux raconter ?');
    verifier('double touche sur Continuer : rien n\'est publié', compte(0, appels, 'POST', 'noter_v4'), JSON.stringify(appels));
    await p.locator('textarea').fill('Répond vite.');
    await photo(p, 'noter-apercu');
    await p.getByRole('button', { name: 'Fermer sans publier' }).click();
    await voir(p, 'fermer avec un texte : on demande', 'Quitter sans publier ?');
    await photo(p, 'noter-quitter');
    await bouton(p, 'Continuer mon avis').click();
    await p.waitForTimeout(700);
    await bouton(p, 'Publier mon avis').dblclick();
    await voir(p, 'publier : 0,5 étoile annonce le délai', 'Ton avis est enregistré');
    verifier('double touche sur Publier : un seul envoi', compte(1, appels, 'POST', 'noter_v4'), JSON.stringify(appels));
    await p.waitForTimeout(500);
    verifier('après publication : la confirmation est en haut de l\'écran', await p.getByText('Ton avis est enregistré').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight / 2; }), 'hors du haut de l\'écran');
    verifier('après publication : l\'adresse ne garde pas publie', !p.url().includes('publie='), p.url());
    await p.reload(); await voir(p, 'après rechargement : la fiche', /^Noter Camille/);
    verifier('après rechargement : la confirmation ne revient pas', !(await texte(p)).includes('Ton avis est enregistré'), '');
  },
  async 'noter depuis une fiche déjà ouverte'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.goto(`${U}/fiche/f1`);
    for (const fois of ['1re', '2e']) {
      await bouton(p, /^Noter Camille|^Modifier mon avis/).click();
      await p.waitForTimeout(550); await p.getByRole('radio', { name: /^Coloc\./ }).click();
      await p.getByRole('slider').press('End'); await p.waitForTimeout(550);
      await bouton(p, 'Continuer').click(); await p.waitForTimeout(550);
      await bouton(p, /^(Publier|Mettre à jour) mon avis$/).click();
      await voir(p, `fiche déjà ouverte, ${fois} publication : confirmée`, "C'est en ligne, merci");
      await p.waitForTimeout(500);
      verifier(`fiche déjà ouverte, ${fois} publication : visible sans défiler`, await p.getByText("C'est en ligne, merci").evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight / 2; }), '');
      await bouton(p, 'Fermer').click();
    }
  },
  async 'stockage interdit'(b) {
    const p = await ouvrir(b);
    await p.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); });
    await p.goto(`${U}/fiche/f1`); await voir(p, 'stockage interdit : la fiche s\'affiche', 'Camille Exemple');
    await p.goto(`${U}/noter?fiche=f1`);
    await voir(p, 'stockage interdit : /noter s\'affiche', 'Tu connais Camille Exemple ?');
    await voir(p, 'stockage interdit : /noter le dit', 'Ton navigateur empêche Avisé de garder ta connexion.');
    await photo(p, 'stockage-interdit');
    await bouton(p, "J'ai déjà un compte").click();
    await p.getByLabel('Courriel').fill('demo@example.com');
    await p.getByLabel('Mot de passe', { exact: true }).fill('motdepasse');
    await bouton(p, 'Se connecter').click();
    await voir(p, 'stockage interdit : on peut se connecter et noter', /^Tu as connu .+ comment/);
    verifier('stockage interdit : rien dans la console', !p.journal.length, p.journal.join(' | ').slice(0, 300));
    await p.goto(`${U}/moi`); await voir(p, 'stockage interdit : Moi le dit', 'Ton navigateur empêche Avisé de garder ta connexion.');
  },
  async 'ordinateur : Échap'(b) {
    const p = await ouvrir(b, { connecte: true, largeur: 1280 });
    await p.goto(`${U}/fiche/f1`); await bouton(p, 'Noter Camille').click();
    await p.waitForTimeout(550); await p.getByRole('radio', { name: /^Coloc\./ }).click(); await voir(p, 'ordinateur : parle de cliquer', 'Clique sur une étoile.');
    await p.getByRole('slider').press('End'); await p.waitForTimeout(550); await bouton(p, 'Continuer').click();
    await p.locator('textarea').fill('Répond vite.');
    await p.keyboard.press('Escape'); await voir(p, 'Échap avec un texte : on demande', 'Quitter sans publier ?');
    await posee(p); await p.keyboard.press('Escape'); await p.getByText('Quitter sans publier ?').waitFor({ state: 'hidden' });
    verifier('Échap sur la question : l\'avis reste ouvert', p.url().includes('/noter') && await p.locator('textarea').inputValue() === 'Répond vite.', p.url());
    await p.locator('textarea').fill(''); await p.keyboard.press('Escape');
    await p.waitForURL('**/fiche/f1', { timeout: 4000 }).catch(() => {});
    verifier('Échap sans texte : retour à la fiche', p.url().endsWith('/fiche/f1'), p.url());
  },
  async 'noter : réseau coupé'(b) {
    const p = await ouvrir(b, { connecte: true });
    let coupe = true;
    await base(p, { fiches: () => (coupe ? 'panne' : undefined) });
    await p.goto(`${U}/noter`);
    await p.getByLabel('Nom ou @').fill('Camille');
    await voir(p, 'recherche en panne : le dit', 'Impossible de joindre Avisé', 14000);
    verifier('recherche en panne : ne propose pas de créer un double', !(await texte(p)).includes('Créer la fiche'), '');
    coupe = false;
    await bouton(p, 'Réessayer').click();
    await voir(p, 'recherche : reprend', 'Créer la fiche de');
  },
  async 'ma fiche'(b) {
    const p = await ouvrir(b, { connecte: true });
    let liste = [avis('1', 4.5, 'coloc', 'Très propre.', { visible_le: jour(4) }), avis('2', 2, 'vendeur', 'Vélo abîmé.', { visible_le: jour(1), reponse: { texte: 'Je t\'ai remboursé.' } })];
    let refus = true;
    const appels = await base(p, {
      avis: (_c, u, m) => (m === 'HEAD' ? liste.filter((x) => u.searchParams.getAll('visible_le').every((f) => !f.startsWith('gt.') || x.visible_le > f.slice(3))) : (u.searchParams.get('fiche_id') && !u.searchParams.get('author_id')) ? liste : undefined),
      stats_par_role: () => [{ role: 'coloc', moyenne: 4.5, nb: 1 }, { role: 'vendeur', moyenne: 2, nb: 1 }],
      reponses: (_c, _u, m) => (m === 'DELETE' ? [{ avis_id: '2' }] : refus ? { erreur: 'texte_interdit' } : []),
      contester: () => null, blocages: (_c, _u, m) => (m === 'POST' ? [] : undefined),
      supprimer_ma_fiche: () => (refus ? { erreur: 'interdit' } : null),
    });
    await p.goto(`${U}/moi`);
    await voir(p, 'Moi : nouveaux avis annoncés', "2 personnes t'ont noté depuis ta dernière visite.");
    await photo(p, 'moi-nouveaux');
    await bouton(p, 'Lire leurs avis').click();
    await voir(p, 'ma fiche : section Nouveau', 'Nouveau depuis ta dernière visite');
    await photo(p, 'ma-fiche');
    const options = (n) => p.getByRole('button', { name: `Options de l'avis de test_${n}` });
    await options(1).click(); await p.getByText('Répondre', { exact: true }).click(); await posee(p);
    await p.getByLabel('Réponse', { exact: true }).fill('Merci !');
    await bouton(p, 'Publier la réponse').click();
    await voir(p, 'répondre refusé : raison lisible dans la feuille', 'Ton texte contient un mot interdit');
    await photo(p, 'repondre-refus');
    refus = false; appels.length = 0;
    await bouton(p, 'Publier la réponse').dblclick();
    await voir(p, 'répondre : confirmé', 'Réponse publiée.');
    verifier('répondre, double touche : un seul envoi', compte(1, appels, 'POST', 'reponses'), JSON.stringify(appels));
    await options(2).click(); await photo(p, 'options-avis'); await p.getByText('Supprimer ma réponse').click();
    await voir(p, 'supprimer ma réponse', 'Réponse supprimée.');
    await options(2).click(); await p.getByText('Contester cet avis').click();
    await p.getByRole('radio', { name: 'Info privée ou hors du rôle' }).click();
    await photo(p, 'contester');
    await bouton(p, 'Envoyer la demande').dblclick();
    await voir(p, 'contester : confirmé', 'Demande envoyée.');
    verifier('contester, double touche : un seul envoi', compte(1, appels, 'POST', 'contester'), JSON.stringify(appels));
    refus = true;
    await bouton(p, 'Supprimer ma fiche').click(); await p.waitForTimeout(400);
    await bouton(p, 'Supprimer ma fiche').click();
    await voir(p, 'supprimer ma fiche refusé : raison lisible', "Tu n'as pas le droit de faire ça.");
    refus = false;
    await bouton(p, 'Supprimer ma fiche').click();
    await p.waitForURL('**/moi', { timeout: 5000 }).catch(() => {});
    verifier('supprimer ma fiche : retour à Moi', p.url().endsWith('/moi'), p.url());
    liste = [...liste, avis('3', 5, 'coloc', 'Super.', { visible_le: jour(0) })];
    await p.goto(`${U}/moi`);
    await voir(p, 'Moi : seulement ce qui est arrivé depuis', "Quelqu'un t'a noté depuis ta dernière visite.");
  },
  async 'ma fiche vide et partage'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { if (window.__refus) throw new Error('non'); window.__copie = t; } } }); });
    await base(p, { avis: () => [], stats_par_role: () => [] });
    await p.goto(`${U}/fiche/f3`);
    await voir(p, 'ma fiche sans avis : invite à en demander', /Personne ne t'a encore noté/);
    await photo(p, 'ma-fiche-vide');
    await bouton(p, 'Demander un avis').click();
    await voir(p, 'demander un avis : confirmé', 'Lien copié.');
    const copie = await p.evaluate(() => window.__copie);
    verifier('le lien ouvre Noter sur ma fiche', copie === `${U}/noter?fiche=f3`, copie);
    await p.evaluate(() => { window.__refus = true; });
    await bouton(p, 'Demander un avis').click();
    await voir(p, 'copie refusée : le lien est montré', 'Copie ce lien');
    await p.goto(`${U}/story?fiche=f3`); await voir(p, 'story sans avis : une invitation', /Tu me mets combien/); await photo(p, 'story-vide');
    await p.goto(`${U}/story`); await voir(p, 'story sans fiche', 'Aucune fiche choisie');
  },
  async 'récupération'(b) {
    const p = await ouvrir(b, { connecte: true });
    let etat = 'en_attente';
    const appels = await base(p, {
      demander_claim: (c) => (c.p_insta ? 'A1B2C3' : { erreur: 'insta_requis' }),
      claims: () => [{ id: 'c1', code: 'A1B2C3', statut: etat, fiche: { id: 'f2', nom: 'Sacha Fictif', insta: null } }],
      mes_fiches: () => [], admin_moi: () => false,
    });
    await p.goto(`${U}/fiche/f2`);
    await p.getByRole('button', { name: /^C'est toi \?/ }).click();
    await p.getByLabel('Ton Instagram').fill('sacha.fictif');
    await photo(p, 'recuperer');
    await bouton(p, 'Recevoir mon code').dblclick();
    await voir(p, 'récupérer : le code', 'A1B2C3');
    await photo(p, 'recuperer-code');
    verifier('récupérer, double touche : une seule demande', compte(1, appels, 'POST', 'demander_claim'), JSON.stringify(appels));
    await p.goto(`${U}/moi`);
    await voir(p, 'Moi : demande en attente', /^En attente/);
    etat = 'rejete'; await p.reload();
    await voir(p, 'Moi : demande refusée, sans redonner le code', "Refusée : le code n'a pas été trouvé");
  },
  async 'modération'(b) {
    const p = await ouvrir(b, { connecte: true });
    const cite = { texte: 'Il habite au coin, tout le monde le sait.', note: 1, fiche_id: 'f1', masque: false, author_id: 'a1', auteur: { pseudo: 'test_1' } };
    const f = { id: 'f1', nom: 'Camille Exemple', insta: 'camille.exemple' }, rien = { fiche: null, avis: null, detail: null, conteste: false, priorite: 0, motif_contestation: null, reporter: { pseudo: 'lou_test' } };
    let file = [{ ...rien, id: 's1', motif: 'autre', conteste: true, priorite: 2, motif_contestation: 'prive', avis: cite }, { ...rien, id: 's2', motif: 'danger', priorite: 2, avis: { ...cite, masque: true }, detail: 'Il a dit qu\'il viendrait chez moi.' },
      { ...rien, id: 's3', motif: 'mineur', fiche: f }, { ...rien, id: 's4', motif: 'faux' }];
    let refus = true;
    const appels = await base(p, {
      signalements: () => file, traiter_signalement: (c) => { if (refus) return { erreur: 'introuvable' }; file = file.filter((x) => x.id !== c.p_id); return null; },
      claims: () => [{ id: 'c1', code: 'A1B2C3', insta: 'sacha.fictif', fiche: { id: 'f2', nom: 'Sacha Fictif', insta: null }, user: { pseudo: 'sacha_test' } }],
      liens: () => [{ id: 'l1', insta: 'sacha.fictif', fiche: { id: 'f2', nom: 'Sacha Fictif', insta: null }, par: { pseudo: 'marie_test' } }],
      valider_claim: () => null, valider_lien: () => null, expulser: () => null,
      archives: () => [{ id: 'x1', type: 'avis', objet_id: 'o', contenu: { texte: 'Texte retiré' }, signalement: null, retire_le: jour(2) }, { id: 'x2', type: 'fiche', objet_id: 'o', contenu: { nom: null, insta: 'fiche.retiree' }, signalement: null, retire_le: jour(3) }],
    });
    await p.goto(`${U}/admin`);
    await voir(p, 'Modération : le compte de la file', '6 demandes à traiter');
    if (captures) { await p.setViewportSize({ width: 390, height: 2600 }); await photo(p, 'moderation'); await p.setViewportSize({ width: 390, height: 664 }); }
    await bouton(p, "Garder l'avis").click(); await p.waitForTimeout(400);
    await bouton(p, "Garder l'avis").click();
    await voir(p, 'action refusée : raison dans la feuille', 'Introuvable (déjà traité ?).');
    await photo(p, 'moderation-erreur');
    refus = false; appels.length = 0;
    await bouton(p, "Garder l'avis").dblclick();
    await voir(p, 'action faite : la file se met à jour', '5 demandes à traiter');
    verifier('Modération, double touche : une seule action', compte(1, appels, 'POST', 'traiter_signalement'), JSON.stringify(appels));
    for (const [titre, nom] of [['Relier', 'valider_lien'], ['Valider', 'valider_claim'], ['Expulser test_1', 'expulser']]) {
      await bouton(p, titre).click(); await p.waitForTimeout(400); await bouton(p, titre).click();
      await p.locator('[aria-modal="true"]:not([data-ecran])').waitFor({ state: 'detached' }); // la feuille partie, sinon elle prend le toucher suivant
      verifier(`Modération : ${titre}`, compte(1, appels, 'POST', nom), JSON.stringify(appels));
    }
    await bouton(p, 'Afficher').click();
    await voir(p, 'archive : une fiche sans nom montre son @', '@fiche.retiree');
    await p.goto(`${U}/fiche/f2`); await p.waitForTimeout(500);
  },
  async 'réponse : signaler, retirer'(b) {
    const p = await ouvrir(b, { connecte: true });
    let droit = false;
    const appels = await base(p, {
      avis: () => [avis('1', 2, 'prestataire', 'En retard.', { fiche_id: 'f1', reponse: { texte: 'Tu mens.' } })],
      signalements: () => [], reponses: () => (droit ? [{ avis_id: '1' }] : []),
    });
    await p.goto(`${U}/fiche/f1`);
    const options = () => p.getByRole('button', { name: "Options de l'avis de test_1" }).click();
    await options(); await p.getByText('Signaler la réponse').click(); await posee(p);
    await p.getByLabel('Ce qui ne va pas').fill('Elle me traite de menteur.');
    await photo(p, 'signaler-reponse');
    await bouton(p, 'Envoyer le signalement').dblclick();
    await voir(p, 'signaler une réponse', "Merci, c'est transmis.");
    const [, , envoi] = appels.find((x) => x[1] === 'signalements') ?? [];
    verifier('signaler une réponse : vise la fiche, une seule fois', compte(1, appels, 'POST', 'signalements') && envoi.fiche_id === 'f1' && !envoi.avis_id && envoi.detail.startsWith('[Réponse]'), JSON.stringify(appels));
    await options(); await p.getByText('Retirer la réponse').click(); await p.waitForTimeout(400);
    await bouton(p, 'Retirer la réponse').click();
    await voir(p, 'retirer une réponse sans la migration : refus lisible', "Tu n'as pas le droit de faire ça.");
    droit = true; await bouton(p, 'Retirer la réponse').click();
    await voir(p, 'retirer une réponse', 'Réponse supprimée.');
  },
  async 'modération : réponse signalée, avis sans rôle'(b) {
    const p = await ouvrir(b, { connecte: true });
    const appels = await base(p, {
      signalements: (_c, _u, m) => (m === 'POST' ? [{ id: 'neuf' }] : [{ id: 's9', motif: 'autre', detail: "[Réponse] sous l'avis de lou : « Tu mens. » Raison : insulte", conteste: false, priorite: 0, motif_contestation: null, avis: null, reporter: { pseudo: 'lou' }, fiche: { id: 'f1', nom: 'Camille Exemple', insta: null } }]),
      avis: () => [avis('7', 3, null, 'Vieil avis.', { relation: 'ami' })], traiter_signalement: () => null,
    });
    await p.goto(`${U}/admin`);
    await voir(p, 'Modération : réponse signalée', 'Réponse signalée');
    verifier('réponse signalée : pas de bouton Supprimer la fiche', !(await texte(p)).includes('Supprimer la fiche'), '');
    await photo(p, 'moderation-reponse');
    await bouton(p, 'Afficher').click(); await bouton(p, "Supprimer l'avis").click(); await p.waitForTimeout(400);
    await bouton(p, "Supprimer l'avis").click(); await p.waitForTimeout(1200);
    const t = appels.find((x) => x[1] === 'traiter_signalement');
    verifier('avis sans rôle : retiré avec une copie, sans effacement direct', t?.[2].p_id === 'neuf' && t[2].p_supprimer === true && compte(0, appels, 'DELETE', 'avis'), JSON.stringify(appels));
  },
  async 'modération : avis modifié ou disparu depuis le signalement'(b) {
    const p = await ouvrir(b, { connecte: true }), t = p.base.tables;
    t.liens.length = 0; t.claims.length = 0; t.signalements.length = 0;
    // Écrits par la fausse base comme par la vraie : c'est elle qui copie l'avis et garde les dangers.
    const appel = (methode, chemin, corps, uid) => { const r = p.base.repondre({ methode, url: `https://exemple.supabase.co/rest/v1/${chemin}`, entetes: { authorization: `Bearer ${p.base.session(uid).access_token}` }, corps }); if (r.status >= 300) throw new Error(JSON.stringify(r.corps)); };
    const signaler = (uid, avisId, motif, detail) => appel('POST', 'signalements', { avis_id: avisId, motif, detail, reporter_id: uid }, uid);
    signaler('a2', '3', 'faux', 'Ce vélo est volé.'); signaler('a2', '3', 'danger', 'Il me suit.');
    const vise = t.avis.find((a) => a.id === '3'), avant = vise.texte, auteur = t.profiles.find((x) => x.id === vise.author_id).pseudo;
    vise.texte = 'Texte adouci.';
    await p.goto(`${U}/admin`);
    await voir(p, 'avis modifié : le dit', 'Modifié depuis le signalement');
    const ecran = await texte(p);
    verifier('avis modifié : les deux versions', ecran.includes(avant) && ecran.includes('Texte adouci.'), ecran.slice(0, 600));
    await photo(p, 'moderation-modifie');
    await bouton(p, 'Rejeter').click();
    await voir(p, 'rejeter : dit ce qui reste', /Un autre « Danger réel » ou une contestation restent à traiter/);
    await p.waitForTimeout(400); await bouton(p, 'Rejeter').click();
    await voir(p, 'rejeter un signalement : le danger reste', '1 demande à traiter');
    verifier('rejeter un signalement : c\'est bien le danger', (await texte(p)).includes('Il me suit.'), await texte(p));
    appel('DELETE', 'avis?id=eq.3', null, vise.author_id);
    await p.reload();
    await voir(p, 'danger, avis disparu : le dit et nomme l\'auteur', `son auteur, ${auteur}, pas la personne de la fiche`);
    const orphelin = await texte(p);
    verifier('danger, avis disparu : l\'ancien texte, jamais « Supprimer la fiche »', orphelin.includes(avant) && !/Supprimer (la fiche|l'avis)/.test(orphelin), orphelin.slice(0, 600));
    await photo(p, 'moderation-disparu');
    appel('POST', 'rpc/supprimer_mon_compte', {}, vise.author_id);
    await p.reload(); await voir(p, 'danger, compte disparu aussi', "son auteur, qui n'a plus de compte");
    verifier('compte disparu : rien à expulser', !(await texte(p)).includes('Expulser'), '');
    await bouton(p, 'Classer').click(); await p.waitForTimeout(400); await bouton(p, 'Classer').click();
    await voir(p, 'danger classé', 'Tout est traité.');
    verifier('danger classé : la fiche est toujours là', t.fiches.some((x) => x.id === vise.fiche_id), '');
    verifier('modération : aucune erreur', !p.journal.length, p.journal.join(' | '));
  },
  async 'modération : avis masqués sans signalement'(b) {
    const p = await ouvrir(b, { connecte: true }), t = p.base.tables;
    t.liens.length = 0; t.claims.length = 0; t.signalements.length = 0;
    const [un, deux, trois] = ['1', '2', '3'].map((id) => t.avis.find((a) => a.id === id));
    un.masque = deux.masque = trois.masque = true;
    t.expulsions.push({ user_id: trois.author_id, par: MOI, created_at: jour(1), pseudo: 'x' });
    // Le 2e est encore signalé : il est déjà dans la file, pas dans cette section.
    t.signalements.push({ id: 's1', fiche_id: null, avis_id: '2', motif: 'faux', detail: null, reporter_id: 'a2', statut: 'en_attente', created_at: jour(1), conteste: false, motif_contestation: null, traite_le: null, avis_signale: null });
    await p.goto(`${U}/admin`);
    await voir(p, 'avis masqués : la section', 'Avis masqués sans signalement');
    let ecran = await texte(p);
    verifier('avis masqués : ni celui déjà dans la file, ni de remise en ligne pour un compte expulsé', ecran.split(deux.texte).length === 2 && ecran.split('Démasquer').length === 2 && ecran.includes('compte expulsé'), ecran.slice(0, 900));
    if (captures) { await p.setViewportSize({ width: 390, height: 2000 }); await photo(p, 'moderation-masques'); await p.setViewportSize({ width: 390, height: 664 }); }
    await bouton(p, 'Démasquer').click(); await p.waitForTimeout(400); await bouton(p, 'Démasquer').dblclick();
    await p.getByText(un.texte).waitFor({ state: 'hidden' });
    verifier('avis masqué : remis en ligne', un.masque === false, '');
    await bouton(p, "Supprimer l'avis").click(); await p.waitForTimeout(400);
    await bouton(p, "Supprimer l'avis").click();
    await p.getByText('Avis masqués sans signalement').waitFor({ state: 'hidden' });
    verifier('avis masqué : retiré, avec une copie', !t.avis.some((a) => a.id === '3') && t.archives.some((a) => a.objet_id === '3'), '');
    ecran = await texte(p);
    verifier('avis masqués : la file garde l\'autre', ecran.includes('1 demande à traiter') && !p.journal.length, p.journal.join(' | '));
  },
  async 'modération : cas limites, sans la migration'(b) {
    const p = await ouvrir(b, { connecte: true });
    const ilYA = (mois, jours = 0) => { const d = new Date(); d.setMonth(d.getMonth() - mois); d.setDate(d.getDate() - jours); return d.toISOString(); };
    const f = { id: 'f1', nom: 'Camille Exemple', insta: null }, a1 = { texte: 'Avis court.', note: 2, fiche_id: 'f1', masque: false, author_id: 'a1', auteur: { pseudo: 'test_1' } };
    const s = (id, o) => ({ id, motif: 'autre', detail: null, conteste: false, priorite: 0, motif_contestation: null, fiche: null, avis: null, reporter: { pseudo: 'lou' }, created_at: ilYA(0, 1), ...o });
    let lectures = 0, etape2 = true;
    const appels = await base(p, {
      signalements: (_c, u, m) => {
        if (m === 'POST') return etape2 ? [{ id: 'neuf' }] : [];
        lectures += 1;
        if (u.searchParams.get('select').includes('avis_signale')) return { erreur: 'column signalements.avis_signale does not exist', code: '42703' };
        return [s('1', { avis: a1, created_at: ilYA(11, 2) }), s('2', { fiche: f, motif: 'mineur', detail: "[Réponse] sous l'avis de x : « Tu mens. » Raison : insulte", created_at: ilYA(10, 25) })];
      },
      avis: () => [avis('7', 3, null, 'Vieil avis.', { relation: 'ami' })], traiter_signalement: () => ({ erreur: 'boum' }),
      claims: () => [], liens: () => [],
    });
    await p.goto(`${U}/admin`);
    await voir(p, 'sans la migration : la file se lit', '2 demandes à traiter');
    const t = await texte(p);
    verifier('plus de 11 mois : un seul avertissement', t.split('Reçu il y a plus de 11 mois').length === 2, t.slice(0, 600));
    verifier('réponse signalée : motif et « selon le signaleur »', t.includes('Réponse signalée : Personne mineure') && t.includes('Selon le signaleur : sous l\'avis de x'), t.slice(0, 800));
    await photo(p, 'moderation-limites');
    await bouton(p, 'Rejeter').click(); await voir(p, 'sans la migration : rejeter ferme tout, et le dit', /même un « Danger réel » ou une contestation/);
    await bouton(p, 'Annuler').click(); await p.waitForTimeout(400);
    for (const fois of ['1er', '2e']) {
      if (fois === '1er') await bouton(p, 'Afficher').click(); // le dernier « Afficher » : les avis sans rôle
      await bouton(p, "Supprimer l'avis").click(); await p.waitForTimeout(400);
      await bouton(p, "Supprimer l'avis").click();
      await voir(p, `avis sans rôle, ${fois} échec : dit où le finir`, /la suite t'attend dans « Signalements »/);
      await bouton(p, 'Annuler').click(); await p.waitForTimeout(400); etape2 = false;
    }
    verifier('avis sans rôle : la file est relue après l\'échec', lectures >= 6, `${lectures} lectures`);
    verifier('avis sans rôle : pas d\'effacement direct', compte(0, appels, 'DELETE', 'avis'), '');
  },
  async 'retrait sans compte'(b) {
    const p = await ouvrir(b);
    await p.goto(U);
    await p.getByRole('button', { name: /^Une fiche parle de moi/ }).click();
    await voir(p, 'retrait : atteint depuis l\'accueil', 'Pas besoin de compte.');
    verifier('retrait : ne part pas vide', await bouton(p, 'Envoyer ma demande').isDisabled(), '');
    await p.getByRole('radio', { name: 'Elle me met en danger' }).click();
    await voir(p, 'retrait, danger : les numéros d\'aide d\'abord', /SOS violence conjugale, 24 h\/24|Violences faites aux femmes/);
    await p.getByLabel('Nom sur la fiche').fill('Sacha Fictif');
    await p.getByLabel('Ton courriel').fill('sacha@');
    await voir(p, 'retrait : dit ce qui manque', 'Il manque un courriel valide.');
    await p.getByLabel('Ton courriel').fill('sacha@example.com');
    await photo(p, 'retrait-danger');
    await bouton(p, 'Envoyer ma demande').click();
    await voir(p, 'retrait : enregistrée, avec le délai des textes', /On te répond par écrit, au courriel que tu as donné, au plus tard dans les 30 jours/);
    await photo(p, 'retrait-fini');
    const d = p.base.tables.demandes_retrait;
    verifier('retrait : la demande est complète', d.length === 1 && d[0].motif === 'danger' && d[0].nom === 'Sacha Fictif' && d[0].insta === null, JSON.stringify(d));
    await p.goto(`${U}/fiche/f2`);
    await bouton(p, 'Elle parle de toi ? Demande son retrait').click();
    await voir(p, 'retrait : atteint depuis une fiche fermée', 'Pas besoin de compte.');
    verifier('retrait : la fiche est déjà remplie', (await p.getByLabel('Lien de la fiche').inputValue()).endsWith('/fiche/f2'), '');
    for (const chemin of ['/connexion', '/legal']) {
      await p.goto(U + chemin);
      await p.getByText(chemin === '/legal' ? 'Une fiche parle de moi' : 'Une fiche parle de toi ? Demande son retrait').filter({ visible: true }).last().click();
      await voir(p, `retrait : atteint depuis ${chemin}`, 'Pas besoin de compte.');
    }
  },
  async 'la base avant et après v6_identites'(b) {
    for (const avant of [true, false]) {
      const p = await ouvrir(b, { connecte: true, avant }), quand = avant ? 'avant' : 'après';
      const lus = []; p.on('request', (q) => { if (/owner_id|is_admin|created_by/.test(q.url())) lus.push(q.url()); });
      await p.goto(`${U}/moi`);
      await voir(p, `${quand} v6 : Moi montre ma fiche`, 'Carte story'); await p.goto(`${U}/reglages`); await voir(p, `${quand} v6 : l'admin voit Modération`, 'Modération');
      await p.goto(`${U}/fiche/f3`); await voir(p, `${quand} v6 : ma fiche est la mienne`, 'Demander un avis');
      await p.goto(`${U}/noter?fiche=f3`); await voir(p, `${quand} v6 : je ne me note pas`, "C'est ta fiche");
      await p.goto(`${U}/chercher`); await p.getByLabel(/nom/i).first().fill('Camille'); await voir(p, `${quand} v6 : la recherche répond`, 'Camille Exemple');
      if (!avant) verifier('après v6 : aucune lecture des colonnes fermées', !lus.length, lus.join(' '));
      const q = await ouvrir(b, { avant });
      await q.goto(`${U}/fiche/f2`); await voir(q, `${quand} v6, sans compte : fiche non récupérée fermée`, 'Connecte-toi pour voir cette fiche');
      await q.goto(`${U}/fiche/f3`); await voir(q, `${quand} v6, sans compte : fiche récupérée lisible`, /Fiche récupérée|Alex/);
    }
  },
  async 'modération : flot de demandes, réponse archivée'(b) {
    const p = await ouvrir(b, { connecte: true });
    const d = (i, motif) => ({ id: `d${i}`, nom: `Demande ${i}`, insta: null, lien: null, courriel: 'x@example.com', motif, message: null, statut: 'en_attente', created_at: jour(50 - i / 10), traite_le: null });
    p.base.tables.demandes_retrait.push(...Array.from({ length: 130 }, (_, i) => d(i, 'faux')), d(131, 'danger'));
    p.base.tables.archives.push({ id: 'r1', type: 'reponse', objet_id: 'x', contenu: { texte: 'Réponse déplacée.', fiche_nom: 'Sacha Fictif', fiche_insta: null }, signalement: null, retire_par: MOI, retire_le: jour(1) });
    await p.goto(`${U}/admin`);
    await voir(p, 'flot de demandes : le danger récent est montré', /Demande 131/);
    await voir(p, 'flot de demandes : le vrai total', /101 sur 131/);
    await bouton(p, 'Afficher').click();
    await voir(p, 'archive : une réponse retirée est nommée', /Réponse retirée/); await voir(p, 'archive : sur quelle fiche', 'Sur la fiche de Sacha Fictif');
  },
  async 'profil vide sans jeton : pas de déconnexion'(b) {
    for (const [refus, reste] of [[true, true], [false, false]]) {
      const p = await ouvrir(b, { connecte: true });
      await base(p, { profiles: () => [], admin_moi: () => (refus ? { erreur: 'permission denied for function admin_moi', code: '42501' } : false) });
      await Promise.all([p.waitForResponse(/rpc\/admin_moi/), p.goto(`${U}/moi`)]);
      const jeton = () => !!localStorage.getItem('sb-exemple-auth-token');
      if (!reste) await p.waitForFunction(() => !localStorage.getItem('sb-exemple-auth-token'), null, { timeout: 8000 }).catch(() => {});
      else await p.waitForTimeout(1500); // rester connecté : laisser le temps de se tromper
      const garde = await p.evaluate(jeton);
      verifier(reste ? 'jeton non renouvelé : on reste connecté' : 'compte supprimé ailleurs : déconnecté', garde === reste, `session gardée : ${garde}`);
    }
  },
  async 'version d\'essai : consigne et retours'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.goto(`${U}/`);
    await voir(p, 'essai : la consigne à la première visite', /^Essai privé, entre adultes invités/); await voir(p, 'essai : l\'étiquette', "Version d'essai"); await photo(p, 'essai-accueil');
    await bouton(p, "J'ai compris").click(); await p.reload(); await voir(p, 'essai : accueil relu', 'Les mieux notés en ce moment'); await p.waitForTimeout(500);
    verifier('essai : la consigne fermée ne revient pas', !(await texte(p)).includes('Essai privé'), '');
    await p.goto(`${U}/fiche/f1`); await voir(p, 'essai : une fiche', 'Camille Exemple');
    await p.goto(`${U}/reglages`); await p.getByText('Donner mon avis sur Avisé').click();
    await p.getByLabel(/Qu'est-ce qui t'a gêné/).fill('Le bouton est trop bas.'); await photo(p, 'essai-retour');
    await bouton(p, 'Envoyer').dblclick(); await voir(p, 'retour : envoyé', "Merci, c'est envoyé.");
    const [r, ...autres] = p.base.tables.retours;
    verifier('retour : un seul, avec l\'appareil et sans identifiant', !autres.length && r?.texte === 'Le bouton est trop bas.' && r.appareil === 'téléphone ou tablette, Safari' && /^\/[a-z]*$/.test(r.ecran), JSON.stringify(p.base.tables.retours));
    await p.goto(`${U}/admin`); await voir(p, 'admin : le retour', 'Le bouton est trop bas.'); await p.getByText('Retours des testeurs').scrollIntoViewIfNeeded(); await photo(p, 'essai-admin');
    await bouton(p, 'Marquer lu').click(); await voir(p, 'admin : retour lu', 'Tout est lu.');
    // Sans la migration : rien n'est proposé, et la Modération marche.
    const q = await ouvrir(b, { connecte: true });
    const absente = () => ({ code: 'PGRST202', erreur: 'Could not find the function' });
    await base(q, { retours: () => ({ code: 'PGRST205', erreur: 'Could not find the table' }), lister_retours: absente });
    await q.goto(`${U}/reglages`); await voir(q, 'sans la migration : Réglages', 'Télécharger mes données'); await q.waitForTimeout(700);
    verifier('sans la migration : pas de bouton', !(await texte(q)).includes('Donner mon avis sur Avisé'), '');
    await q.goto(`${U}/admin`); await voir(q, 'sans la migration : la Modération marche', 'Récupérations de fiche');
    const i = await ouvrir(b); await i.goto(`${U}/connexion?mode=inscription`);
    await voir(i, 'essai : la consigne avant l\'inscription', /^Essai privé, entre adultes invités/); await photo(i, 'essai-inscription');
  },
  async 'en France : Paris par défaut'(b) {
    const nouvelle = `${U}/noter?nom=Dominique%20Imaginaire`; // la ville n'est proposée que pour une nouvelle fiche ; le top, lui, est « Partout »
    const p = await ouvrir(b, { connecte: true, contexte: { timezoneId: 'Europe/Paris', locale: 'fr-FR' } });
    await p.goto(nouvelle); await voir(p, 'France : Paris', 'Paris'); await p.goto(`${U}/top`); await voir(p, 'France : le top partout', 'Partout');
    const q = await ouvrir(b, { connecte: true, contexte: { timezoneId: 'America/Toronto', locale: 'fr-CA' } }); await q.goto(nouvelle); await voir(q, 'Canada : Montréal', 'Montréal');
  },
  async 'avis retenu par la modération'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.goto(`${U}/fiche/f1?publie=relecture`);
    await voir(p, 'avis retenu : jamais dit « publié »', 'La modération le relit avant que les autres le voient.');
    await photo(p, 'avis-retenu');
  },
  async 'les phrases demandées par Juridique'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.goto(`${U}/fiche/f2`); await bouton(p, /^C'est toi \?/).click();
    await voir(p, 'récupérer : dit que la fiche se lira sans compte', /tout le monde puisse la lire avec ses avis, même sans compte/);
    await photo(p, 'recuperer-accord');
    await p.goto(`${U}/reglages`); await p.getByText('Supprimer mon compte').first().click();
    await voir(p, 'supprimer son compte : dit que des traces restent', /Quelques traces restent un temps limité/);
    await p.waitForTimeout(400); await photo(p, 'supprimer-traces');
    await bouton(p, 'Vois lesquelles').click();
    await voir(p, 'supprimer son compte : mène au détail', 'Ce qui est effacé tout de suite');
    const q = await ouvrir(b);
    await q.goto(`${U}/connexion?mode=inscription`);
    await voir(q, "inscription : l'essentiel sur les données", /Elles sont hébergées aux États-Unis/);
    await photo(q, 'inscription-donnees');
  },
  async 'retrait : refus et fonction pas encore en base'(b) {
    const p = await ouvrir(b);
    let reponse = { erreur: 'Could not find the function', code: 'PGRST202' };
    await base(p, { demander_retrait: () => reponse });
    await p.goto(`${U}/retrait`);
    await p.getByRole('radio', { name: 'Autre raison' }).click();
    await p.getByLabel('@Instagram').fill('https://instagram.com/sacha.fictif/');
    await p.getByLabel('Ton courriel').fill('sacha@example.com');
    await voir(p, 'retrait, autre : demande une explication', 'Il manque ton explication.');
    await p.getByLabel("Ce qu'on doit savoir").fill('Cette fiche mélange deux personnes.');
    await bouton(p, 'Envoyer ma demande').click();
    await voir(p, 'retrait : pas encore en base, ne prétend pas que c\'est parti', /ta demande n'est pas partie/);
    reponse = { erreur: 'rate limit (retrait)' };
    await bouton(p, 'Envoyer ma demande').click();
    await voir(p, 'retrait : limite atteinte, le dit', /Trop de demandes envoyées d'ici/);
    reponse = 'panne';
    await bouton(p, 'Envoyer ma demande').click();
    await voir(p, 'retrait en panne : le dit', 'Impossible de joindre Avisé');
    verifier('retrait en panne : le texte reste', await p.getByLabel("Ce qu'on doit savoir").inputValue() === 'Cette fiche mélange deux personnes.', '');
    reponse = undefined;
    await bouton(p, 'Envoyer ma demande').click();
    await voir(p, 'retrait : reprend', 'Demande envoyée');
    verifier('retrait : le lien Instagram devient un @', p.base.tables.demandes_retrait[0]?.insta === 'sacha.fictif', '');
  },
  async 'Modération : demandes de retrait'(b) {
    const p = await ouvrir(b, { connecte: true });
    const d = (id, o) => ({ id, nom: null, insta: null, lien: null, courriel: 'sacha@example.com', motif: 'faux', message: null, statut: 'en_attente', created_at: jour(1), ...o });
    p.base.tables.demandes_retrait.push(d('d1', { nom: 'Sacha', message: 'Je n\'ai jamais fait de déménagement.', created_at: jour(3) }), d('d2', { motif: 'danger', insta: 'personne.ici', courriel: 'autre@example.com' }));
    await p.goto(`${U}/admin`);
    await voir(p, 'retraits : la section', 'Demandes de retrait');
    const t = await texte(p);
    verifier('retraits : en tête, danger d\'abord', t.indexOf('Elle me met en danger') < t.indexOf('Ce qui est dit est faux') && t.indexOf('Demandes de retrait') < t.indexOf('Contestations'), t.slice(0, 300));
    await bouton(p, 'Chercher la fiche').click(); // la dernière : d1
    await voir(p, 'retraits : la fiche est trouvée', 'Voir la fiche de Sacha Fictif');
    await bouton(p, 'Chercher la fiche').click();
    await voir(p, 'retraits : fiche introuvable, le dit', /Aucune fiche ne correspond/);
    await photo(p, 'admin-retraits');
    await bouton(p, 'Supprimer cette fiche').click();
    await voir(p, 'retraits : prévient avant de supprimer', /Vérifie d'abord que la demande vient bien de cette personne/);
    await p.waitForTimeout(400); await bouton(p, 'Supprimer cette fiche').click();
    await p.getByText(/Vérifie d'abord/).waitFor({ state: 'hidden' });
    verifier('retraits : la fiche est supprimée et archivée', !p.base.tables.fiches.some((f) => f.id === 'f2') && p.base.tables.archives.length === 1, '');
    await p.getByRole('button', { name: 'Marquer traitée' }).last().click();
    await voir(p, 'retraits : rappelle de répondre par courriel', /Réponds d'abord à sacha@example\.com/);
    await photo(p, 'admin-retrait-traiter');
    await p.waitForTimeout(400); await bouton(p, 'Marquer traitée').click();
    await p.getByText(/Réponds d'abord/).waitFor({ state: 'hidden' });
    verifier('retraits : statut enregistré', p.base.tables.demandes_retrait[0].statut === 'traitee' && p.base.tables.demandes_retrait[1].statut === 'en_attente', '');
  },
  async 'Modération sans la table des retraits'(b) {
    const p = await ouvrir(b, { connecte: true });
    await base(p, { demandes_retrait: () => ({ erreur: 'Could not find the table', code: 'PGRST205' }) });
    await p.goto(`${U}/admin`);
    await voir(p, 'admin avant la migration : le reste marche', 'Contestations');
    verifier('admin avant la migration : pas d\'erreur', !/erreur est survenue|Demandes de retrait/.test(await texte(p)), '');
  },
  async 'télécharger mes données'(b) {
    const p = await ouvrir(b, { connecte: true });
    let absente = true;
    await base(p, { mes_donnees: () => (absente ? { erreur: 'Could not find the function', code: 'PGRST202' } : undefined) });
    await p.goto(`${U}/reglages`);
    await p.getByText('Télécharger mes données').click();
    await voir(p, 'mes données, avant la migration : le dit', /Le téléchargement n'est pas encore ouvert/);
    absente = false;
    const [f] = await Promise.all([p.waitForEvent('download'), p.getByText('Télécharger mes données').click()]);
    const contenu = require('fs').readFileSync(await f.path(), 'utf8');
    verifier('mes données : un fichier JSON daté et lisible', /^mes-donnees-avise-\d{4}-\d\d-\d\d\.json$/.test(f.suggestedFilename()) && contenu.includes('\n  ') && JSON.parse(contenu).compte.courriel === 'demo@example.com', contenu.slice(0, 200));
    await voir(p, 'mes données : confirmation', /Fichier enregistré/);
    await photo(p, 'moi-donnees');
  },
  async 'nouvelle fiche : un prénom seul ne suffit pas'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.goto(`${U}/noter?nom=Dominique`);
    await voir(p, 'prénom seul : dit pourquoi', /Beaucoup de gens portent ce prénom/);
    await p.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
    if (await p.getByRole('button', { name: /^Choisir/ }).count()) { // la ville, si aucune n'est retenue
      await p.getByRole('button', { name: /^Choisir/ }).last().click(); await p.getByRole('textbox').last().fill('Montr'); await p.getByText('Montréal').last().click();
    }
    await photo(p, 'noter-prenom-seul');
    verifier('prénom seul : arrêté', await bouton(p, 'Continuer').isDisabled(), '');
    // Écrit touche par touche : un défilement ne doit pas enlever le champ des mains (ancien défaut du web).
    await p.getByLabel('Instagram').pressSequentially('dominique.test', { delay: 40 });
    verifier('écrire un @ après avoir coché une case : rien n\'est perdu', await p.getByLabel('Instagram').inputValue() === 'dominique.test', '');
    verifier('prénom et @ : accepté', await bouton(p, 'Continuer').isEnabled(), '');
    await p.getByLabel('Instagram').fill('');
    await p.getByRole('checkbox', { name: "C'est le nom d'un commerce" }).click();
    await bouton(p, 'Continuer').click();
    await voir(p, 'commerce à un mot : seulement proprio ou service', 'Un commerce se note comme proprio ou pour son travail.');
    verifier('commerce : coloc fermé, service ouvert', await p.getByRole('radio', { name: /^Coloc/ }).isDisabled() && await p.getByRole('radio', { name: /^Service/ }).isEnabled(), '');
    await photo(p, 'noter-commerce');
  },
  async 'année, avis utiles, note basse sans texte'(b) {
    const p = await ouvrir(b, { connecte: true });
    await p.clock.setFixedTime(new Date());
    const annee = new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear();
    await p.clock.setFixedTime(new Date(`${annee}-12-20T17:00:00Z`));
    const modele = p.base.tables.avis[0];
    ['v1', 'v2', 'v3', 'v4'].forEach((v, i) => p.base.tables.avis.push({ ...modele, id: `4${i}`, fiche_id: 'f3', author_id: v, note: 4, role: i < 3 ? 'coloc' : 'vendeur',
      qualites: i < 3 ? ['propre'] : [], created_at: `${annee}-0${i + 1}-10T12:00:00Z`, visible_le: `${annee}-0${i + 1}-10T12:00:00Z` }));
    p.base.tables.avis.push({ ...modele, id: '49', fiche_id: 'f3', author_id: 'v5', note: 1, created_at: `${annee - 1}-06-10T12:00:00Z`, visible_le: `${annee - 1}-06-10T12:00:00Z` });
    await p.goto(`${U}/moi`);
    await p.getByLabel('Tes avis ont été trouvés utiles 3 fois', { exact: true }).waitFor({ timeout: 6000 }).then(() => verifier('Moi : les avis trouvés utiles', true), () => verifier('Moi : les avis trouvés utiles', false, 'le nombre manque'));
    await voir(p, 'Moi en décembre : ton année', `Ton année ${annee}`);
    await photo(p, 'moi-annee');
    await p.getByText(`Ton année ${annee}`).click();
    await voir(p, 'année : la carte', `Mon année ${annee}`);
    await voir(p, 'année : le rôle le plus noté, sans l\'an passé', /^Coloc, 3 avis$/);
    await photo(p, 'story-annee');
    await p.clock.setFixedTime(new Date(`${annee}-06-20T17:00:00Z`));
    await p.goto(`${U}/moi`); await voir(p, 'Moi en juin', 'Carte story');
    verifier('Moi en juin : pas de bilan', !(await texte(p)).includes('Ton année'), '');
    await p.clock.setFixedTime(new Date());
    await p.goto(`${U}/noter?fiche=f1&role=vendeur`);
    await p.getByRole('slider').or(p.getByLabel('1 étoile', { exact: true })).first().focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600);
    await bouton(p, 'Continuer').click();
    await voir(p, 'note basse sans texte : invite aux faits', /Donne des faits/);
    await p.getByLabel("Ce qui s'est passé").fill('Le vélo ne freinait plus.');
    await p.getByText(/Dis ce qui s'est passé/).waitFor({ state: 'hidden' });
    verifier('note basse avec texte : plus d\'invitation, publication ouverte', await bouton(p, 'Publier mon avis').isEnabled(), '');
  },
  async 'pannes : Fiche, Moi, Modération, Story'(b) {
    await Promise.all([['/fiche/f3', 'avis'], ['/moi', 'avis'], ['/admin', 'signalements'], ['/story?fiche=f3', 'fiches']].map(async ([chemin, table]) => {
      const p = await ouvrir(b, { connecte: true });
      let coupe = true;
      await base(p, { [table]: () => (coupe ? 'panne' : undefined) });
      await p.goto(U + chemin);
      await voir(p, `${chemin} en panne : le dit`, 'Impossible de joindre Avisé', 14000);
      if (chemin === '/moi') await photo(p, 'moi-panne');
      const t = await texte(p);
      verifier(`${chemin} en panne : rien de faux`, !/n'as encore noté personne|Tout est traité|Pas encore d'avis/.test(t), t.slice(0, 300));
      coupe = false;
      await bouton(p, 'Réessayer').click();
      await p.getByText('Impossible de joindre Avisé').waitFor({ state: 'hidden', timeout: 6000 }).then(() => verifier(`${chemin} : reprend`, true), () => verifier(`${chemin} : reprend`, false, 'erreur toujours là'));
    }));
  },
};

(async () => {
  const srv = await servir(PORT), b = await lancerNavigateur();
  const file = Object.entries(PARCOURS);
  const travailler = async () => { for (let x; (x = file.shift());) {
    const pages = [];
    await enCours.run(pages, () => x[1](b)).catch(async (e) => {
      const p = pages.at(-1);
      const ou = p ? `\n  écran : ${p.url()} ${(await texte(p).catch(() => '(illisible)')).slice(0, 300) || '(vide)'}\n  journal : ${p.journal.join(' | ').slice(0, 400) || 'vide'}` : '';
      verifier(x[0], false, e.message.slice(0, 400) + ou);
    });
    // Fermées au fur et à mesure : accumulées, elles étouffent la machine (WebKit mettait plus de 30 s à montrer /legal).
    for (const p of pages) await p.context().close().catch(() => {});
  } };
  await Promise.all([1, 2, 3, 4].map(travailler)); // quatre parcours à la fois
  await b.close(); srv.close();
  const erreurs = journal.filter((l) => l.startsWith('ERR')); // les « console » sont les pannes et refus voulus
  for (const [ok, nom, detail] of resultats) console.log(ok ? 'ok   ' : 'ÉCHEC', nom, detail);
  console.log(erreurs.join('\n'));
  const rates = resultats.filter((x) => !x[0]).length + erreurs.length;
  console.log(rates ? `${rates} problème(s).` : `${resultats.length} vérifications passent.`);
  process.exitCode = rates ? 1 : 0;
})();
