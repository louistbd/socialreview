import { MOTIFS_CONTESTATION } from './api';

// Libellé de « prive » demandé par le pôle Juridique : c'est le seul motif mis en tête de la file admin.
export const MOTIFS_CONTESTES = { ...MOTIFS_CONTESTATION, prive: "Il révèle une info privée, menace ou accuse d'un crime" };
