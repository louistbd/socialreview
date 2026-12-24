import type { AvisV3, Qualite, Role } from './api';

// Des avis inventés, un par rôle, pour montrer à quoi ça ressemble tant qu'il n'y a rien à lire. Un prénom seul, jamais une
// vraie personne. AvisCard écrit « Exemple » sur chacun : un faux avis présenté comme vrai est interdit (Code de la consommation, L121-4).
const ex = (role: Role, prenom: string, pseudo: string, note: number, texte: string, qualites: Qualite[], reponse?: string) => ({
  prenom,
  avis: {
    id: `exemple-${role}`, note, texte, role, relation: 'autre', qualites, created_at: '', visible_le: '', author_id: '', fiche_id: '', masque: false,
    auteur: { pseudo }, nb_utiles: 0, mon_utile: false, compte_recent: false, ...(reponse && { reponse: { texte: reponse } }),
  } as AvisV3,
});
export const EXEMPLES: Record<Role, ReturnType<typeof ex>> = {
  coloc: ex('coloc', 'Sacha', 'sam_k', 4.5, 'Un an ensemble. Loyer payé le 1er, et la vaisselle faite avant que j’en parle. Par contre, trompette le dimanche.', ['propre', 'paie_a_temps']),
  proprio: ex('proprio', 'Dominique', 'lea.m', 5, 'Chaudière en panne un dimanche, réparée le lundi. Caution rendue en entier.', ['repare_vite', 'honnete']),
  vendeur: ex('vendeur', 'Robin', 'tom_75', 3.5, 'Le canapé était comme sur les photos. Mais 40 minutes de retard au rendez-vous.', ['conforme_annonce'], 'Pardon pour l’attente, il y avait des travaux sur la route.'),
  acheteur: ex('acheteur', 'Alix', 'velo_nath', 5, 'À l’heure, payé tout de suite, et zéro négociation sur le palier.', ['ponctuel', 'paie_comme_convenu']),
  prestataire: ex('prestataire', 'Morgan', 'jo.b', 4, 'Salle de bain refaite en deux semaines. Le devis n’a pas bougé.', ['travail_soigne', 'respecte_le_devis']),
  equipe: ex('equipe', 'Eden', 'mina_r', 4.5, 'Sa partie du projet rendue deux jours avant. Et un gâteau le vendredi.', ['fait_sa_part', 'bonne_ambiance']),
};
