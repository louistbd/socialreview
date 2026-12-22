import { stockage } from './stockage';

// « Nouveau sur ma fiche » : la date du dernier avis déjà vu, gardée sur l'appareil (rien n'est envoyé à la base).
const cle = (ficheId: string) => `avise.visite.${ficheId}`;

export const derniereVisite = async (ficheId: string): Promise<string | null> =>
  stockage.getItem(cle(ficheId));
export const marquerVisite = async (ficheId: string, le: string): Promise<void> =>
  stockage.setItem(cle(ficheId), le);

// Un avis est nouveau s'il est devenu lisible après la visite (visible_le, pas created_at : un avis à 2 étoiles ou moins
// attend 24 h). Jamais venue : tout est nouveau.
export const estNouveau = (visibleLe: string, visite: string | null) =>
  !visite || new Date(visibleLe).getTime() > new Date(visite).getTime();
