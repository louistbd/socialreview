# Défauts trouvés (Qualité, 2026-12-22)

**État après assemblage (Pilotage) : tout est corrigé.** Le n° 11 l'est depuis la 2e vague (Fonctions). Le n° 1 attend que la migration
`20261222110000_v5_filtre_mots.sql` soit appliquée à la vraie base. Les descriptions ci-dessous datent d'avant les corrections.
Qualité a réessayé chaque correction dans le navigateur (le n° 7 et le message du n° 13 : relus dans le code). `/noter` sans compte n'est plus
vide : l'invitation s'affiche. Contraste : tous les textes dépassent 4,5 en mode sombre et en mode clair.

Trouvés sur la fausse base. Pour reproduire : `npm run verifier` une fois, puis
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

**3. Un lien direct vers une note perd sa destination sans compte.** Pôle Fonctions (`noter.tsx`).
Sans compte, ouvrir `/noter?fiche=f1&role=coloc` : on arrive à la connexion, puis à l'accueil. Le bouton « Noter » d'une
fiche, lui, passe bien `suite`. Piste : faire pareil dans la redirection.

**4. Un pseudo long pousse sa pastille hors de l'écran dans Moi, à 390 px.** Pôle Design (`Ecran` dans `ui.tsx`).
Pseudo `marie_tremblay_2004` (19 caractères, 20 permis). Avec 20 lettres larges, le pseudo lui-même est coupé.

**5. Le badge du palmarès sort de l'écran.** Pôle Design (`Etiquette` dans `ui.tsx`).
`/fiche/f1` à 320 px : « 2e place des colocs à Montréal, novembre 2026 » dépasse des deux côtés. Aussi à 390 px avec une ville au nom long.

**6. Sur une fiche à plusieurs rôles, « 1 avis » sort de la carte et la flèche disparaît à 320 px.** Pôle Fonctions (`fiche/[id].tsx`).
`/fiche/f1` à 320 px, ligne « Vendeur(se) ».

**7. Après un avis à 2 étoiles ou moins, le bouton dit « C'est en ligne ».** Pôle Fonctions (`noter.tsx`).
C'est faux pendant 24 h ; l'écran suivant dit bien « Ton avis est enregistré ».

**8. Le texte de consentement au top est coupé (« … ») dans Moi, à 320 et 390 px.** Pôles Design et Juridique (`Ligne` limite le détail à 2 lignes).
On ne lit pas « visibles par tout le monde, même sans compte » à côté de l'interrupteur. La carte d'en dessous le dit en entier, mais elle
disparaît après « Pas maintenant ».

**9. Sans fichier `.env`, la page reste vide, sans explication.** Pôle Fonctions (`supabase.ts`).
Exporter sans `EXPO_PUBLIC_SUPABASE_URL` : page noire, « supabaseUrl is required » dans la console seulement.

## Légers

**10. Un compte exclu qui se réinscrit lit « Pseudo invalide ou déjà pris ».** Pôle Fonctions (`erreurs.ts`).
Supabase ne transmet pas la raison du refus. Piste : un message plus large, « Ce compte n'a pas pu être créé ».

**11. Le message « Merci, ton avis est publié » revient à chaque rechargement**, car `?publie=` reste dans l'adresse. Pôle Fonctions.

**12. La page est déclarée en anglais** (`<html lang="en">`) : un lecteur d'écran lit le français avec une voix anglaise et le navigateur peut
proposer de traduire. Un `public/index.html` avec `lang="fr-CA"` suffit (essayé en local).

**13. Un admin qui bloque quelqu'un lit « Tu ne verras plus ses avis », mais il les voit encore** (l'admin voit tout). Pôle Fonctions.

## Rien à signaler

À 320, 390 et 1280 px : aucune page vide avec un `.env` rempli, aucune erreur dans la console, aucun autre débordement sur les écrans, les
étapes de Noter et les feuilles Signaler et Récupérer. Le format 1280 px n'a aucun défaut.
Pas essayé : iOS et Android natifs, un vrai téléphone, Safari et Firefox.
