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
  await voir(page, /SOS violence conjugale|Violences faites aux femmes/);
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

for (const [ou, contexte, present, absent] of [
  ['en France', { timezoneId: 'Europe/Paris', locale: 'fr-FR' }, ['3114', '112'], ['911']],
  ['au Canada', { timezoneId: 'America/Toronto', locale: 'fr-CA' }, ['911', '988'], ['3114']],
  ['ailleurs', { timezoneId: 'Europe/Brussels', locale: 'fr-BE' }, ['112', '911', 'En France', 'Au Canada'], []],
]) {
  essai(`en danger ${ou} : les bons numéros d’aide`, { contexte }, async (page) => {
    await page.goto('/retrait');
    await page.getByRole('radio', { name: 'Elle me met en danger' }).click();
    for (const n of present) await page.getByText(n, { exact: true }).waitFor();
    for (const n of absent) assert.equal(await page.getByText(n, { exact: true }).count(), 0, n);
    if (ou === 'en France') { await bouton(page, 'Je suis au Canada').click(); await page.getByText('911', { exact: true }).waitFor(); }
  });
}

essai('télécharger ses données', { connecte: true }, async (page) => {
  await page.goto('/reglages');
  await voir(page, 'Télécharger mes données');
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByText('Télécharger mes données').click()]);
  assert.match(fichier.suggestedFilename(), /^mes-donnees-avise-\d{4}-\d\d-\d\d\.json$/);
  assert.equal(JSON.parse(readFileSync(await fichier.path(), 'utf8')).compte.courriel, 'demo@example.com');
  await voir(page, /Fichier enregistré/);
});

essai('donner son avis sur Avisé : la Modération le lit, une seule fois', { connecte: true }, async (page) => {
  await page.goto('/reglages');
  await page.getByText('Donner mon avis sur Avisé').click();
  await champ(page, "Qu'est-ce qui t'a gêné, ou plu ?").fill('Le bouton est trop bas.\nLe reste est clair.');
  await bouton(page, 'Envoyer').dblclick();
  await voir(page, "Merci, c'est envoyé.");
  await page.goto('/admin');
  await voir(page, /Le bouton est trop bas\./);
  assert.equal(await page.getByText(/Le bouton est trop bas\./).count(), 1);
  await bouton(page, 'Marquer lu').click();
  await voir(page, 'Tout est lu.');
  await bouton(page, 'Afficher les retours lus (1)').click();
  await voir(page, /Le bouton est trop bas\./);
});
