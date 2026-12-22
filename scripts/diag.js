/* eslint-env node */
const { servir, lancerNavigateur, ouvrir } = require('./fausse-base');
(async () => {
  const s = await servir(0), U = `http://localhost:${s.address().port}`, b = await lancerNavigateur();
  const essai = async (nom, f, o) => { const p = await ouvrir(b, { connecte: true, ...o }); p.setDefaultTimeout(5000);
    await p.addInitScript(() => { window.__ev = []; const t0 = Date.now(); for (const t of ['animationstart', 'animationend', 'animationcancel', 'focusin', 'keyup', 'input']) document.addEventListener(t, (e) => window.__ev.push(`${Date.now() - t0} ${t} ${e.target.tagName} ${e.target.getAttribute?.('aria-label') ?? ''} ${e.animationName ?? e.key ?? ''}`), true); });
    const etat = (q) => p.evaluate((q) => { const r = { q, actif: `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label')}`, modales: [...document.querySelectorAll('[aria-modal]')].map((m) => `${m.getAttribute('role')} ${m.innerText.slice(0, 25).replace(/\s+/g, ' ')} ${getComputedStyle(m.parentElement).animationName}`), ev: window.__ev.splice(0) }; return r; }, q).then((x) => console.log(nom, JSON.stringify(x, null, 1)));
    try { await f(p, etat); } catch (e) { console.log(nom, 'ERR', e.message.slice(0, 300)); await etat('après erreur').catch(() => {}); } await p.context().close(); };
  const noter = async (p, etat) => { await p.goto(`${U}/noter?fiche=f1&role=proprio`); await p.getByRole('slider').press('End'); await p.waitForTimeout(600); await p.getByRole('button', { name: 'Continuer', exact: true }).click(); await p.locator('textarea').fill('abc');
    await p.keyboard.press('Escape'); await p.waitForTimeout(1500); await etat('1er Échap'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500); await etat('2e Échap'); };
  await essai('echap ordi', noter, { largeur: 1280 }); await essai('echap tel', noter);
  for (const attente of [0, 1500]) await essai(`reponse attente ${attente}`, async (p, etat) => { await p.goto(`${U}/fiche/f1`); await p.getByRole('button', { name: /^Options de l'avis/ }).first().click(); await p.waitForTimeout(attente); await etat('options'); await p.getByText('Répondre', { exact: true }).click(); await p.waitForTimeout(attente); await etat('répondre');
    await p.getByLabel('Réponse', { exact: true }).fill('Merci !'); await etat('rempli'); await p.waitForTimeout(1000); await etat('1 s après'); console.log('valeur', await p.getByLabel('Réponse', { exact: true }).inputValue(), await p.getByRole('button', { name: 'Publier la réponse' }).isDisabled());
    await p.getByLabel('Réponse', { exact: true }).click(); await p.keyboard.type('xyz'); console.log('tapé', await p.getByLabel('Réponse', { exact: true }).inputValue()); await etat('tapé'); }, { connecte: 'x' });
  await b.close(); s.close();
})();
