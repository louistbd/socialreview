// Un morceau de l'appli qui ne se charge pas : version remplacée depuis, ou réseau coupé.
export const morceauAbsent = (e: Error) => /Loading module .* failed|did not finish registering/.test(e.message);

const CLE = 'avise.recharge';
// Une fois par minute au plus, et jamais hors ligne : sinon la page rechargerait sans fin.
export function peutRecharger(maintenant = Date.now()): boolean {
  try {
    if (navigator.onLine === false || maintenant - Number(sessionStorage.getItem(CLE)) < 60000) return false;
    sessionStorage.setItem(CLE, String(maintenant));
    return true;
  } catch { return false; } // stockage interdit : on ne saurait pas si on a déjà essayé
}

// « TypeError noter-a8e8 1:2045 » : le genre d'erreur et l'endroit du code. Jamais le message, qui peut citer une donnée.
export function codePanne(e: Error): string {
  const [, fichier, empreinte, endroit] = e.stack?.match(/([\w+[\]-]+)-([0-9a-f]{4})[0-9a-f]{28}\.js[^\s:]*:(\d+:\d+)/) ?? [];
  return [e.name || 'Error', fichier && `${fichier}-${empreinte}`, endroit].filter(Boolean).join(' ');
}
