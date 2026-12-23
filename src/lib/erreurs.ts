const CONNUES: Record<string, string> = {
  fiche_bloquee: 'Cette fiche a été supprimée par la personne concernée et ne peut pas être recréée.',
  auto_avis: 'Tu ne peux pas te noter toi-même.',
  interdit: "Tu n'as pas le droit de faire ça.",
  non_recuperable: 'Cette fiche ne peut pas être récupérée.',
  non_connecte: "Connecte-toi d'abord.",
  personne_requise: 'Donne un nom, un @ ou un lien.',
  motif_invalide: 'Choisis une raison dans la liste.',
  courriel_invalide: 'Ce courriel ne semble pas valide. Vérifie-le : on te répondra à cette adresse.',
  lien_invalide: "Ce lien n'est pas une adresse web. Copie celui de la fiche.",
  texte_trop_long: 'Texte trop long. Raccourcis-le un peu.',
  introuvable: 'Introuvable (déjà traité ?).',
  decision_a_finir: "C'est à moitié fait. Ferme cette feuille : la suite t'attend dans « Signalements », termine de là.",
  majeur_requis: 'Il faut avoir 18 ans ou plus pour créer un compte.',
  texte_interdit: "Ton texte contient un mot interdit. Donne ton avis sans insulter ni accuser d'un crime.",
  limite_jour: "Tu as publié 10 avis en 24 h. Reviens demain pour en publier d'autres.",
  bloque: 'Cette personne t’a bloqué : tu ne peux pas noter sa fiche.',
  insta_requis: 'Indique ton Instagram : tu y mettras le code pour prouver que c’est toi.',
  deja_relie: 'Cette fiche a déjà un Instagram.',
  // v3 (codes donnés par le pôle Fonctions dans api.ts, ERREURS_V3)
  relation_requise: 'Dis à quel titre tu as eu affaire à cette personne.',
  role_requis: 'Dis à quel titre tu as eu affaire à cette personne.',
  qualite_hors_role: 'Choisis des qualités qui vont avec ce rôle.',
  role_invalide: 'Choisis un rôle dans la liste.',
  trop_de_roles: 'Tu as déjà noté cette personne dans 2 rôles : modifie l’un de ces avis plutôt.',
  relation_hors_role: 'On ne note plus la vie privée : choisis coloc, proprio, vente, service ou équipe.',
  auto_utile: 'Tu ne peux pas trouver ton propre avis utile.',
  raison_requise: 'Explique en quelques mots pourquoi tu contestes cet avis.',
  charte_requise: "Coche « J'ai lu et j'accepte la charte et les conditions d'utilisation ».",
  expulse: 'Ton compte a été exclu par la modération.',
  info_privee: "Pas de numéro de téléphone ni d'adresse dans un avis : c'est pour protéger la personne.",
  email_banni: 'Ce courriel ne peut plus servir à créer un compte sur Avisé.',
};

// Pas de réponse : on ne sait pas si la base a reçu l'envoi. « abort » : notre délai maximum (supabase.ts).
const COUPURE = /Network request failed|Failed to fetch|Load failed|NetworkError|timed? ?out|abort/i;
export const estCoupure = (e: { message: string }) => COUPURE.test(e.message);

