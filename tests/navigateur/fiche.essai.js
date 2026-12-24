// Chercher, lire une fiche avec et sans compte, agir sur un avis.
const { assert, preparer, bouton, champ, voir, nePasVoir, allerA } = require('./outils');
const { essai } = preparer();

const options = (page, rang = 0) => page.getByRole('button', { name: /^Options/ }).filter({ visible: true }).nth(rang);

essai('chercher avec un compte : par nom, par @, et personne', { connecte: true }, async (page) => {
  await page.goto('/chercher');
  await champ(page, 'Nom ou @').fill('sacha');
  await bouton(page, 'Sacha Fictif, 1 avis').waitFor();
  await champ(page, 'Nom ou @').fill('@noa.inv');
  await bouton(page, 'Noa Inventé, 12 avis').waitFor();
  await champ(page, 'Nom ou @').fill('https://www.instagram.com/camille.exemple/');
  await bouton(page, 'Camille Exemple, 3 avis').click();
  await allerA(page, '/fiche/f1');
  await page.goto('/chercher');
  await champ(page, 'Nom ou @').fill('Dominique Imaginaire');
  await voir(page, "Personne à ce nom");
  await bouton(page, 'Noter « Dominique Imaginaire »').click();
  await allerA(page, /^\/noter\?nom=/);
  await voir(page, 'Nouvelle fiche');
});

essai('chercher sans compte : seulement les fiches récupérées', {}, async (page) => {
  await page.goto('/chercher');
  await champ(page, 'Nom ou @').fill('camille');
  await bouton(page, 'Camille Exemple, 3 avis').waitFor();
  await champ(page, 'Nom ou @').fill('sacha');
  await voir(page, "Personne à ce nom");
  await nePasVoir(page, 'Sacha Fictif');
});

essai('une fiche sans compte', {}, async (page) => {
  await page.goto('/fiche/f1');
  await voir(page, 'Cette personne gère elle-même sa fiche.');
  await voir(page, 'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.');
  await page.goto('/fiche/f2'); // pas récupérée
  await voir(page, 'Connecte-toi pour voir cette fiche');
  await nePasVoir(page, 'Sacha Fictif');
});

essai('une fiche avec un compte : la note de chaque rôle', { connecte: true }, async (page) => {
  await page.goto('/fiche/f2');
  await voir(page, 'Fiche créée par un membre');
  await page.goto('/fiche/f1');
  const role = (nom) => page.getByRole('tab', { name: nom });
  await role('Vente : 4,5 sur 5, 1 avis. Voir le détail').waitFor();
  await role('Coloc : 4,5 sur 5, 2 avis. Voir le détail').click();
  await voir(page, /^2 avis en coloc\. On dit souvent : /);
  await nePasVoir(page, 'Vélo conforme à l’annonce, remise à l’heure.');
  await bouton(page, 'Noter Camille en coloc').waitFor();
  await role('Tous les rôles').click();
  await voir(page, 'Vélo conforme à l’annonce, remise à l’heure.');
});

essai('une fiche qui n’existe pas', { connecte: true }, async (page) => {
  for (const id of ['00000000-0000-4000-8000-000000000999', 'nimporte-quoi']) {
    await page.goto(`/fiche/${id}`);
    await voir(page, 'Fiche introuvable');
  }
});

essai('signaler un avis, puis bloquer son auteur', { connecte: 'a1' }, async (page) => {
  await page.goto('/fiche/f1');
  await voir(page, 'Range bien la cuisine, un peu de bruit le vendredi.');
  await options(page, 2).click();
  await bouton(page, 'Signaler').click();
  await page.getByRole('radio', { name: 'Faux ou mensonger' }).click();
  await bouton(page, /^Envoyer/).click();
  await voir(page, /Merci, c'est transmis/);
  assert.equal(page.base.tables.signalements.at(-1).motif, 'faux');
  await page.reload();
  await options(page, 2).click();
  await bouton(page, 'Bloquer sam_test').click();
  await bouton(page, 'Bloquer').click();
  await voir(page, 'Compte bloqué. Tu ne verras plus ses avis.');
  await nePasVoir(page, 'Range bien la cuisine, un peu de bruit le vendredi.');
});

essai('la personne répond à un avis et en conteste un', { connecte: 'x' }, async (page) => {
  await page.goto('/fiche/f1');
  await options(page, 1).click();
  await bouton(page, 'Répondre').click();
  await champ(page, 'Réponse').fill('Merci Marie, à bientôt.');
  await bouton(page, 'Publier la réponse').click();
  await voir(page, 'Réponse publiée.');
  await voir(page, 'Merci Marie, à bientôt.');
  await options(page, 1).click();
  await bouton(page, /^Contester cet avis/).click();
  await page.getByRole('radiogroup', { name: 'Motif' }).getByRole('radio').first().click();
  await bouton(page, 'Envoyer la demande').click();
  await voir(page, /Demande envoyée/);
  assert.equal(page.base.tables.signalements.at(-1).conteste, true);
});

essai('récupérer sa fiche : le code apparaît, puis reste dans Moi', { connecte: 'a1' }, async (page) => {
  await page.goto('/fiche/f2');
  await bouton(page, /^C'est toi \?/).click();
  await champ(page, 'Ton Instagram').fill('sacha.fictif');
  await bouton(page, 'Recevoir mon code').click();
  await voir(page, /^[A-Z0-9]{6,}$/);
  const { code } = page.base.tables.claims.at(-1);
  await voir(page, code);
  await page.goto('/moi');
  await voir(page, 'Demande pour Sacha Fictif');
  await voir(page, new RegExp(code));
});
