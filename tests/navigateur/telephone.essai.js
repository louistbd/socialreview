// Avisé posé sur l'écran d'accueil d'un téléphone : rien ne dépasse, et chaque bouton reçoit le doigt là où il est dessiné.
const { assert, bouton, champ, preparer, voir } = require('./outils');
const { essai } = preparer();

// Largeur, hauteur utile (sans la barre de l'heure), et la bande du bas des iPhone sans bouton.
const TELEPHONES = [[320, 548, 0], [360, 616, 0], [375, 647, 0], [390, 797, 34], [440, 894, 34]];
const tel = ([width, height], plus) => ({ largeur: width, contexte: { viewport: { width, height } }, ...plus });
const bandeDuBas = async (page, bottom) => {
  if (!bottom || process.env.NAVIGATEUR && process.env.NAVIGATEUR !== 'chromium') return 0;
  const c = await page.context().newCDPSession(page);
  await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom, bottomMax: bottom } });
  return bottom;
};

// Ce qui se touche mal ou se lit mal sur l'écran affiché.
const defauts = (page) => page.evaluate(() => {
  const trouves = [];
  // Une feuille ouverte cache l'écran d'en dessous : on ne juge qu'elle.
  const feuille = [...document.querySelectorAll('[aria-modal=true]')].filter((e) => e.checkVisibility()).at(-1);
  const visible = (e) => (!feuille || feuille.contains(e)) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  for (const e of document.querySelectorAll('[role=button], [role=link], [role=tab], [role=radio], [role=checkbox], [role=slider], [role=switch], input, textarea')) {
    if (!visible(e)) continue;
    const nom = (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 40);
    e.scrollIntoView({ block: 'center', inline: 'center' });
    const c = e.getBoundingClientRect();
    if (!c.width || !c.height) continue;
    if (c.width < 40 || c.height < 30) trouves.push(`« ${nom} » : trop petit pour le doigt (${Math.round(c.width)} × ${Math.round(c.height)})`);
    if (c.left < -1 || c.right > innerWidth + 1 || (c.height < innerHeight && (c.top < -1 || c.bottom > innerHeight + 1))) trouves.push(`« ${nom} » sort de l'écran`);
    for (const [x, y] of [[0.5, 0.5], [0.15, 0.25], [0.85, 0.75]]) {
      const t = document.elementFromPoint(c.left + c.width * x, c.top + c.height * y);
      if (t && !e.contains(t) && !t.contains(e)) { trouves.push(`« ${nom} » : le doigt touche autre chose`); break; }
    }
  }
  for (const e of document.querySelectorAll('#root *')) {
    if (e.closest('svg') || !visible(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const px = parseFloat(getComputedStyle(e).fontSize);
    if (px < 12) trouves.push(`« ${e.textContent.trim().slice(0, 40)} » : trop petit pour lire (${px} px)`);
  }
  if (document.scrollingElement.scrollHeight > innerHeight + 1) trouves.push(`la page est plus haute que l'écran (${document.scrollingElement.scrollHeight} px)`);
  return [...new Set(trouves)];
});

const SANS_COMPTE = [['/', 'Des avis sur les gens, comme sur les restos'], ['/bienvenue', 'On note un rôle, pas une vie'], ['/top', 'Top du moment'], ['/chercher', 'Suggestions'], ['/moi', 'Créer un compte'], ['/connexion?mode=inscription', 'Crée ton compte'], ['/fiche/f1', 'Camille Exemple']];
const AVEC_COMPTE = [['/', 'Les mieux notés en ce moment'], ['/moi', 'Mes avis'], ['/reglages', 'Mon compte'], ['/noter?fiche=f1', /^Tu as connu .+ comment/], ['/fiche/f3', 'Supprimer ma fiche']];

for (const t of TELEPHONES) {
  for (const [quoi, ecrans, connecte] of [['sans compte', SANS_COMPTE, false], ['avec un compte', AVEC_COMPTE, true]]) {
    essai(`${t[0]} × ${t[1]}, ${quoi} : tout se touche et se lit`, tel(t, { connecte }), async (page) => {
      await bandeDuBas(page, t[2]);
      const tout = [];
      for (const [ou, texte] of ecrans) {
        await page.goto(ou);
        await voir(page, texte);
        await page.waitForTimeout(350);
        tout.push(...(await defauts(page)).map((d) => `${ou} : ${d}`));
      }
      assert.deepEqual(tout, []);
    });
  }
  essai(`${t[0]} × ${t[1]} : chercher et noter sont visibles dès l'arrivée`, tel(t), async (page) => {
    const bande = await bandeDuBas(page, t[2]);
    await page.goto('/');
    await voir(page, 'Des avis sur les gens, comme sur les restos');
    await page.waitForTimeout(300);
    const barre = page.getByRole('tablist'), cadre = await barre.boundingBox();
    assert.ok(Math.abs(cadre.y + cadre.height - t[1]) < 1, 'la barre du bas est posée en bas de l’écran');
    for (const e of [barre.getByRole('tab', { name: 'Chercher' }), barre.getByRole('button', { name: "Noter quelqu'un" })]) {
      const b = await e.boundingBox();
      assert.ok(b.y >= 0 && b.y + b.height <= t[1] - bande + 1, `le bouton va de ${Math.round(b.y)} à ${Math.round(b.y + b.height)} px`);
    }
    const compte = await bouton(page, 'Créer un compte').boundingBox();
    assert.ok(compte.y + compte.height <= cadre.y, `« Créer un compte » finit à ${Math.round(compte.y + compte.height)} px, la barre commence à ${Math.round(cadre.y)} px`);
  });
}

// Sur un iPhone, une appli posée sur l'écran d'accueil compte la barre de l'heure dans « 100vh » (WebKit 316008) :
// l'appli dépasse l'écran, la barre du bas est coupée et tout glisse sous le doigt.
essai("aucune hauteur en vh dans la page de départ : l'iPhone y compte la barre de l'heure", {}, async (page) => {
  await page.goto('/');
  const css = await page.evaluate(() => fetch('/').then((r) => r.text()));
  assert.deepEqual(css.match(/[\d.]+l?vh\b/g) ?? [], []);
  assert.match(css, /height: 100dvh/);
});

// Après le clavier, l'iPhone laisse parfois la page décalée : le doigt tombe à côté des boutons (WebKit 254861).
essai('le clavier fermé, la page se remet en place toute seule', tel([390, 797]), async (page) => {
  await page.goto('/connexion');
  await page.addStyleTag({ content: 'html, body { height: 844px !important }' }); // la page déborde, comme avec le clavier
  await champ(page, 'Courriel').focus();
  await page.evaluate(() => window.scrollTo(0, 47));
  assert.equal(await page.evaluate(() => Math.round(window.scrollY)), 47, 'pendant la saisie, on laisse le téléphone montrer le champ');
  await champ(page, 'Courriel').blur();
  await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 1500 });
});
