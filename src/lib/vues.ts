import { stockage } from './stockage';

// « Vus récemment », comme dans la recherche d'Instagram : les dernières fiches ouvertes, par compte et sur l'appareil.
// On ne garde que leurs identifiants : le nom est relu dans la base, donc une fiche retirée ou cachée disparaît d'elle-même.
const cle = (uid: string) => `avise.vues.${uid}`;
const MAX = 5;

export async function fichesVues(uid: string): Promise<string[]> {
  try {
    const l: unknown = JSON.parse((await stockage.getItem(cle(uid))) ?? '[]');
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string').slice(0, MAX) : [];
  } catch { return []; }
}
export const garderVue = async (uid: string, ficheId: string): Promise<void> =>
  stockage.setItem(cle(uid), JSON.stringify([ficheId, ...(await fichesVues(uid)).filter((x) => x !== ficheId)].slice(0, MAX)));
export const effacerVues = (uid: string): Promise<void> => stockage.removeItem(cle(uid));
