// Avisé s'ouvre pile pendant une mise en ligne : la page demande des fichiers déjà remplacés, et l'écran resterait vide.
// On redemande la page, trois fois au plus.
// Seulement les fichiers de départ (`defer`) : pour les écrans chargés ensuite, src/lib/panne.ts s'en occupe.
(function () {
  var CLE = 'avise.depart', prevu = false;
  addEventListener('error', function (e) {
    if (prevu || !e.target || e.target.tagName !== 'SCRIPT' || !e.target.defer || navigator.onLine === false) return;
    try {
      var avant = JSON.parse(sessionStorage.getItem(CLE) || '{}');
      var n = Date.now() - avant.le < 60000 ? avant.n + 1 : 1;
      if (n > 3) { document.documentElement.className = 'absent'; return; } // index.html dit alors quoi faire, tout de suite
      sessionStorage.setItem(CLE, JSON.stringify({ n: n, le: Date.now() }));
      prevu = true;
      setTimeout(function () { location.reload(); }, n * 1000);
    } catch (x) { /* stockage interdit : on ne saurait pas s'arrêter, donc on ne commence pas */ }
  }, true);
})();
