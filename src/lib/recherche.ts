// Pour ilike : %, _ et \ deviennent des caractères normaux.
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => '\\' + c);

const UNITES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60],
];
const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'always' });

export function ilYa(date: string, maintenant = new Date()): string {
  const secondes = (maintenant.getTime() - new Date(date).getTime()) / 1000;
  for (const [unite, taille] of UNITES) {
    if (secondes >= taille) return rtf.format(-Math.floor(secondes / taille), unite);
  }
  return "à l'instant";
}
