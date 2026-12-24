// Créer un compte, se connecter, mot de passe oublié.
const { assert, preparer, bouton, champ, voir, allerA, chemin } = require('./outils');
const { essai } = preparer();

const remplir = async (page, { courriel, mdp, pseudo, cases = true }) => {
  await champ(page, 'Courriel').fill(courriel);
  await champ(page, 'Mot de passe').fill(mdp);
  if (pseudo === undefined) return;
  await champ(page, 'Pseudo').fill(pseudo);
  if (!cases) return;
  await page.getByRole('checkbox', { name: "J'ai 18 ans ou plus" }).click();
  // À gauche : le reste de la ligne contient les liens vers la charte et les conditions.
  await page.getByRole('checkbox', { name: /J'ai lu et j'accepte/ }).click({ position: { x: 10, y: 20 } });
};
const seConnecter = async (page, courriel, mdp) => {
  await remplir(page, { courriel, mdp });
  await bouton(page, 'Se connecter').click();
};

essai('créer un compte, puis retrouver son pseudo dans Moi', {}, async (page) => {
  await page.goto('/moi');
  await bouton(page, 'Créer un compte').click();
  await allerA(page, '/connexion');
  await remplir(page, { courriel: 'nouvelle@example.com', mdp: 'secret12', pseudo: 'nouvelle_test' });
  await bouton(page, 'Créer mon compte').click();
  await allerA(page, '/moi');
  await voir(page, 'nouvelle_test');
  await voir(page, "Tu n'as encore noté personne");
  assert.equal(await page.getByText('Modération', { exact: true }).count(), 0);
});

essai('créer un compte : les deux cases sont obligatoires', {}, async (page) => {
  await page.goto('/connexion?mode=inscription');
  await remplir(page, { courriel: 'nouvelle@example.com', mdp: 'secret12', pseudo: 'nouvelle_test', cases: false });
  await voir(page, "Il manque la confirmation de tes 18 ans, l'accord avec la charte et les conditions.");
  assert.ok(await bouton(page, 'Créer mon compte').isDisabled());
});

essai('créer un compte : courriel ou pseudo déjà pris', {}, async (page) => {
  await page.goto('/connexion?mode=inscription');
  await remplir(page, { courriel: 'demo@example.com', mdp: 'secret12', pseudo: 'MARIE_TEST' });
  await bouton(page, 'Créer mon compte').click();
  await voir(page, 'Un compte existe déjà avec ce courriel.');
  await champ(page, 'Courriel').fill('autre@example.com');
  await bouton(page, 'Créer mon compte').click();
  await voir(page, /le pseudo est déjà pris ou refusé/);
});

essai('créer un compte quand le courriel doit être confirmé', { confirmerCourriel: true }, async (page) => {
  await page.goto('/connexion?mode=inscription');
  await remplir(page, { courriel: 'nouvelle@example.com', mdp: 'secret12', pseudo: 'nouvelle_test' });
  await bouton(page, 'Créer mon compte').click();
  await voir(page, 'Compte créé. Ouvre le lien reçu par courriel, puis connecte-toi.');
});

essai('confirmer son courriel : on se connecte, puis on reprend la note', {}, async (page) => {
  await page.goto('/connexion?mode=connexion&suite=%2Fnoter%3Ffiche%3Df1#access_token=e30.e30.x&refresh_token=r&type=signup');
  await voir(page, 'Courriel confirmé. Connecte-toi pour continuer.');
  await page.waitForURL((u) => !u.href.includes('access_token'));
  await seConnecter(page, 'demo@example.com', 'motdepasse');
  await allerA(page, /^\/noter\?fiche=f1/);
  await voir(page, /^Tu as connu .+ comment/);
});

