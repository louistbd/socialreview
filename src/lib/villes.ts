import type { Fiche, Ville } from './types';

export const libelleVille = (v: Ville) => [v.nom, v.region, v.pays].filter(Boolean).join(', ');

// Les fiches d'avant les villes gardent leur région.
export const lieu = (f: Pick<Fiche, 'region' | 'ville'>) => (f.ville ? libelleVille(f.ville) : f.region ?? '');
