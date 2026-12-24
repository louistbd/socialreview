// Des amis en France : heure de Paris, appareil en français de France ou en anglais.
const { assert, preparer, bouton, voir, nePasVoir } = require('./outils');
const { essai } = preparer();
const PARIS = { timezoneId: 'Europe/Paris', locale: 'fr-FR' };

essai('en France : la ville proposée est Paris pour une nouvelle fiche, et le top est ouvert à tous', { connecte: true, contexte: PARIS }, async (page) => {
  await page.goto('/top');
  await bouton(page, 'Ville : partout. Changer de ville').waitFor();
  await voir(page, 'Noa Inventé'); // à Montréal : personne n'est caché par une ville choisie d'avance
  await page.goto('/noter?nom=Dominique Imaginaire');
  await bouton(page, /Paris/).first().waitFor();
});

essai('en France : les numéros d’urgence sont français', { contexte: PARIS }, async (page) => {
  await page.goto('/retrait');
  await page.getByRole('radio', { name: 'Elle me met en danger' }).click();
  await voir(page, '112');
  await voir(page, '3919');
  await nePasVoir(page, '911');
});

essai('appareil en anglais à Paris : tout reste en français', { connecte: true, contexte: { ...PARIS, locale: 'en-US' } }, async (page) => {
  await page.clock.setFixedTime(new Date('2026-12-31T23:30:00Z')); // déjà janvier à Paris, encore décembre pour la base
  await page.goto('/top');
  await voir(page, 'Noa Inventé'); // le top ne repart pas de zéro au changement de mois
  await page.goto('/moi');
  await voir(page, 'Mes avis');
  const texte = await page.locator('body').innerText();
  assert.doesNotMatch(texte, /\b(ago|yesterday|December|January|days?)\b/);
});
