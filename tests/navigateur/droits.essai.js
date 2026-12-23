// Les droits des personnes : faire retirer une fiche sans compte, traiter la demande, télécharger ses données.
const { assert, preparer, bouton, champ, voir } = require('./outils');
const { essai } = preparer();
const { readFileSync } = require('node:fs');

essai('demander un retrait sans compte', {}, async (page) => {
  await page.goto('/retrait');
  await page.getByRole('radio', { name: 'Je ne veux pas de fiche' }).click();
  await champ(page, 'Nom sur la fiche').fill('Sacha Fictif');
  await champ(page, 'Ton courriel').fill('sacha@example.com');
  await bouton(page, 'Envoyer ma demande').click();
  await voir(page, 'Demande envoyée');
});

essai('une adresse refusée par la base se dit clairement', {}, async (page) => {
  await page.goto('/retrait');
  await page.getByRole('radio', { name: 'Ce qui est dit est faux' }).click();
  await champ(page, 'Nom sur la fiche').fill('Sacha Fictif');
  await champ(page, 'Ton courriel').fill('sacha@example.c');
  await bouton(page, 'Envoyer ma demande').click();
  await voir(page, /Ce courriel ne semble pas valide/);
});

essai('envoyer une demande, la retrouver en tête de la Modération et la traiter', { connecte: true }, async (page) => {
  await page.goto('/retrait?fiche=f2');
  await page.getByRole('radio', { name: 'Elle me met en danger' }).click();
  await voir(page, /SOS violence conjugale|Violences Femmes Info/);
  await champ(page, '@Instagram').fill('camille.exemple');
  await bouton(page, 'Envoyer ma demande').click(); // le courriel du compte est déjà rempli
  await voir(page, /Ton courriel : demo@example\.com/);
  await page.goto('/admin');
  await voir(page, 'Demandes de retrait');
  await bouton(page, 'Chercher la fiche').click();
  await voir(page, 'Voir la fiche de Camille Exemple');
  await bouton(page, 'Marquer traitée').click();
  await voir(page, /Réponds d'abord à demo@example\.com/);
  await page.getByRole('dialog').getByRole('button', { name: 'Marquer traitée' }).click();
  await page.getByText('Demandes de retrait').waitFor({ state: 'hidden' });
});

essai('télécharger ses données', { connecte: true }, async (page) => {
  await page.goto('/moi');
  await voir(page, 'Télécharger mes données');
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByText('Télécharger mes données').click()]);
  assert.match(fichier.suggestedFilename(), /^mes-donnees-avise-\d{4}-\d\d-\d\d\.json$/);
  assert.equal(JSON.parse(readFileSync(await fichier.path(), 'utf8')).compte.courriel, 'demo@example.com');
  await voir(page, /Fichier enregistré/);
});
