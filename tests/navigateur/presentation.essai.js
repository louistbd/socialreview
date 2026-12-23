// La présentation : elle s'ouvre une seule fois, à la première visite de l'accueil, et jamais par-dessus un lien reçu.
const { allerA, assert, bouton, chemin, donnerNote, nePasVoir, preparer, voir } = require('./outils');
const { essai } = preparer();
const NEUF = { presentation: true };

essai('première visite : on note, la moyenne bouge, le podium suit, puis on crée son compte', NEUF, async (page) => {
  await page.goto('/');
  await allerA(page, '/bienvenue');
  await voir(page, /^Ton coloc, tu lui mets combien/);
  await donnerNote(page, 0.5);
  await voir(page, /La vaisselle date de septembre/);
  await donnerNote(page, 5);
  await voir(page, /Fait sa vaisselle, et la mienne/);
  await bouton(page, 'Valider ma note').click();
  await voir(page, 'Coloc, 3 avis');
  await voir(page, '4,5'); // (4 + 4,5 + 5) / 3
  await bouton(page, 'Suite').click();
  // Bien noté, Sacha est 2e ; l'ordre du podium vient de la note qu'on a donnée.
  await page.getByRole('img', { name: /1, Aïcha ; 2, Sacha ; 3, Lina/ }).waitFor();
  await bouton(page, 'Créer mon compte').click();
  await allerA(page, /^\/connexion\?mode=inscription/);
  await voir(page, 'Crée ton compte');
  // Les règles de l'essai se lisent avant de créer le compte.
  await voir(page, /^Essai privé, entre adultes invités/);
});

essai('avec un compte, la présentation finit sur l’accueil', { ...NEUF, connecte: true }, async (page) => {
  await page.goto('/bienvenue');
  await bouton(page, 'Valider ma note').click();
  await bouton(page, 'Suite').click();
  await bouton(page, "C'est parti").click();
  await voir(page, /^Tu cherches qui/);
});

essai('une mauvaise note fait descendre Sacha du podium', NEUF, async (page) => {
  await page.goto('/bienvenue');
  await donnerNote(page, 1);
  await bouton(page, 'Valider ma note').click();
  await bouton(page, 'Suite').click();
  await page.getByRole('img', { name: /1, Aïcha ; 2, Lina ; 3, Sacha/ }).waitFor();
});

essai('« Passer » mène à l’accueil et aux règles, et elle ne se rouvre plus', NEUF, async (page) => {
  await page.goto('/');
  await bouton(page, 'Passer').click();
  await voir(page, /^Ton futur coloc/);
  await voir(page, /^Essai privé, entre adultes invités/);
  await page.reload();
  await voir(page, /^Ton futur coloc/);
  assert.equal(chemin(page), '/');
  await bouton(page, 'Revoir comment ça marche').click();
  await voir(page, /^Ton coloc, tu lui mets combien/);
});

essai('la flèche de retour du navigateur sort de la présentation, sans la rouvrir', NEUF, async (page) => {
  await page.goto('/');
  await voir(page, /^Ton coloc, tu lui mets combien/);
  await page.goBack();
  await voir(page, /^Ton futur coloc/);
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

essai('première visite sur un téléphone lent : du jaune jusqu’à la présentation, ni bout d’accueil ni écran blanc', NEUF, async (page) => {
  const lent = await page.context().newCDPSession(page).catch(() => null); // Chromium seulement ; ailleurs, à vitesse normale
  await lent?.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.vus = [];
    const regarder = () => {
      let e = document.elementFromPoint(innerWidth / 2, 200);
      while (e && /, 0\)$/.test(getComputedStyle(e).backgroundColor)) e = e.parentElement;
      if (e) window.vus.push(getComputedStyle(e).backgroundColor);
      if (/n° 1 du mois|Tu veux noter qui/.test(document.body?.innerText ?? '')) window.vus.push('un bout d’accueil');
      if (!/tu lui mets combien/.test(document.body?.innerText ?? '')) requestAnimationFrame(regarder);
    };
    document.addEventListener('DOMContentLoaded', regarder);
  });
  await page.goto('/');
  await voir(page, /^Ton coloc/);
  assert.deepEqual([...new Set(await page.evaluate(() => window.vus))], ['rgb(255, 207, 26)']);
});
