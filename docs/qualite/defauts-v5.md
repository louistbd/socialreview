# Défauts trouvés (Qualité, 2026-12-22)

Revérifiés un par un après l'assemblage de Sécurité, Juridique, Design et Fonctions. Corrigés : 3, 7, 12. Encore là : tous les autres.
Essayés dans le navigateur, sauf 7 et 9, relus dans le code.

Trouvés sur la fausse base. Pas corrigés ici : la colonne « Pôle » dit chez qui. Pour reproduire : `npm run verifier` une fois, puis
un script avec `ouvrir(b, { connecte: true })` (voir `scripts/fausse-base.js`), ou l'appli lancée normalement pour les n° 1 et 4 à 6.

## Graves

**1. « En retard » et « les ordures » sont refusés comme des insultes.** Pôle Sécurité (filtre en base).
Noter quelqu'un comme coloc, écrire « Le loyer arrivait en retard », publier : « Ton texte contient un mot interdit ».
C'est l'avis le plus banal sur un coloc. `retard` est dans la liste comme insulte anglaise, `ordure` attrape aussi le pluriel.
Confirmé avec les migrations sur PostgreSQL. Même famille : « 1 place de parking » et « 12 côté cour » sont pris pour une adresse.
Piste : retirer `retard`, n'interdire `ordure` qu'au singulier, retirer `place` et `cote` des mots de rue ou exiger un nom après.

**2. Créer une « nouvelle fiche » avec un @ déjà noté remplace l'ancien avis sans prévenir.** Pôle Fonctions (`noter.tsx`).
Avoir un avis de prestataire sur @camille.exemple. Noter, taper un autre nom, « Créer la fiche », mettre ce @, choisir Prestataire,
publier. La base retrouve la fiche par son @ et met l'avis à jour : l'ancien texte est perdu. Piste : après la saisie du @, chercher la fiche
et la proposer.

## Moyens

**4. Un pseudo long pousse sa pastille hors de l'écran dans Moi, à 390 px.** Pôle Design (`Ecran` dans `ui.tsx`).
Pseudo `marie_tremblay_2004` (19 caractères, 20 permis). Avec 20 lettres larges, le pseudo lui-même est coupé.

**5. Le badge du palmarès sort de l'écran.** Pôle Design (`Etiquette` dans `ui.tsx`).
`/fiche/f1` à 320 px : « 2e place des colocs à Montréal, novembre 2026 » dépasse des deux côtés. Aussi à 390 px avec une ville au nom long.

**6. Sur une fiche à plusieurs rôles, « 1 avis » sort de la carte et la flèche disparaît à 320 px.** Pôle Fonctions (`fiche/[id].tsx`).
`/fiche/f1` à 320 px, ligne « Vendeur(se) ».

**8. Le texte de consentement au top est coupé (« … ») dans Moi, à 320 et 390 px.** Pôles Design et Juridique (`Ligne` limite le détail à 2 lignes).
On ne lit pas « visibles par tout le monde, même sans compte » à côté de l'interrupteur. La carte d'en dessous le dit en entier, mais elle
disparaît après « Pas maintenant ».

**9. Sans fichier `.env`, la page reste vide, sans explication.** Pôle Fonctions (`supabase.ts`).
Exporter sans `EXPO_PUBLIC_SUPABASE_URL` : page noire, « supabaseUrl is required » dans la console seulement.

## Légers

**10. Un compte exclu qui se réinscrit lit « Pseudo invalide, interdit ou déjà pris ».** Pôle Fonctions (`erreurs.ts`).
Supabase ne transmet pas la raison du refus. Piste : un message plus large, « Ce compte n'a pas pu être créé ».

**11. Le message « Merci, ton avis est publié » revient à chaque rechargement**, car `?publie=` reste dans l'adresse. Pôle Fonctions.

**13. Un admin qui bloque quelqu'un lit « Tu ne verras plus ses avis », mais il les voit encore** (l'admin voit tout). Pôle Fonctions.

## Rien à signaler

À 320, 390 et 1280 px : aucune page vide avec un `.env` rempli, aucune erreur dans la console, aucun autre débordement sur les écrans, les
étapes de Noter et les feuilles Signaler et Récupérer. Le format 1280 px n'a aucun défaut.
`/noter` sans compte : plus de page vide, l'invitation s'affiche en même temps que les autres écrans (téléphone simulé 4 fois plus lent :
1,5 s, contre 1,3 s pour `/charte`). Contraste : tous les textes dépassent 4,5 dans les deux modes.
Pas essayé : iOS et Android natifs, un vrai téléphone, Safari et Firefox.