essai('se connecter, rester connecté après un rechargement, se déconnecter', {}, async (page) => {
  await page.goto('/connexion');
  await seConnecter(page, 'demo@example.com', 'mauvais-mdp');
  await voir(page, 'Courriel ou mot de passe incorrect.');
  await champ(page, 'Mot de passe').fill('motdepasse');
  await bouton(page, 'Se connecter').click();
  await allerA(page, '/');
  await page.goto('/moi');
  await voir(page, 'alex_demo');
  await page.reload();
  await voir(page, 'alex_demo');
  await bouton(page, 'Réglages').click();
  await allerA(page, '/reglages');
  await bouton(page, 'Se déconnecter').click();
  await allerA(page, '/');
  await page.goto('/moi');
  await bouton(page, 'Créer un compte').waitFor();
});

essai('toucher « Noter » sans compte : on reprend la note après la connexion', {}, async (page) => {
  await page.goto('/fiche/f1');
  await bouton(page, 'Noter Camille').click();
  await allerA(page, '/connexion');
  await page.getByRole('tab', { name: 'Se connecter' }).click();
  await seConnecter(page, 'demo@example.com', 'motdepasse');
  await allerA(page, /^\/noter\?fiche=f1/);
  await voir(page, /^Tu as connu .+ comment/);
});

essai('mot de passe oublié : du lien reçu au nouveau mot de passe', {}, async (page) => {
  await page.goto('/connexion');
  await bouton(page, 'Mot de passe oublié ?').click();
  await voir(page, /Écris ton courriel au-dessus/);
  await champ(page, 'Courriel').fill('inconnu@example.com');
  await bouton(page, 'Mot de passe oublié ?').click();
  await voir(page, /Si un compte existe avec ce courriel/); // la même réponse, compte ou pas
  assert.equal(page.base.courriels.length, 0);
  await champ(page, 'Courriel').fill('demo@example.com');
  await Promise.all([page.waitForResponse(/recover/), bouton(page, 'Mot de passe oublié ?').click()]);
  await voir(page, /Si un compte existe avec ce courriel/);

  await page.goto(page.base.courriels[0].lien);
  await voir(page, 'Choisis un nouveau mot de passe');
  // Les jetons du lien ne restent ni dans l'adresse ni dans l'historique.
  await page.waitForURL((u) => !u.href.includes('access_token'));
  await champ(page, 'Nouveau mot de passe').fill('motdepasse');
  await bouton(page, 'Enregistrer').click();
  await voir(page, "C'est déjà ton mot de passe actuel. Choisis-en un autre.");
  await champ(page, 'Nouveau mot de passe').fill('tout-nouveau');
  await bouton(page, 'Enregistrer').click();
  await allerA(page, '/moi');
  await bouton(page, 'Réglages').click();
  await bouton(page, 'Se déconnecter').click();
  await allerA(page, '/');
  await page.goto('/connexion');
  await seConnecter(page, 'demo@example.com', 'tout-nouveau');
  await allerA(page, '/');
});

essai('mot de passe oublié : un lien expiré le dit et ramène à la connexion', {}, async (page) => {
  await page.goto('/nouveau-mot-de-passe#error=access_denied&error_code=otp_expired');
  await voir(page, 'Ce lien ne marche plus');
  await bouton(page, 'Aller à la connexion').click();
  await allerA(page, '/connexion');
  assert.equal(chemin(page), '/connexion');
});

essai('mot de passe oublié : le compte ouvert doit être celui affiché', {}, async (page) => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const faux = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'x', email: 'toi@example.com', exp: 1 })}.c2lnbmF0dXJl`;
  await page.goto(`/nouveau-mot-de-passe#access_token=${faux}&refresh_token=r-a1&type=recovery`);
  await voir(page, 'toi@example.com');
  await champ(page, 'Nouveau mot de passe').fill('motdepasse-neuf');
  await bouton(page, 'Enregistrer').click();
  await voir(page, 'Ce lien ne marche plus');
  assert.equal(await page.evaluate(() => localStorage.getItem('sb-exemple-auth-token')), null, 'personne n\'est connecté');
});

essai('textes légaux : jamais un trou à remplir, on sait à qui écrire', {}, async (page) => {
  for (const adresse of ['/legal', '/conditions']) {
    await page.goto(adresse);
    await voir(page, /la personne qui t'a envoyé le lien/);
    assert.equal(await page.getByText(/REMPLIR/).count(), 0, adresse);
  }
});
