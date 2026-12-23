// À 320, 390 et 1280 px : chaque écran a son contenu, rien ne déborde, aucune erreur dans la console.
const { describe } = require('node:test');
const { choisirRole, avancer, assert, preparer, bouton, champ, voir, donnerNote } = require('./outils');
const { essai } = preparer();

// Les éléments visibles qui sortent de l'écran, ou dont le texte sort du bouton.
// Une rangée qui défile de côté (rôles, tops de l'accueil) a le droit de dépasser.
const debordements = (page) => page.evaluate(() => {
  const defile = (e) => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true;
    }
    return false;
  };
  const trouves = [];
  if (document.documentElement.scrollWidth > innerWidth) trouves.push(`la page fait ${document.documentElement.scrollWidth} px de large`);
  for (const e of document.querySelectorAll('#root *')) {
    if (e.closest('svg') && e.tagName !== 'svg') continue;
    const feuille = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const boutons = /button|link|tab|radio|checkbox|slider|switch/.test(e.getAttribute('role') ?? '') || /INPUT|TEXTAREA/.test(e.tagName);
    if ((!feuille && !boutons) || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const nom = (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 50);
    if ((r.right > innerWidth + 1 || r.left < -1) && !defile(e)) trouves.push(`« ${nom} » sort de l'écran (${Math.round(r.left)} à ${Math.round(r.right)} px)`);
    const b = feuille && e.closest('[role=button], [role=radio], [role=checkbox], [role=tab]');
    if (b) {
      // Mot par mot : l'espace en fin de ligne dépasse du cadre sans se voir.
      const mots = [...e.childNodes].filter((n) => n.nodeType === 3).flatMap((n) => [...n.data.matchAll(/\S+/g)].map((m) => {
        const mot = document.createRange();
        mot.setStart(n, m.index);
        mot.setEnd(n, m.index + m[0].length);
        return mot.getBoundingClientRect();
      }));
      const c = b.getBoundingClientRect();
      const coupe = getComputedStyle(e).textOverflow === 'ellipsis'; // « … » est voulu
      if (!coupe && mots.some((t) => t.right > c.right + 1 || t.left < c.left - 1 || t.bottom > c.bottom + 2)) trouves.push(`« ${nom} » sort de son bouton`);
    }
  }
  return [...new Set(trouves)];
});
// On note tout ce qui déborde, écran par écran, et on juge à la fin : un défaut n'en cache pas un autre.
const regarder = async (page, ecran) => {
  await page.waitForTimeout(250); // fin des transitions d'un écran à l'autre
  await page.evaluate(() => document.fonts.ready.then(() => {})); // l'appli s'affiche avant ses polices
  (page.debords ??= []).push(...(await debordements(page)).map((d) => `${ecran} : ${d}`));
};
// Défauts connus (docs/qualite/defauts-v5.md), affichés sans bloquer. Corrigé ? Enlever la ligne.
const CONNUS = [];
const juger = (page, t) => {
  const connu = (d) => CONNUS.find(([, motif]) => motif.test(d));
  for (const d of page.debords) if (connu(d)) t.diagnostic(`défaut connu ${connu(d)[0]} : ${d}`);
  assert.deepEqual(page.debords.filter((d) => !connu(d)), []);
};

// Chaque écran et un texte qui prouve qu'il s'est vraiment affiché.
const PUBLICS = [
  ['/', /bouche|Noter quelqu/], ['/top', /Pour y entrer|Les trois places sont libres/], ['/chercher', 'Avec un compte, tu vois tout le monde'], ['/moi', 'Créer un compte'],
  ['/fiche/f1', 'Avis modérés, droit de réponse'], ['/fiche/f2', 'Connecte-toi pour voir cette fiche'], ['/connexion', 'Connecte-toi'],
  ['/noter', 'Connecte-toi pour noter'], ['/noter?fiche=f1', 'Tu connais Camille Exemple ?'],
];
const TEXTES = [
  ['/connexion?mode=inscription', 'Crée ton compte'], ['/nouveau-mot-de-passe', 'Ce lien ne marche plus'], ['/charte', /respect|charte/i],
  ['/retrait', 'Pas besoin de compte.'], ['/conditions', /conditions/i], ['/legal', /confidentialité/i], ['/supprimer-compte', 'Ce qui est effacé tout de suite'],
];
const CONNECTE = [
  // Les personnes d'exemple sont à Montréal : en France, l'accueil et le top sont vides.
  ...(process.env.FUSEAU === 'Europe/Paris' ? [['/', 'Tu veux noter qui ?'], ['/top', 'Les trois places sont libres']] : [['/', 'Les n° 1 du mois'], ['/top', 'Noa Inventé']]),
  ['/top?role=equipe', 'Les trois places sont libres'], ['/chercher', /^Trois lettres suffisent/], ['/moi', 'Mes avis'],
  ['/fiche/f1', 'Tous les rôles'], ['/fiche/f1?publie=oui', "C'est en ligne, merci"], ['/fiche/f2', /^Fiche créée par un membre/],
  ['/fiche/f3', 'Supprimer ma fiche'], ['/story?fiche=f3', /Partager/], ['/admin', 'Contestations'], ['/noter', 'Qui veux-tu noter ?'],
];
// Les textes les plus longs que la base accepte.
const allonger = ({ tables: t }) => {
  t.fiches.forEach((f) => { if (f.nom) f.nom = 'Maximilienne-Alexandrine de la Rochefoucauld-Montmorency Tes'; if (f.insta) f.insta = `${f.id}.maximilienne_alexandrine.x`; });
  t.profiles.forEach((p, i) => { p.pseudo = `UN_PSEUDO_TRES_LON_${String.fromCharCode(65 + i)}`; });
  t.avis.forEach((a) => { if (a.texte) a.texte = `Extraordinairement${'long'.repeat(30)} ${a.texte}`; });
  t.villes.forEach((v) => { v.nom = 'Sainte-Marguerite-du-Lac-Masson'; });
};

