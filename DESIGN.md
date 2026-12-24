# Avisé : direction artistique (v7)

**v7 (2026-12-23)**. Louis, après la v6 (jaune, visages dessinés) : pas fan des images façon stickers, trop d'infos, on ne
comprend pas l'appli. Il veut quelque chose de proche d'Instagram : simple, lisible, responsive. L'historique (v3 à v6) est dans git.

## L'idée : l'appli s'efface

Avisé se lit comme une appli qu'on connaît déjà : un fil, des profils, cinq icônes. Rien à apprendre.

- **Blanc ou noir, et du texte.** Pas de dessin, pas de personnage, pas de grande surface de couleur.
- **La couleur vient des gens** : un avatar rond à initiales. La couleur sort du nom (`src/lib/avatar.ts`), pas de photo.
- **Le jaune, c'est la note** : les étoiles, le logo, et l'anneau des n° 1. Nulle part ailleurs.
- **Une idée par écran, une phrase au plus.** Le reste est à un toucher : dans une feuille, ou dans Réglages.

## Ce qu'on ne fait pas

- Une illustration, un emoji, une icône pour décorer une ligne ou un titre.
- Un sous-titre gris sous chaque titre, une explication que personne n'a demandée.
- Des cadres autour de tout. Un avis est séparé du suivant par un filet, une liste n'a ni cadre ni filet. `Note` (gris) pour ce qu'il
  faut vraiment lire, `Carte` seulement en modération.
- Des points médians entre les infos (« A · B · C »), des flèches « → », des tirets longs, des dégradés, des ombres.
- Des slogans, des phrases qui marcheraient pour n'importe quelle appli.
- Un graphique. Une note se dit avec un chiffre et des étoiles.

## Couleurs (`C` dans `src/components/ui.tsx`)

Les valeurs vivent dans `src/components/couleurs.ts` ; un écran ne lit que `C`.

| Jeton | Usage |
|---|---|
| `fond` / `feuille` | La page (`#FFFFFF` ou `#000000`) / une feuille qui monte |
| `haute` | Bouton secondaire, puce, champ de recherche, `Note`, survol |
| `bord` / `bordChamp` | Filets / contour d'un champ (3:1) |
| `texte` / `doux` / `faible` | Principal, secondaire, mentions |
| `bouton` / `surBouton` | Bouton plein : noir sur blanc, ou blanc sur noir |
| `jaune` / `etoileVide` | Les étoiles, l'anneau du n° 1 |
| `pastille` | Nouveaux avis, sur l'onglet Moi |
| `erreur` / `erreurFond` / `ok` | États |

`tests/couleurs.test.ts` vérifie les contrastes (WCAG 2.2 AA : 4,5 pour un texte, 3 pour un contour utile) : une couleur posée sur un
nouveau fond s'y ajoute. Le jaune sur le blanc n'atteint pas 3 : la note est donc toujours écrite en chiffres à côté des étoiles.

**Deux modes.** Web : `C.fond` vaut `var(--a-fond)`, le navigateur change de palette en direct. iOS et Android : le mode est lu à
l'ouverture, et reste sombre tant que `app.json` dit `"userInterfaceStyle": "dark"`. Avant de passer à `"automatic"`, donner un écran de
démarrage clair à `expo-splash-screen`, puis essayer sur un iPhone et un Android.

## Typographie (`F` et `T`)

**Instrument Sans**, partout, en trois graisses (libre, OFL). Une police chargée par graisse : Android ne choisit pas la graisse d'une police chargée.

| Rôle | Taille |
|---|---|
| `T.grand` : titre d'un écran ouvert par-dessus, accroche | 28 |
| `T.titre` : haut d'un onglet, nom sur un profil, étape de Noter | 22 |
| `T.section` | 17 |
| `T.corps` | 16 |
| `T.nom` (personne, demi-gras) / `T.label` | 15 |
| `T.doux` / `T.mention` | 14 / 13 |

## Navigation

