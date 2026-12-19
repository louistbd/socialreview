import { MOTIFS_CONTESTATION } from './api';

// Libellé de « prive » demandé par le pôle Juridique (risques-v4 n° 7) : c'est le motif mis en tête de la file admin.
export const MOTIFS_CONTESTES = { ...MOTIFS_CONTESTATION, prive: 'Info privée ou hors du rôle' };
