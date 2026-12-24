// L'écran Moi et l'écran Modération.
const { assert, preparer, bouton, voir, nePasVoir, allerA } = require('./outils');
const { essai } = preparer();

essai('Moi : ma fiche, le top, mes avis', { connecte: true }, async (page) => {
  await page.goto('/moi');
  await voir(page, 'Alex Démo');
  await voir(page, 'Déménagement rapide et soigné.');
  await voir(page, 'On te montre dans le top et les suggestions ?');
  await bouton(page, 'Oui, mets-moi dans le top').click();
  await nePasVoir(page, 'On te montre dans le top et les suggestions ?');
  // Le même choix se change dans Réglages, et il tient.
  await bouton(page, 'Réglages').click();
  const top = page.getByRole('switch', { name: 'Apparaître dans le top et les suggestions' });
  await top.waitFor();
  assert.ok(await top.isChecked());
  await Promise.all([page.waitForResponse(/rest\/v1\//), top.click()]);
  await page.reload();
  await top.waitFor();
  assert.equal(await top.isChecked(), false);
  await page.goto('/moi');

  await bouton(page, 'Supprimer').click();
  await bouton(page, "Supprimer l'avis").click();
  await voir(page, 'Avis supprimé.');
  await voir(page, "Tu n'as encore noté personne");
  assert.equal(page.base.tables.avis.some((a) => a.id === '9'), false);
});

essai('Moi : supprimer son compte efface tout', { connecte: 'x' }, async (page) => {
  await page.goto('/moi');
  await voir(page, 'Camille Exemple');
  await bouton(page, 'Réglages').click();
  await bouton(page, 'Supprimer mon compte').click();
  await voir(page, 'Supprimer ton compte ?');
  await bouton(page, 'Supprimer mon compte').last().click();
  await allerA(page, '/');
  assert.equal(page.base.tables.profiles.some((p) => p.id === 'x'), false);
  assert.equal(page.base.tables.fiches.some((f) => f.id === 'f1'), false);
  await page.goto('/moi');
  await bouton(page, 'Créer un compte').waitFor();
});

essai('Modération : fermée à ceux qui ne sont pas admin', { connecte: 'a1' }, async (page) => {
  await page.goto('/admin');
  await allerA(page, '/');
  await nePasVoir(page, 'Contestations');
});

essai('Modération : traiter toute la file', { connecte: true }, async (page) => {
  const confirmer = async (nom, rang = 0) => {
    await bouton(page, nom).nth(rang).click();
    await voir(page, `${nom} ?`);
    await Promise.all([page.waitForResponse(/rest\/v1\/rpc/), bouton(page, nom).last().click()]);
  };
  await page.goto('/reglages');
  await bouton(page, /^Modération/).click();
  await allerA(page, '/admin');
  await voir(page, '5 demandes à traiter');
  await voir(page, 'camille_test conteste un avis sur sa fiche');
  await confirmer("Garder l'avis");
  await voir(page, '4 demandes à traiter');
  await confirmer("Supprimer l'avis");
  await voir(page, '3 demandes à traiter');
  assert.equal(page.base.tables.avis.some((a) => a.id === '3'), false);
  await confirmer('Rejeter');
  await voir(page, '2 demandes à traiter');
  await confirmer('Relier');
  await voir(page, '1 demande à traiter');
  assert.equal(page.base.tables.fiches.find((f) => f.id === 'f2').insta, 'sacha.fictif');
  await confirmer('Refuser');
  await voir(page, 'Tout est traité.');
  await bouton(page, 'Afficher').click();
  await voir(page, '« Vélo conforme à l’annonce, remise à l’heure. »');
});

essai('Modération : expulser un compte masque ses avis', { connecte: true }, async (page, nouvellePage) => {
  await page.goto('/admin');
  await bouton(page, 'Expulser sam_test').click();
  await voir(page, /Tous ses avis seront masqués/);
  await Promise.all([page.waitForResponse(/rpc\/expulser/), bouton(page, 'Expulser sam_test').last().click()]);
  const visiteur = await nouvellePage({ base: page.base });
  await visiteur.goto('/fiche/f1');
  await voir(visiteur, 'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.');
  await nePasVoir(visiteur, 'Range bien la cuisine, un peu de bruit le vendredi.');
  await visiteur.context().close();
});
