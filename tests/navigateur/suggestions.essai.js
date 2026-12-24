// Des gens à découvrir et le top en direct : on n'attend ni la fin du mois, ni de savoir qui chercher.
const { allerA, assert, avancer, bouton, choisirRole, donnerNote, nePasVoir, preparer, voir } = require('./outils');
const { essai } = preparer();
const cartes = (page) => page.getByLabel('Des gens à noter').filter({ visible: true });
const noms = async (page) => (await page.getByRole('button', { name: /^(Camille|Noa|Charlie|Maxime|Sacha|Alex) .+avis$/ }).filter({ visible: true }).allInnerTexts()).map((t) => t.split('\n').find((l) => l.includes(' ')));

essai('« Tu les connais ? » : on touche Noter, et la personne notée n’est plus proposée', { connecte: true }, async (page) => {
  await page.goto('/');
  await voir(page, 'Avis à lire');
  await voir(page, 'Tu les connais ?');
  await cartes(page).getByRole('button', { name: 'Noter Camille Exemple' }).click();
  await allerA(page, /^\/noter\?fiche=f1/);
  await choisirRole(page, 'Coloc');
  await donnerNote(page, 4);
  await avancer(page);
  await avancer(page, 'Publier mon avis');
  await voir(page, "C'est en ligne, merci");
  await page.goto('/');
  await cartes(page).getByRole('button', { name: 'Noter Noa Inventé' }).waitFor();
  assert.equal(await cartes(page).getByRole('button', { name: 'Noter Camille Exemple' }).count(), 0);
});

essai('Chercher propose des gens, mais jamais soi ni quelqu’un qui n’a pas dit oui', { connecte: true }, async (page) => {
  await page.goto('/chercher');
  await voir(page, 'Suggestions');
  await voir(page, 'Noa Inventé');
  assert.deepEqual((await noms(page)).sort(), ['Camille Exemple', 'Charlie Modèle', 'Maxime Fictive', 'Noa Inventé']); // ni Alex (moi), ni Sacha
  await bouton(page, /^Noa Inventé/).click();
  await allerA(page, '/fiche/f4');
});

essai('personne à proposer : Chercher montre les rôles, qui mènent au top, avec un exemple marqué', { connecte: true, vide: true }, async (page) => {
  await page.route(/\/fiches\?.*dans_le_top=eq/, (r) => r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/chercher');
  await voir(page, 'Les mieux notés par rôle');
  await nePasVoir(page, 'Suggestions');
  await bouton(page, /^Proprio\. /).click();
  await allerA(page, /^\/top\?role=proprio/);
  await voir(page, 'Place à prendre');
  await voir(page, 'Dominique'); // l'exemple de ce rôle
  await page.getByText('Exemple', { exact: true }).filter({ visible: true }).waitFor(); // jamais un faux avis sans son étiquette
});

essai('le top en direct : dès 2 avis, partout, puis dans une ville et retour', {}, async (page) => {
  await page.goto('/top');
  await voir(page, 'Camille Exemple'); // 2 avis seulement
  await voir(page, "Mis à jour à chaque avis. Le nombre d'avis compte aussi.");
  await bouton(page, 'Ville : partout. Changer de ville').click();
  await page.locator('input[aria-label="Ville"]').filter({ visible: true }).fill('Laval');
  await bouton(page, /^Laval/).click();
  await voir(page, 'Place à prendre');
  await bouton(page, 'Ville : Laval. Changer de ville').click();
  await bouton(page, 'Partout').click();
  await voir(page, 'Camille Exemple');
});

essai('base vide : l’accueil donne par où commencer, et les exemples ne mènent nulle part', { connecte: true, vide: true }, async (page) => {
  page.base.tables.fiches.forEach((f) => { f.dans_le_top = false; });
  await page.goto('/');
  await voir(page, "Exemples d'avis");
  assert.equal(await page.getByText('Exemple', { exact: true }).filter({ visible: true }).count(), 3); // un par avis inventé
  assert.equal(await page.getByRole('link', { name: /^Voir la fiche de/ }).filter({ visible: true }).count(), 0);
  await bouton(page, /^Demander un avis à un ami/).click();
  await voir(page, 'Demande ton premier avis');
  await page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).last().click();
  await nePasVoir(page, 'Demande ton premier avis');
  await bouton(page, 'Vente. Je lui ai acheté un truc').click();
  await allerA(page, /^\/noter\?role=vendeur/);
  await voir(page, "Qui t'a vendu un truc ?");
});

essai('Noter par une tuile : le rôle d’abord, puis le nom, et l’étape du rôle est sautée', { connecte: true }, async (page) => {
  await page.goto('/noter');
  await voir(page, 'Qui veux-tu noter ?');
  const tuile = (nom) => page.getByRole('button', { name: nom }).filter({ visible: true });
  await tuile(/^Proprio\. /).click();
  await voir(page, "Ton proprio, c'est qui ?");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Nom ou @'); // prêt à écrire
  await tuile(/^Proprio\. /).click(); // on s'est trompé : on l'enlève
  await voir(page, 'Qui veux-tu noter ?');
  await tuile(/^Coloc\. /).click();
  await page.locator('input[aria-label="Nom ou @"]').filter({ visible: true }).fill('Camille');
  await bouton(page, 'Noter Camille Exemple').click();
  await voir(page, "Camille en coloc, c'était comment ?");
  await donnerNote(page, 4);
  await avancer(page);
  await avancer(page, 'Publier mon avis');
  await allerA(page, /^\/fiche\/f1/);
  assert.equal(page.base.tables.avis.at(-1).role, 'coloc');
});

essai('« Vus récemment » : la dernière fiche ouverte d’abord, effaçable, sans garder de nom sur l’appareil', { connecte: true }, async (page) => {
  for (const f of ['f2', 'f1']) { await page.goto(`/fiche/${f}`); await voir(page, 'Avis modérés, droit de réponse'); }
  await page.goto('/chercher');
  await voir(page, 'Vus récemment');
  assert.equal((await noms(page))[0], 'Camille Exemple');
  await voir(page, 'Sacha Fictif');
  // Seuls les identifiants sont gardés : le nom est relu, et une fiche qui n'existe plus ne s'affiche pas.
  page.base.tables.fiches.find((f) => f.id === 'f2').nom = 'Sacha Renommé';
  const gardes = await page.evaluate(() => {
    const cle = Object.keys(localStorage).find((k) => k.startsWith('avise.vues.')), avant = localStorage.getItem(cle);
    localStorage.setItem(cle, JSON.stringify(['00000000-0000-4000-8000-00000000dead', ...JSON.parse(avant)]));
    return avant;
  });
  assert.doesNotMatch(gardes, /Sacha|Camille/);
  await page.reload();
  await voir(page, 'Vus récemment');
  await voir(page, 'Sacha Renommé');
  assert.equal((await noms(page))[0], 'Camille Exemple');
  await bouton(page, 'Effacer').click();
  await nePasVoir(page, 'Vus récemment');
  await page.reload();
  await voir(page, 'Suggestions');
  await nePasVoir(page, 'Vus récemment');
});

essai('se déconnecter efface « Vus récemment » de l’appareil', { connecte: true }, async (page) => {
  await page.goto('/fiche/f1');
  await voir(page, 'Avis modérés, droit de réponse');
  const gardees = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('avise.vues.')).length);
  assert.equal(await gardees(), 1);
  await page.goto('/reglages');
  await bouton(page, 'Se déconnecter').click();
  await voir(page, 'Des avis sur les gens, comme sur les restos');
  assert.equal(await gardees(), 0);
});