for (const largeur of [320, 390, 1280]) describe(`${largeur} px`, { concurrency: 4 }, () => {
  const visiter = async (page, ecrans, t) => {
    for (const [adresse, texte] of ecrans) {
      await page.goto(adresse);
      await voir(page, texte).catch(() => assert.fail(`${adresse} : « ${texte} » n'apparaît pas`));
      await regarder(page, adresse);
    }
    juger(page, t);
  };
  essai(`${largeur} px : sans compte`, { largeur }, (page, _, t) => visiter(page, PUBLICS, t));
  essai(`${largeur} px : sans compte, inscription et textes`, { largeur }, (page, _, t) => visiter(page, TEXTES, t));
  essai(`${largeur} px : sans compte, base vide`, { largeur, vide: true }, (page, _, t) => visiter(page, [['/', "Un avis, c'est ça"], ['/top', 'Les trois places sont libres'], ['/fiche/f1', /Personne n'a encore donné d'avis/]], t));
  essai(`${largeur} px : avec un compte`, { largeur, connecte: true }, (page, _, t) => visiter(page, CONNECTE, t));
  essai(`${largeur} px : avec les textes les plus longs`, { largeur, connecte: true }, async (page, _, t) => {
    allonger(page.base);
    await visiter(page, [['/', 'Les n° 1 du mois'], ['/top', 'Pour y entrer'], ['/moi', 'Mes avis'], ['/fiche/f1', 'Tous les rôles'], ['/fiche/f3', 'Supprimer ma fiche'], ['/story?fiche=f3', /Partager/], ['/admin', 'Contestations']], t);
  });
  essai(`${largeur} px : la présentation`, { largeur, presentation: true }, async (page, _, t) => {
    await page.goto('/bienvenue');
    for (const [titre, suite] of [[/^Ton coloc/, 'Valider ma note'], [/^Les autres aussi/, 'Suite'], [/^Et chaque mois/, 'Suite'], [/^Et toi, tu as quelle tête/, null]]) {
      await voir(page, titre);
      await regarder(page, `présentation, ${titre}`);
      if (suite) await bouton(page, suite).click();
    }
    juger(page, t);
  });
  essai(`${largeur} px : les étapes de Noter et les feuilles`, { largeur, connecte: true }, async (page, _, t) => {
    await page.goto('/noter');
    await champ(page, 'Nom ou @').fill('cam');
    await voir(page, 'Camille Exemple');
    await regarder(page, 'recherche');
    await bouton(page, /Créer la fiche/).click();
    await regarder(page, 'nouvelle fiche');
    // « cam » tout seul désigne trop de monde : il faut un nom complet.
    await champ(page, 'Nom').fill('Cam Nouvelle');
    await page.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
    await avancer(page);
    await voir(page, /^Tu as connu .+ comment/);
    await regarder(page, 'rôle');
    await choisirRole(page, 'Proprio');
    await donnerNote(page, 1.5);
    await regarder(page, 'note');
    await avancer(page);
    await voir(page, 'Aperçu');
    await regarder(page, 'aperçu');
    await page.goto('/fiche/f2');
    await bouton(page, /^C'est toi \?/).click();
    await voir(page, 'Recevoir mon code');
    await regarder(page, 'récupérer sa fiche');
    await page.goto('/fiche/f1');
    await page.getByRole('button', { name: /^Options/ }).nth(1).click();
    await bouton(page, 'Signaler').click();
    await page.getByRole('radiogroup', { name: 'Motif' }).waitFor();
    await regarder(page, 'signaler');
    juger(page, t);
  });
});
