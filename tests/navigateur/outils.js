// Outils communs aux parcours. Lancer : npm run verifier, ou après un export : node --test tests/navigateur/noter.essai.js
/* eslint-env node */
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { servir, lancerNavigateur, ouvrir } = require('../../scripts/fausse-base');

// Prépare le site et le navigateur d'un fichier, et renvoie `essai(nom, options, parcours)`.
// À la fin de chaque parcours, la page ne doit avoir laissé aucune erreur.
function preparer() {
  let serveur, navigateur, adresse;
  before(async () => {
    serveur = await servir(0);
    adresse = `http://localhost:${serveur.address().port}`;
    navigateur = await lancerNavigateur();
  });
  after(async () => { await navigateur?.close(); serveur?.close(); });

  const nouvellePage = async (options) => {
    const page = await ouvrir(navigateur, { ...options, contexte: { baseURL: adresse, reducedMotion: 'reduce', ...options?.contexte } });
    page.setDefaultTimeout(options?.attente ?? 8000);
    return page;
  };
  const essai = (nom, options, parcours, reglages = {}) => test(nom, reglages, async (t) => {
    const page = await nouvellePage(options);
    try {
      await parcours(page, nouvellePage, t);
      assert.deepEqual(page.journal, [], 'erreurs pendant le parcours');
    } catch (e) {
      const quoi = e.message.split('\n').slice(0, 30).join('\n');
      const ou = e.stack.split('\n').find((l) => l.includes('.essai.js'))?.trim() ?? '';
      throw new Error(`${quoi}\n${ou}\nécran : ${page.url()}\njournal : ${page.journal.join(' | ') || 'vide'}`);
    } finally { await page.context().close(); }
  });
  return { essai };
}

const bouton = (page, nom, exact = true) => page.getByRole('button', { name: nom, exact });
const champ = (page, nom) => page.locator(`input[aria-label="${nom}"], textarea[aria-label="${nom}"]`).filter({ visible: true });
// Attend un texte visible à l'écran.
const voir = (page, texte) => page.getByText(texte).filter({ visible: true }).first().waitFor();
// Attend qu'un texte ne soit plus à l'écran.
const nePasVoir = async (page, texte) => {
  const visibles = page.getByText(texte).filter({ visible: true });
  for (let essais = 0; await visibles.count(); essais++) {
    assert.ok(essais < 30, `« ${texte} » ne devrait pas être à l'écran`);
    await page.waitForTimeout(100);
  }
};
const chemin = (page) => { const u = new URL(page.url()); return u.pathname + u.search; };
const allerA = (page, attendu) => page.waitForURL((u) => (attendu instanceof RegExp ? attendu.test(u.pathname + u.search) : u.pathname === attendu));

// Donne une note au clavier : 5 ★, puis une demi-étoile de moins à chaque flèche.
async function donnerNote(page, note) {
  const etoiles = page.getByRole('slider', { name: 'Ta note' });
  await etoiles.press('End');
  for (let n = 5; n > note; n -= 0.5) await etoiles.press('ArrowLeft');
}

// Noter ignore exprès une touche moins de 500 ms après un changement d'étape (double touche) : on attend, comme une personne.
const avancer = async (page, nom = 'Continuer') => { await page.waitForTimeout(550); await bouton(page, nom).click(); };
const choisirRole = async (page, nom) => { await page.waitForTimeout(550); await page.getByRole('radio', { name: new RegExp(`^${nom}\\.`) }).click(); };

module.exports = { choisirRole, avancer, assert, preparer, bouton, champ, voir, nePasVoir, chemin, allerA, donnerNote };
