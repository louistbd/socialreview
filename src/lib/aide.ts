// Les numéros d'aide, et le pays de la personne pour montrer les bons. Seul fichier à compléter pour un autre pays.
// Listes et phrases du pôle Juridique : ne rien changer sans lui.
export type Pays = 'FR' | 'CA';

// Le fuseau de l'appareil dit où on est ; la langue, seulement d'où on vient.
const FUSEAUX: Record<Pays, RegExp> = {
  FR: /^(Europe\/Paris|America\/(Guadeloupe|Martinique|Cayenne|Miquelon|St_Barthelemy|Marigot)|Indian\/(Reunion|Mayotte)|Pacific\/(Noumea|Tahiti|Marquesas|Gambier|Wallis))$/,
  CA: /^(Canada\/.+|America\/(St_Johns|Halifax|Glace_Bay|Moncton|Goose_Bay|Blanc-Sablon|Montreal|Toronto|Nipigon|Thunder_Bay|Iqaluit|Pangnirtung|Atikokan|Coral_Harbour|Winnipeg|Rainy_River|Resolute|Rankin_Inlet|Regina|Swift_Current|Edmonton|Cambridge_Bay|Yellowknife|Inuvik|Creston|Dawson_Creek|Fort_Nelson|Whitehorse|Dawson|Vancouver))$/,
};
export function paysDe(fuseau: string | undefined, langue: string | undefined): Pays | null {
  for (const p of ['FR', 'CA'] as const) if (FUSEAUX[p].test(fuseau ?? '')) return p;
  const region = langue?.match(/-(FR|CA)\b/i)?.[1].toUpperCase();
  return (region as Pays | undefined) ?? null;
}
// null : on ne sait pas. Montrer alors les deux pays, jamais un seul au hasard.
export function pays(): Pays | null {
  try {
    const o = Intl.DateTimeFormat().resolvedOptions();
    return paysDe(o.timeZone, typeof navigator !== 'undefined' && navigator.language ? navigator.language : o.locale);
  } catch { return null; }
}

export const URGENCE: Record<Pays, string> = { FR: '112', CA: '911' };
export const OU: Record<Pays, string> = { FR: 'En France', CA: 'Au Canada' };
// [numéro, à quoi il sert, lien]
export const AIDE: Record<Pays, [string, string, string][]> = {
  FR: [
    ['112', 'Urgence, partout en Europe', 'tel:112'],
    ['15', 'Urgence médicale, Samu', 'tel:15'],
    ['17', 'Police ou gendarmerie', 'tel:17'],
    ['114', 'Urgence par SMS, si tu ne peux pas parler', 'sms:114'],
    ['3114', 'Idées suicidaires, 24 h/24', 'tel:3114'],
    ['3919', 'Violences faites aux femmes, écoute gratuite et anonyme. Pas pour une urgence.', 'tel:3919'],
    ['3018', 'Harcèlement en ligne, surtout pour les jeunes, 7 j/7 de 9 h à 23 h', 'tel:3018'],
  ],
  CA: [
    ['911', 'Urgence : police, ambulance, pompiers', 'tel:911'],
    ['811', 'Info-Social (option 2) : parler à quelqu’un, 24 h/24', 'tel:811'],
    ['988', 'Crise suicidaire : appel ou texto, 24 h/24', 'tel:988'],
    ['1 800 363-9010', 'SOS violence conjugale, 24 h/24', 'tel:18003639010'],
  ],
};
// « le 112 », ou les deux si on ne sait pas où est la personne.
export const numeroUrgence = (p: Pays | null) => (p ? `le ${URGENCE[p]}` : 'le 112 en France, le 911 au Canada');