const MOTIFS: [RegExp, string][] = [
  [/Database error saving new user/i, "Ce compte n'a pas pu être créé. Le plus souvent, le pseudo est déjà pris ou refusé : essaies-en un autre."],
  [/already registered/i, 'Un compte existe déjà avec ce courriel.'],
  [/Invalid login credentials/i, 'Courriel ou mot de passe incorrect.'],
  [/Email not confirmed/i, "Confirme d'abord ton courriel (regarde ta boîte de réception)."],
  [/New password should be different/i, "C'est déjà ton mot de passe actuel. Choisis-en un autre."],
  [/session missing|session_not_found|refresh token|invalid jwt|token is expired/i, 'Ce lien a expiré ou a déjà servi. Demandes-en un nouveau depuis la connexion.'],
  [/Error sending recovery email/i, "Le courriel n'a pas pu être envoyé. Réessaie plus tard."],
  [/Password should be/i, 'Mot de passe trop court (8 caractères minimum).'],
  [/rate limit \(retour\)/, 'Tu as envoyé 20 avis sur Avisé aujourd\'hui, merci ! Reviens demain pour la suite.'],
  [/rate limit \(retrait\)/, "Trop de demandes envoyées d'ici depuis 24 h. Réessaie demain."],
  [/rate limit \(retrait_general\)/, 'Beaucoup de demandes arrivent en ce moment. Réessaie dans une heure.'],
  [/email rate limit/i, "Trop de courriels envoyés par Avisé en ce moment. Réessaie dans une heure."],
  [/rate limit/i, 'Trop de tentatives, réessaie dans un moment.'],
  [/Email address .* is invalid/i, 'Courriel invalide ou refusé. Utilise une vraie adresse.'],
  [/not authorized|Error sending confirmation email/i, "Le courriel de confirmation n'a pas pu être envoyé. Réessaie plus tard."],
  [/JWT expired/i, 'Ta session a expiré. Reconnecte-toi, puis réessaie.'],
  [/row-level security|permission denied/i, "Tu n'as pas le droit de faire ça."],
  // Supprimé ailleurs pendant qu'on écrivait : la fiche, ou son propre compte (sa session vit encore un peu).
  [/violates foreign key.*(actions_user_id|fiches_created_by|author_id|reporter_id|bloqueur_id|propose_par|claims_user_id|utiles_user_id|retours_user_id)_fkey/i,
    "Ton compte n'existe plus. Ferme cette page, puis crée un nouveau compte pour continuer."],
  [/violates foreign key.*fiche_id_fkey/i, "Cette fiche vient d'être supprimée."],
  [/violates foreign key.*avis_id_fkey/i, "Cet avis vient d'être supprimé."],
  [/violates foreign key/i, "Ce que tu regardes vient d'être supprimé. Recharge la page."],
  // Chrome, iPhone (Safari : « Load failed »), Firefox et l'appli native ne disent pas la même chose.
  [COUPURE, 'Impossible de joindre Avisé. Vérifie ta connexion, puis réessaie.'],
  [/fiches_insta_key/i, 'Quelqu’un vient de créer cette fiche. Réessaie : ton avis s’y ajoutera.'],
  [/deadlock/i, 'Beaucoup de monde en même temps. Rien n’est perdu : réessaie.'],
  [/fiches_insta_check/i, '@Insta invalide.'],
  [/fiches_nom_check/i, 'Le nom doit faire entre 1 et 60 caractères.'],
  [/fiches_adulte_check/i, 'Coche « Cette personne a 18 ans ou plus ».'],
  [/texte_check/i, 'Texte trop long (1000 caractères maximum).'],
  [/fiches_nom_ou_insta_check/i, 'Donne au moins son nom ou son Instagram.'],
  [/fiches_lieu_check/i, 'Choisis une ville dans la liste.'],
  [/avis_note_demi_check/i, 'La note va de 0,5 à 5 étoiles.'],
  [/blocages_pkey/i, 'Tu as déjà bloqué cette personne.'],
  [/avis_qualites_check/i, 'Choisis au plus 3 qualités dans la liste.'],
  [/avis_(relation|role)_check/i, 'Choisis un rôle dans la liste.'],
  [/motif_contestation_check/i, 'Choisis un motif dans la liste.'],
];

// Les refus de l'inscription et des courriels : leur code est stable, leur texte change.
const CODES: Record<string, string> = {
  signup_disabled: "Les inscriptions sont fermées pour l'instant.",
  email_address_not_authorized: "Avisé ne peut pas encore envoyer de courriel. Demande un lien à la personne qui t'a invité.",
  over_request_rate_limit: 'Trop de tentatives, réessaie dans un moment.',
  over_email_send_rate_limit: 'Trop de tentatives, réessaie dans un moment.',
};

// Pendant l'essai privé, une personne a invité les autres. À l'ouverture au public : « à » + le courriel de contact.
export const A_QUI = "à la personne qui t'a invité";
// La base est arrêtée ou en panne : elle répond une page web ou une erreur générale.
const EN_PANNE = /<\/?[a-z!][^>]*>|is not valid JSON|JSON Parse error|JSON\.parse|upstream|gateway|internal( server)?( error)?$|service unavailable|schema cache\. Retrying|connection (slots|to)/i;

export function messageErreur(e: { message: string; code?: string | number }): string {
  return CODES[e.code ?? ''] ?? CONNUES[e.message] ?? MOTIFS.find(([re]) => re.test(e.message))?.[1] 
    ?? (EN_PANNE.test(e.message) ? 'Avisé ne répond pas en ce moment. Réessaie dans quelques minutes.'
      // Le code aide à trouver la cause ; le message de la base, lui, est en anglais et peut citer une donnée.
      : `Quelque chose n'a pas marché. Réessaie ; si ça recommence, envoie une capture d'écran ${A_QUI}. (code ${e.code || (/^\w{3,40}$/.test(e.message) ? e.message : 'inconnu')})`);
}
