// Ce qui dépend de l'endroit, d'après le fuseau de l'appareil : aucune position demandée.
const fuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
export const enFrance = () => fuseau() === 'Europe/Paris';

// Le top change de mois à minuit, heure de Montréal, comme dans la base (private.mois_courant). En France, c'est à 6 h.
export function jourDuTop(d = new Date()): Date {
  try {
    const [a, m, j] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  } catch { return d; }
}
