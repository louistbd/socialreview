const { servir, ouvrir, lancerNavigateur } = require('./fausse-base');
(async () => {
  const s = await servir(8222), b = await lancerNavigateur();
  for (const u of ['/legal', '/charte', '/connexion', '/legal', '/legal', '/legal']) {
    const p = await ouvrir(b); const d = Date.now();
    await p.goto('http://localhost:8222' + u); await p.waitForFunction(() => document.body.innerText.length > 300, null, { polling: 50 });
    console.log('SEUL', u, Date.now() - d, 'ms'); await p.context().close();
  }
  await b.close(); s.close();
})();
