import { Platform } from 'react-native';

// Plan B d'Apple (Juridique, risques-v4.md § 4 et § 7 n° 5) : à true, l'appli iOS ne montre et ne laisse noter
// que les fiches récupérées par leur personne (la version « avec accord »). Le web et Android ne changent pas.
const PLAN_B_IOS = false;
export const recupereesSeulement = PLAN_B_IOS && Platform.OS === 'ios';

// Version d'essai privée, pour quelques amis : étiquette, consigne à la première visite. À false pour l'ouverture au public.
export const VERSION_ESSAI = true;
