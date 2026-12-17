import type { Fiche, Ville } from './types';

// GeoNames donne les régions sans accents et les pays en code (« Quebec », « CA »).
const ACCENTS: Record<string, string> = { Quebec: 'Québec' };
const pays = (() => {
  try {
    const noms = new Intl.DisplayNames(['fr'], { type: 'region' });
    return (code: string) => noms.of(code) ?? code;
  } catch {
    return (code: string) => code; // ponytail: moteur sans Intl.DisplayNames, on garde le code
  }
})();

export const regionEtPays = (v: Ville) => {
  const p = pays(v.pays);
  const r = v.region && (ACCENTS[v.region] ?? v.region);
  return [r !== p && r, p].filter(Boolean).join(', ');
};

export const libelleVille = (v: Ville) => [v.nom, regionEtPays(v)].filter(Boolean).join(', ');

// Les fiches d'avant les villes gardent leur région.
export const lieu = (f: Pick<Fiche, 'region' | 'ville'>) => (f.ville ? libelleVille(f.ville) : f.region ?? '');
