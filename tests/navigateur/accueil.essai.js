// La première visite : on comprend à quoi sert Avisé, sans détour ni présentation à passer.
const { allerA, assert, bouton, chemin, nePasVoir, preparer, voir } = require('./outils');
const { essai } = preparer();
const lien = (page, nom) => page.getByRole('link', { name: nom });

essai('première visite : à quoi ça sert, puis son compte, avec les règles de l’essai', {}, async (page) => {
  await page.goto('/');
  await voir(page, 'Des avis sur les gens, comme sur les restos');
  await voir(page, /^Un coloc, un proprio, un vendeur/);
  await voir(page, 'Les mieux notés en ce moment');
  await voir(page, 'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.'); // le fil, sans compte
  await nePasVoir(page, 'Tu les connais ?'); // il faut un compte pour noter
  assert.equal(chemin(page), '/');
  await bouton(page, 'Créer un compte').click();
  await allerA(page, /^\/connexion\?mode=inscription/);
  await voir(page, 'Crée ton compte');
  await voir(page, /^Essai privé, entre adultes invités/);
});

essai('« Comment ça marche » s’ouvre depuis l’accueil, et on en revient', {}, async (page) => {
  await page.goto('/');
  await bouton(page, 'Comment ça marche').click();
  await allerA(page, '/bienvenue');
  await voir(page, 'On note un rôle, pas une vie');
  await voir(page, 'La personne a son mot à dire');
  await bouton(page, 'Retour').click();
  await allerA(page, '/');
});

essai('les règles de l’essai : lues, elles ne reviennent pas', {}, async (page) => {
  await page.goto('/');
  await voir(page, /^Essai privé, entre adultes invités/);
  await bouton(page, "J'ai compris").click();
  await nePasVoir(page, /^Essai privé, entre adultes invités/);
  await page.reload();
  await voir(page, 'Des avis sur les gens, comme sur les restos');
  await nePasVoir(page, /^Essai privé, entre adultes invités/);
});

essai('avec un compte : le fil tout de suite, et la barre mène partout', { connecte: true }, async (page) => {
  await page.goto('/');
  await voir(page, 'Les mieux notés en ce moment');
  await nePasVoir(page, 'Des avis sur les gens, comme sur les restos');
  await lien(page, 'Voir la fiche de Camille Exemple').first().click();
  await allerA(page, '/fiche/f1');
  await bouton(page, 'Retour').click();
  const barre = page.getByRole('tablist').filter({ visible: true }).last();
  for (const [nom, ou] of [['Chercher', '/chercher'], ['Top', '/top'], [/^Moi/, '/moi'], ['Accueil', '/']]) {
    await barre.getByRole('tab', { name: nom }).click();
    await allerA(page, ou);
  }
  // Celui de la barre : un top encore vide a aussi le sien, et il reste chargé derrière (inerte).
  await barre.getByRole('button', { name: "Noter quelqu'un" }).click();
  await voir(page, 'Qui veux-tu noter ?');
});

// Du premier dessin de la page jusqu'à l'accueil : le fond ne change jamais, même quand le téléphone traîne.
for (const [colorScheme, fond] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(0, 0, 0)']]) {
  essai(`téléphone lent, mode ${colorScheme === 'dark' ? 'sombre' : 'clair'} : pas d’éclair à l’ouverture`, { contexte: { colorScheme } }, async (page) => {
    const lent = await page.context().newCDPSession(page).catch(() => null); // Chromium seulement ; ailleurs, à vitesse normale
    await lent?.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.vus = [];
      const regarder = () => {
        // Un bord vide de la page : ni texte, ni bouton.
        let e = document.elementFromPoint(3, innerHeight / 2);
        while (e && /^rgba\(.*, 0\)$/.test(getComputedStyle(e).backgroundColor)) e = e.parentElement;
        if (e) window.vus.push(getComputedStyle(e).backgroundColor);
        if (!/Des avis sur les gens/.test(document.body?.innerText ?? '')) requestAnimationFrame(regarder);
      };
      document.addEventListener('DOMContentLoaded', regarder);
    });
    await page.goto('/');
    await voir(page, 'Des avis sur les gens, comme sur les restos');
    assert.deepEqual([...new Set(await page.evaluate(() => window.vus))], [fond]);
  });
}
