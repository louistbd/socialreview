import { stockage } from './stockage';

// La présentation (src/app/bienvenue.tsx) s'ouvre toute seule une fois par appareil, à la première visite de l'accueil.
const CLE = 'avise.presentation';
export const presentationVue = async () => !!(await stockage.getItem(CLE));
export const marquerPresentation = () => stockage.setItem(CLE, 'vue');
