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

essai('Chercher sans personne à proposer : on dit quoi écrire', { connecte: true, vide: true }, async (page) => {
  await page.route(/\/fiches\?.*dans_le_top=eq/, (r) => r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/chercher');
  await voir(page, 'Tu cherches qui ?');
  await nePasVoir(page, 'Suggestions');
});

essai('le top en direct : dès 2 avis, partout, puis dans une ville et retour', {}, async (page) => {
  await page.goto('/top');
  await voir(page, 'Camille Exemple'); // 2 avis seulement
  await voir(page, "Mis à jour à chaque avis. Le nombre d'avis compte aussi.");
  await bouton(page, 'Ville : partout. Changer de ville').click();
  await page.locator('input[aria-label="Ville"]').filter({ visible: true }).fill('Laval');
  await bouton(page, /^Laval/).click();
  await voir(page, 'Personne dans le top');
  await bouton(page, 'Ville : Laval. Changer de ville').click();
  await bouton(page, 'Partout').click();
  await voir(page, 'Camille Exemple');
});
