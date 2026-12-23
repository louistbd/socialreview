// Noter une nouvelle personne ou une fiche existante, modifier son avis, les limites.
const { choisirRole, avancer, assert, preparer, bouton, champ, voir, nePasVoir, allerA, donnerNote } = require('./outils');
const { essai } = preparer();

const role = (page, nom) => page.getByRole('radio', { name: new RegExp(`^${nom}\\.`) });
const publier = (page, nom = 'Publier mon avis') => avancer(page, nom);
const mesAvis = (page, fiche) => page.base.tables.avis.filter((a) => a.author_id.endsWith('0001') && a.fiche_id === fiche);

essai('noter une nouvelle personne', { connecte: true }, async (page) => {
  await page.goto('/noter');
  await champ(page, 'Nom ou @').fill('Dominique Imaginaire');
  await bouton(page, /Créer la fiche de « Dominique Imaginaire »/).click();
  assert.ok(await bouton(page, 'Continuer').isDisabled(), 'il faut dire que la personne est majeure');
  await page.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
  await avancer(page);
  await choisirRole(page, 'Proprio');
  // Une note au doigt : la moitié gauche de la 5e étoile donne 4,5.
  const etoiles = page.getByRole('slider', { name: 'Ta note' });
  const { width, height } = await etoiles.boundingBox();
  await etoiles.click({ position: { x: width * 0.84, y: height / 2 } });
  await voir(page, /Rien à redire/);
  await avancer(page);
  await page.getByRole('checkbox', { name: 'Répare vite' }).click();
  await champ(page, "Ce qui s'est passé").fill('Chauffage réparé le jour même.');
  await publier(page);
  await allerA(page, /^\/fiche\//);
  await voir(page, "C'est en ligne, merci");
  await voir(page, 'Dominique Imaginaire');
  await voir(page, /^(Montréal, Québec, Canada|Paris, Île-de-France, France)$/);
  await voir(page, 'Chauffage réparé le jour même.');
  const [a] = page.base.tables.avis.slice(-1);
  assert.deepEqual([a.note, a.role, a.qualites], [4.5, 'proprio', ['repare_vite']]);
});

essai('noter une fiche existante, trouvée par la recherche', { connecte: true }, async (page) => {
  await page.goto('/noter');
  await champ(page, 'Nom ou @').fill('camille');
  await bouton(page, 'Noter Camille Exemple').click();
  await choisirRole(page, 'Coloc');
  await donnerNote(page, 4);
  await avancer(page);
  await publier(page);
  await allerA(page, /^\/fiche\/f1/);
  await voir(page, "C'est en ligne, merci");
  assert.equal(mesAvis(page, 'f1').length, 1);
  assert.equal(page.base.tables.fiches.length, 6, 'aucune fiche en double');
});

essai('modifier son avis depuis Moi', { connecte: true }, async (page) => {
  await page.goto('/moi');
  await bouton(page, 'Modifier').click();
  await allerA(page, /^\/noter\?fiche=f2/);
  await avancer(page);
  await voir(page, 'Tu modifies ton avis pour son travail.');
  await voir(page, '4,5');
  await donnerNote(page, 3);
  await avancer(page);
  assert.equal(await champ(page, "Ce qui s'est passé").inputValue(), 'Déménagement rapide et soigné.');
  await champ(page, "Ce qui s'est passé").fill('Déménagement correct, sans plus.');
  await publier(page, 'Mettre à jour mon avis');
  await allerA(page, /^\/fiche\/f2/);
  await voir(page, 'Déménagement correct, sans plus.');
  assert.deepEqual(mesAvis(page, 'f2').map((a) => a.note), [3], 'un seul avis, modifié');
});

essai('2 rôles au plus par personne', { connecte: true }, async (page) => {
  await page.goto('/noter?fiche=f2');
  await avancer(page);
  await choisirRole(page, 'Coloc');
  await donnerNote(page, 5);
  await avancer(page);
  await publier(page);
  await allerA(page, /^\/fiche\/f2/);

  await page.goto('/noter?fiche=f2');
  await avancer(page);
  await voir(page, 'Tu as déjà noté Sacha pour 2 rôles : tu peux modifier ces avis, pas en ajouter un autre.');
  for (const [nom, bloque] of [['Vente', true], ['Proprio', true], ['Coloc', false], ['Service', false]]) {
    assert.equal(await role(page, nom).isDisabled(), bloque, nom);
  }
  // La base refuse aussi, si l'écran laissait passer.
  const r = page.base.repondre({
    methode: 'POST', url: 'https://exemple.supabase.co/rest/v1/rpc/noter_v4',
    entetes: { authorization: `Bearer ${page.base.session('00000000-0000-4000-8000-000000000001').access_token}` },
    corps: { p_fiche_id: 'f2', p_nom: null, p_insta: null, p_ville_id: null, p_adulte: null, p_note: 4, p_texte: null, p_role: 'vendeur', p_qualites: [] },
  });
  assert.equal(r.corps.message, 'trop_de_roles');
});

essai('un avis à 2 étoiles ou moins attend 24 h, sauf pour son auteur', { connecte: true }, async (page, nouvellePage) => {
  await page.goto('/noter?fiche=f1&role=vendeur');
  await donnerNote(page, 2);
  await avancer(page);
  await voir(page, "Un avis à 2 étoiles ou moins est publié 24 h plus tard. D'ici là, tu peux encore le modifier.");
  await champ(page, "Ce qui s'est passé").fill('Vélo avec un pneu crevé.');
  await publier(page);
  await allerA(page, /^\/fiche\/f1/);
  await voir(page, 'Ton avis est enregistré');
  await voir(page, 'Vélo avec un pneu crevé.');
  await voir(page, /Publié demain à/);

  const autre = await nouvellePage({ connecte: 'a1', base: page.base });
  await autre.goto('/fiche/f1');
  await voir(autre, 'Range bien la cuisine, un peu de bruit le vendredi.');
  await nePasVoir(autre, 'Vélo avec un pneu crevé.');
  await autre.context().close();
});

essai('un mot interdit ou un téléphone est refusé avec la raison', { connecte: true }, async (page) => {
  await page.goto('/noter?fiche=f1&role=coloc');
  await donnerNote(page, 4);
  await avancer(page);
  await champ(page, "Ce qui s'est passé").fill('Quel abruti.');
  await publier(page);
  await voir(page, /Ton texte contient un mot interdit/);
  await champ(page, "Ce qui s'est passé").fill('Appelle au 514 555 0199.');
  await publier(page);
  await voir(page, /Pas de numéro de téléphone ni d'adresse/);
  assert.equal(mesAvis(page, 'f1').length, 0);
  await champ(page, "Ce qui s'est passé").fill('Paie toujours à temps.');
  await publier(page);
  await allerA(page, /^\/fiche\/f1/);
});

// Anciens défauts 1 à 3 (docs/qualite/defauts-v5.md), corrigés.

essai('écrire « en retard » ou « les ordures » dans un avis de coloc', { connecte: true, attente: 3000 }, async (page) => {
  await page.goto('/noter?fiche=f1&role=coloc');
  await donnerNote(page, 3);
  await avancer(page);
  await champ(page, "Ce qui s'est passé").fill('Le loyer arrivait en retard et il ne sortait jamais les ordures.');
  await publier(page);
  await allerA(page, /^\/fiche\/f1/);
});

essai('créer une fiche avec un @ déjà noté ne remplace pas son avis sans prévenir', { connecte: true, attente: 3000 }, async (page) => {
  page.base.tables.avis.find((a) => a.id === '9').fiche_id = 'f1';
  await page.goto('/noter?nom=Camille');
  await champ(page, 'Instagram').fill('camille.exemple');
  await page.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
  await avancer(page);
  await choisirRole(page, 'Service');
  await donnerNote(page, 3);
  await voir(page, /Tu modifies ton avis/);
});

essai('ouvrir le lien d’une note sans compte : on y revient après la connexion', { attente: 3000 }, async (page) => {
  await page.goto('/noter?fiche=f1&role=coloc');
  await bouton(page, "J'ai déjà un compte").click();
  await allerA(page, /^\/connexion/);
  await champ(page, 'Courriel').fill('demo@example.com');
  await champ(page, 'Mot de passe').fill('motdepasse');
  await bouton(page, 'Se connecter').click();
  await allerA(page, /^\/noter\?fiche=f1&role=coloc/);
});

essai('petit écran : une double touche sur « Continuer » ne choisit pas un rôle à ma place', { connecte: true, largeur: 320 }, async (page) => {
  await page.goto('/noter?nom=Dominique Imaginaire');
  await page.getByRole('checkbox', { name: 'Cette personne a 18 ans ou plus' }).click();
  await page.waitForTimeout(550);
  await bouton(page, 'Continuer').dblclick();
  await voir(page, /^Tu as connu .+ comment/);
  await page.waitForTimeout(400);
  await voir(page, /^Tu as connu .+ comment/);
  await choisirRole(page, 'Coloc');
  await voir(page, /^Dominique en coloc/);
});