- **Cinq icônes : Accueil, Chercher, Noter (« + »), Top, Moi.** « + » ouvre une feuille, ce n'est pas un onglet. Moi est l'avatar de la personne.
- **Trois largeurs** (`useLargeurBarre`) : téléphone, en bas, icônes seules ; à partir de 768 px, à gauche, icônes seules ; à partir de
  1160 px, à gauche avec les mots. Le contenu reste une colonne de 600 px. Le nom de chaque icône est toujours dit aux lecteurs d'écran.
- **iOS et Android : `NativeTabs`** (`src/app/(onglets)/_layout.tsx`), la vraie barre du système ; « + » est alors en haut de l'accueil.
  **Web : `_layout.web.tsx`** et `BarreOnglets`, parce que `NativeTabs` n'a pas de rendu web soigné.
- **Noter, Connexion et Carte story s'ouvrent par le bas.** Sur ordinateur, Noter est une boîte au centre, sur un voile.
- **Les menus et confirmations sont des feuilles** (`Feuille`).

## Écrans

| Écran | Fichier | L'essentiel |
|---|---|---|
| Accueil | `(onglets)/index.tsx` | Sans compte, à quoi ça sert d'abord : « Des avis sur les gens, comme sur les restos », une phrase, « Créer un compte » et « Se connecter ». Puis, pour tout le monde : les mieux notés du moment en rangée d'avatars (comme des stories), et « Avis à lire », le fil. Avec un compte, « Tu les connais ? » est glissé après le 2e avis : des gens à noter (`components/Suggestions.tsx`), seulement ceux qui ont dit oui, sans soi ni ceux qu'on a déjà notés. Le fil prend toutes les villes : trier par ville le viderait. **Jamais d'écran vide** : à moins de 3 avis à lire, les six tuiles de rôle pour noter ; sans aucun avis, trois avis inventés, chacun avec son étiquette « Exemple » (`lib/exemples.ts`). |
| Chercher | `(onglets)/chercher.tsx` | Un champ fixe en haut, une liste. Rien de tapé : « Vus récemment » (5 fiches, sur l'appareil, effaçables), des suggestions, puis les six tuiles de rôle, qui mènent au top. Sans compte, seulement les fiches récupérées, et on le dit. Pas de résultat : on propose de noter la personne. |
| Top | `(onglets)/top.tsx` | « Top du moment » : un onglet par rôle, une liste numérotée, à jour à chaque avis. Partout au départ, une ville si on veut. Le nombre d'avis est écrit, parce qu'il compte dans l'ordre. Moins de 3 personnes : les rangs qui restent disent « Place à prendre » ; personne : un avis d'exemple du rôle dessous. « Comment y entrer ? » ouvre les trois conditions. Jamais de classement des pires. |
| Moi | `(onglets)/moi.tsx` | Mon profil : avatar, avis donnés, fois utile ; ma fiche, puis mes avis. La question du top est posée une fois. En décembre et en janvier, « Ton année ». |
| Réglages | `reglages.tsx` | L'icône menu de Moi. Le top (coupé par défaut), modération, installer, donner son avis, les textes, comptes bloqués, mes données, déconnexion, suppression. |
| Fiche | `fiche/[id].tsx` | Un profil : avatar, nom, ville, qui gère la fiche ; Noter et « C'est toi ? » ; une rangée de notes, une par rôle, qui sert aussi de filtre. **Jamais de moyenne tous rôles confondus.** Puis les avis. Signaler et Bloquer sont dans « ··· ». |
| Noter | `noter.tsx` | Quatre étapes (voir plus bas). |
| Connexion | `connexion.tsx` | Deux onglets. Venu de Noter sans compte, on ouvre sur l'inscription. Le pseudo d'abord, puis le courriel et le mot de passe. Deux cases obligatoires : 18 ans ou plus, charte et conditions. Formulaire vide, le bouton reste vif : y toucher dit ce qu'il faut remplir. |
| Comment ça marche | `bienvenue.tsx` | Quatre points (`Principe`), les mêmes que dans la feuille « Avis modérés, droit de réponse » d'une fiche. Ne s'ouvre jamais tout seul. |
| Carte story | `story.tsx` | Une carte noire 9:16 à capturer : avatar, note (à partir de 3 avis), « Tu me mets combien ? ». |
| Demander un avis | `components/DemanderAvis.tsx` | Pour qui n'a pas encore de fiche : un lien qui ouvre « Nouvelle fiche » avec son nom et son @. |
| Écran d'accueil du téléphone | `components/Installer.tsx` | Une ligne dans Moi (sans compte) ou Réglages, jamais une fenêtre. Déjà installé, ou rien de sûr à dire : pas de ligne. |
| Version d'essai | `components/Essai.tsx` | Tout part avec `VERSION_ESSAI`. Étiquette à côté du logo, consigne à l'accueil et au-dessus de l'inscription jusqu'à « J'ai compris », « Donner mon avis sur Avisé ». Pas d'« Inviter un ami » pendant l'essai. |
| Une fiche parle de moi | `retrait.tsx` | Page publique, sans compte. « Pourquoi ? », « Quelle fiche ? », « Où te répondre ? ». « Elle me met en danger » affiche d'abord les numéros d'aide. |
| Modération | `admin.tsx` | Demandes de retrait, contestations, signalements (danger en tête), liens proposés, récupérations. |
| Mot de passe | `nouveau-mot-de-passe.tsx` | Ouvert par le lien reçu par courriel. Les jetons quittent l'adresse dès qu'ils sont lus. Déconnecte les autres appareils. |
| Charte, mentions, conditions | `charte.tsx`, `legal.tsx`, `conditions.tsx` | Les textes du pôle Juridique (`src/lib/textes.ts`), rendus par `Markdown`. |
| Supprimer ton compte | `supprimer-compte.tsx` | Page publique, sans compte (URL demandée par Google Play), liée depuis les mentions. |
| Page introuvable | `+not-found.tsx` | Une phrase et le retour à l'accueil. |
| Aperçu d'un lien | `public/apercu.png` | 1200 × 630 : l'accroche et un avis d'exemple. |

**Règle de visibilité** : sans compte, une fiche non récupérée affiche « Connecte-toi pour voir cette fiche », et la
recherche ne montre que les fiches récupérées.

**Les tuiles de rôle** (`components/TuilesRoles.tsx`) : un aplat de couleur, le rôle, une phrase. Ni icône ni dessin. Les couleurs sont celles
des avatars. Elles grandissent avec le téléphone quand elles sont seules à l'écran.

## Noter en quatre étapes

Des traits de progression en haut, le bouton toujours en bas de l'écran, au-dessus du clavier.

1. **Qui veux-tu noter ?** Un seul champ « Nom ou @ », et dessous les six tuiles de rôle : en toucher une change la question (« Ton coloc, c'est qui ? »), met le curseur dans le champ et saute l'étape 2. On touche une fiche, ou « Créer la fiche de « x » » : le nom, l'Instagram, la ville
   si on n'a pas d'@, et la case « Cette personne a 18 ans ou plus ». Étape sautée si on vient d'une fiche qui a déjà son @.
2. **Tu as connu Sacha comment ?** Les six rôles en liste, une phrase chacun ; toucher passe à la suite. Étape sautée si on vient avec un rôle.
3. **Sacha en coloc, c'était comment ?** Cinq grandes étoiles, au demi près. Le libellé décrit ce qui s'est passé, jamais la personne.
4. **Tu veux raconter ?** Ce qui s'est passé (facultatif), jusqu'à trois qualités, l'avertissement des 24 h si la note est de 2 ou moins.

Une note basse sans texte invite à donner des faits. Un sujet interdit donne un avertissement, jamais un refus : la modération tranche.

## Ce qui fait une appli

- **Retours haptiques** (`src/lib/haptique.ts`). Rien sur le web.
- **Squelettes** pendant les chargements, **tirer pour rafraîchir** sur les onglets et la fiche.
- **États vides qui invitent** (`Vide`) : chaque vide dit quoi faire et propose le bouton qui le fait.
- **Mouvement** : les feuilles montent, les étapes de Noter glissent (220 ms), et c'est tout. Rien si le système demande de réduire les animations.

## Téléphone, web installé

- **`public/index.html`** s'affiche avant le JavaScript : le fond de l'appli et la demi-étoile tout de suite, dans les deux modes. Du premier
  dessin à l'accueil, le fond ne change jamais (`accueil.essai.js`). Ses couleurs sont copiées de `couleurs.ts`.
- **Polices web** : `public/assets/polices/*.woff2`, déclarées dans `public/index.html` (`polices.web.ts` est vide). Ne pas les précharger :
  elles disputent le réseau au JavaScript.
- **Marges de l'iPhone** : expo-router 58 annonce des marges à zéro sur le web. `_layout.tsx` pose son propre `SafeAreaProvider`, sinon la
  barre du bas passe sous le trait de l'iPhone. Avec `viewport-fit=cover`. Ne pas utiliser `black-translucent`.
- **Hauteur** : `100dvh`, jamais `vh` : posé sur l'écran d'accueil d'un iPhone, `100vh` compte aussi la barre de l'heure (WebKit 316008). La
  page elle-même ne défile jamais ; si le clavier la laisse décalée, `_layout.tsx` la remet en place.
- **Au doigt** : rien à toucher sous 40 × 30 px, aucun texte sous 12 px (sauf sur la carte story, qui est une image). « Créer un compte » visible
  dès l'arrivée. `telephone.essai.js` le vérifie sur cinq tailles, `mise-en-page.essai.js` de 320 à 1280 px.
- **`public/manifest.webmanifest`** et `public/icones/` : la demi-étoile sur noir, une 512 « maskable », 180 pour iOS.
- **Titre de l'onglet** : `TITRES` dans `_layout.tsx` ; une fiche pose le sien avec `useTitre`. Tout nouvel écran s'y ajoute.

## Accessibilité

- **Web : `accessibilityState` ne sort pas** (react-native-web l'ignore). Ajouter aussi `aria-checked`, `aria-selected`,
  `aria-pressed` ou `aria-current`, comme dans `Puce`, `Case` et `Barres`.
- **Titres** : le titre d'écran est de niveau 1 ; étaler `NIVEAU_2` sur un titre de section fait à la main.
- **Rien de cliquable dans une case à cocher** ou un bouton : le lien va à côté.
- **Grande taille de texte** : pas de hauteur fixe autour d'un texte ; `MAX_TITRE` limite seulement les grands titres.

## La voix

On écrit comme on parle à un ami. Tutoiement, phrases courtes, droit au but. Chaque phrase apprend quelque chose ; sinon, on l'enlève.

- Le vide dit quoi faire. Les erreurs disent quoi faire. Un bouton dit ce qui va se passer.
- Dans une erreur, un retrait, un signalement ou la modération, on est simple et sérieux.
- On note un rôle : « Sacha en coloc », « comme proprio », « pour ses ventes » (`COMME_ROLE`), jamais « Sacha est… ».
- Pas de doublet « vendeur(se) » : on nomme la chose (« Vente », « Achat », « Service »).

## Composants (`src/components/`)

- `couleurs.ts` : les deux palettes. `ui.tsx` : jetons, `Ecran` (`tete` : le haut fixe d'un onglet ; `titre` : un écran ouvert par-dessus),
  `Bouton`, `DeuxBoutons`, `BoutonIcone`, `Action` (lien souligné), `Onglets`, `Champ`, `Case`, `Puce`, `Groupe` et `Ligne`, `Section`,
  `Note`, `Squelette`, `Vide`, `Erreur`, `Info`, `Feuille`.
- `Avatar.tsx`, `Profil.tsx` (le haut d'un profil et ses colonnes de chiffres), `AvisCard.tsx` (un avis comme une publication ; avec `fiche`, la
  personne notée est en tête, sinon l'auteur).
- `Barres.tsx` : barre du bas, barre de gauche, `useOuvrirNoter`.
- `Etoiles.tsx`, `Signaler.tsx` (motifs et numéros d'aide), `ChoixVille.tsx`, `Liens.tsx` (pages d'explication), `Principe.tsx`, `Markdown.tsx`,
  `Icone.tsx`, `Logo.tsx`.

## En attente

- **Carte story** : aujourd'hui, on fait une capture d'écran. Une vraie image demande `react-native-view-shot` et `expo-sharing`.
