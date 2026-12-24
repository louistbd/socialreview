// L'appli d'aujourd'hui sur la base d'AVANT la v6 (migrations v5 seulement) : elle doit marcher tant que Louis n'a pas collé la v6.
// Un seul passage par personne, sur un vrai PostgreSQL. Lancer : tests/navigateur/ancienne-base.sh
// À supprimer quand la v6 est en ligne.
const { assert, preparer, avancer, bouton, champ, voir, nePasVoir, allerA, donnerNote } = require('./outils');
const { essai } = preparer();

const MOI = '00000000-0000-4000-8000-000000000001';
// Ce qui n'existe pas encore est demandé, puis l'appli s'en passe. Toute autre erreur fait échouer.
const essaiAvant = (nom, options, parcours) => essai(nom, options, async (page, ...reste) => {
  assert.equal(page.base.tables.demandes_retrait, undefined, 'la base a déjà la v6 : lance tests/navigateur/ancienne-base.sh');
  await parcours(page, ...reste);
  const imprevues = page.journal.filter((l) => !/^BASE .* 404 Could not find the (table 'public\.(demandes_retrait|retours)'|function public\.(demander_retrait|mes_donnees|lister_retours)\()/.test(l));
  page.journal.splice(0, Infinity, ...imprevues);
});

essaiAvant('ancienne base, sans compte : lire, chercher, demander un retrait', {}, async (page) => {
  await page.goto('/');
  await bouton(page, 'Se connecter').first().waitFor();
  await page.goto('/chercher');
  await champ(page, 'Nom ou @').fill('camille');
  await bouton(page, /Camille Exemple/).click();
  await allerA(page, '/fiche/f1');
  await voir(page, 'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.');
  await page.goto('/fiche/f2');
  await voir(page, 'Connecte-toi pour voir cette fiche');
  await page.goto('/top');
  await voir(page, 'Top du moment');
  await voir(page, 'Comment y entrer ?');
  await page.goto('/retrait');
  await page.getByRole('radio', { name: 'Je ne veux pas de fiche' }).click();
  await champ(page, 'Nom sur la fiche').fill('Sacha Fictif');
  await champ(page, 'Ton courriel').fill('sacha@example.com');
  await bouton(page, 'Envoyer ma demande').click();
  await page.getByRole('alert').filter({ visible: true }).first().waitFor();
  await nePasVoir(page, 'Demande envoyée'); // rien n'est enregistré : ne pas le laisser croire
  await nePasVoir(page, /Could not find|Quelque chose n'a pas marché|Avisé ne répond pas/);
});

essaiAvant('ancienne base : créer un compte, noter, modifier, supprimer son compte', {}, async (page) => {
  await page.goto('/connexion?mode=inscription');
  await champ(page, 'Courriel').fill('nouvelle@example.com');
  await champ(page, 'Mot de passe').fill('secret123');
  await champ(page, 'Pseudo').fill('nouvelle_test');
  await page.getByRole('checkbox', { name: "J'ai 18 ans ou plus" }).click();
  await page.getByRole('checkbox', { name: /J'ai lu et j'accepte/ }).click({ position: { x: 10, y: 20 } });
  await bouton(page, 'Créer mon compte').click();
  await allerA(page, '/');
  for (const [texte, nom] of [['Répond vite.', 'Publier mon avis'], ['Répond très vite.', 'Mettre à jour mon avis']]) {
    await page.goto('/noter?fiche=f1&role=proprio');
    await donnerNote(page, 4);
    await avancer(page);
    await champ(page, "Ce qui s'est passé").fill(texte);
    await avancer(page, nom);
    await allerA(page, /^\/fiche\/f1/);
    await voir(page, texte);
  }
  await page.goto('/moi');
  await voir(page, 'nouvelle_test');
  await voir(page, 'Répond très vite.');
  await page.goto('/reglages');
  await voir(page, 'Télécharger mes données');
  await nePasVoir(page, 'Modération');
  await Promise.all([page.waitForResponse(/rpc\/mes_donnees/), page.getByText('Télécharger mes données').click()]);
  await nePasVoir(page, /Could not find|Quelque chose n'a pas marché|Avisé ne répond pas|Fichier enregistré/);
  await bouton(page, 'Supprimer mon compte').click();
  await bouton(page, 'Supprimer mon compte').last().click();
  await allerA(page, '/');
  assert.equal(page.base.tables.profiles.some((p) => p.pseudo === 'nouvelle_test'), false);
});

essaiAvant('ancienne base : la personne notée répond et conteste', { connecte: 'x' }, async (page) => {
  await page.goto('/moi');
  await voir(page, 'Camille Exemple'); // sa fiche, trouvée sans mes_fiches()
  await page.goto('/noter?fiche=f1');
  await voir(page, "C'est ta fiche");
  await page.goto('/fiche/f1');
  const options = () => page.getByRole('button', { name: /^Options de l'avis de marie_test/ }).click();
  await options();
  await bouton(page, 'Répondre').click();
  await champ(page, 'Réponse').fill('Merci Marie, à bientôt.');
  await bouton(page, 'Publier la réponse').click();
  await voir(page, 'Merci Marie, à bientôt.');
  await options();
  await bouton(page, /^Contester cet avis/).click();
  await page.getByRole('radiogroup', { name: 'Motif' }).getByRole('radio').first().click();
  await bouton(page, 'Envoyer la demande').click();
  await voir(page, /Demande envoyée/);
});

essaiAvant('ancienne base : la Modération s’ouvre et traite', { connecte: true }, async (page) => {
  await page.goto('/moi');
  await voir(page, 'Alex Démo');
  await bouton(page, 'Réglages').click();
  await bouton(page, /^Modération/).click(); // admin reconnu sans admin_moi()
  await allerA(page, '/admin');
  await voir(page, '5 demandes à traiter');
  await bouton(page, "Garder l'avis").first().click();
  await voir(page, "Garder l'avis ?");
  await bouton(page, "Garder l'avis").last().click();
  await voir(page, '4 demandes à traiter');
  assert.equal(page.base.tables.profiles.find((p) => p.id === MOI).is_admin, true);
});
