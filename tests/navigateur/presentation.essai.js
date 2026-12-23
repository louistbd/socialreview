// La présentation : elle s'ouvre une seule fois, à la première visite de l'accueil, et jamais par-dessus un lien reçu.
const { allerA, assert, bouton, champ, chemin, donnerNote, nePasVoir, preparer, voir } = require('./outils');
const { essai } = preparer();
const NEUF = { presentation: true };

essai('première visite : on note, la moyenne bouge, le podium suit, puis on crée son compte', NEUF, async (page) => {
  await page.goto('/');
  await allerA(page, '/bienvenue');
  await voir(page, /^Ton coloc, tu lui mets combien/);
  await donnerNote(page, 0.5);
  await voir(page, /La vaisselle date de septembre/);
  await donnerNote(page, 5);
  await voir(page, /Je ne déménage plus/);
  await bouton(page, 'Valider ma note').click();
  await voir(page, 'Coloc, 3 avis');
  await voir(page, '4,5'); // (4 + 4,5 + 5) / 3
  await bouton(page, 'Suite').click();
  // Bien noté, Sacha est 2e ; l'ordre du podium vient de la note qu'on a donnée.
  await page.getByRole('img', { name: /1, Aïcha ; 2, Sacha ; 3, Lina/ }).waitFor();
  await bouton(page, 'Suite').click();
  await champ(page, 'Ton prénom').fill('Dominique');
  await voir(page, /contester l'avis ou faire retirer ta fiche/);
  await bouton(page, 'Créer mon compte').click();
  await allerA(page, /^\/connexion\?mode=inscription/);
  await voir(page, 'Crée ton compte');
  assert.equal(page.base.tables.fiches.some((f) => f.nom === 'Dominique'), false, 'le prénom essayé ne crée rien');
});

essai('une mauvaise note fait descendre Sacha du podium', NEUF, async (page) => {
  await page.goto('/bienvenue');
  await donnerNote(page, 1);
  await bouton(page, 'Valider ma note').click();
  await bouton(page, 'Suite').click();
  await page.getByRole('img', { name: /1, Aïcha ; 2, Lina ; 3, Sacha/ }).waitFor();
});

essai('« Passer » mène aux règles, puis l’accueil ne la rouvre plus', NEUF, async (page) => {
  await page.goto('/');
  await bouton(page, 'Passer').click();
  await voir(page, /^Et toi, tu as quelle tête/);
  await bouton(page, "Regarder d'abord").click();
  await voir(page, /^Avant d'emménager/);
  await page.reload();
  await voir(page, /^Avant d'emménager/);
  assert.equal(chemin(page), '/');
  await bouton(page, 'Revoir comment ça marche').click();
  await voir(page, /^Ton coloc, tu lui mets combien/);
});

essai('la flèche de retour du navigateur sort de la présentation, sans la rouvrir', NEUF, async (page) => {
  await page.goto('/');
  await voir(page, /^Ton coloc, tu lui mets combien/);
  await page.goBack();
  await voir(page, /^Avant d'emménager/);
  await nePasVoir(page, /^Ton coloc, tu lui mets combien/);
});

essai('un lien reçu s’ouvre directement, sans présentation', NEUF, async (page) => {
  await page.goto('/fiche/f1');
  await voir(page, 'Camille Exemple');
  await page.waitForTimeout(600);
  assert.equal(chemin(page), '/fiche/f1');
  // En revenant à l'accueil, là oui : c'est la première fois qu'on le voit.
  await bouton(page, 'Retour').click();
  await allerA(page, '/bienvenue');
});
