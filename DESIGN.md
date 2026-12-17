# Avisé — direction artistique

Décidée le 2026-12-17 avec la refonte de l'écran Noter (chantier 3). Elle remplace « Nuit blanche » du chantier 1 et
s'applique à toute l'appli, puisque tous les écrans lisent les mêmes jetons (`src/components/ui.tsx`).

## Le sujet

On note une **expérience vécue avec une vraie personne**. Deux choses doivent se sentir en même temps : le geste de
noter doit être un petit plaisir, et la page doit inspirer confiance, parce qu'on parle de quelqu'un d'identifiable.

## Trois directions explorées

| Direction | Idée | Verdict |
|---|---|---|
| **Signal** : graphite froid, accent vert acide, police mono pour les chiffres | Précis, « tech » | Écartée. Le noir et un seul vert acide est le look par défaut des interfaces générées, et sa froideur va mal à une appli sur des gens. |
| **Velours** : fond prune profond, accent abricot, titres en serif | Chaleureux, intime, façon appli de rencontre | Écartée. Elle fait penser au dating, et la serif sur fond sombre tire vers le luxe plutôt que vers la confiance. |
| **Ambre nocturne** : anthracite profond, blanc cassé chaud, un seul accent ambre | La lumière d'une étoile dans la nuit | **Retenue.** |

### Pourquoi Ambre nocturne

- **L'accent a une fonction, pas un rôle décoratif.** L'ambre veut dire « ton jugement » : les étoiles que tu donnes,
  le bouton qui publie, le champ où tu écris, la case que tu coches. Tout ce qui est ambre, c'est toi qui agis.
  Le reste de l'interface est neutre.
- **Les étoiles sont la signature.** Une étoile à cinq branches légèrement arrondie, dessinée en vecteur : contour
  fin quand elle est vide, ambre plein quand elle est donnée. On la reconnaît sans voir le logo.
- **Sombre uniquement.** L'identité est sombre : l'appli ne suit plus le mode clair du téléphone
  (`userInterfaceStyle: "dark"`). Un seul thème bien fini vaut mieux que deux à moitié.

## Couleurs (`C` dans `ui.tsx`)

React Native n'a pas de variables CSS : les jetons sémantiques sont les clés de l'objet `C`, utilisées par tous les écrans.

| Jeton | Valeur | Usage | Contraste |
|---|---|---|---|
| `fond` | `#0E0E10` | Fond des écrans | — |
| `carte` | `#1A1A1E` | Champs, cartes, surfaces | — |
| `haute` | `#24242A` | Surface pressée, ligne survolée | — |
| `bord` | `#2E2E34` | Contours très discrets (1 px) | — |
| `texte` | `#F3F1EC` | Texte principal (blanc adouci, chaud) | 17,1 sur fond |
| `doux` | `#A8A59E` | Texte secondaire | 7,8 sur fond |
| `faible` | `#8C8982` | Placeholders, mentions | 5,0 sur carte |
| `accent` | `#F5B53F` | Étoiles données, bouton principal, focus, sélection | 10,6 sur fond |
| `surAccent` | `#1B1405` | Texte sur l'ambre | 10,1 sur accent |
| `etoileVide` | `#6F6C66` | Contour des étoiles vides | 3,7 sur fond (≥ 3 requis) |
| `erreur` | `#FF7B6E` | Erreurs | 7,6 sur fond |
| `ok` | `#7FCF9C` | Validation (toujours avec une icône et un texte) | 9,3 sur carte |

Tous les contrastes de texte respectent WCAG 2.2 AA (4,5:1). Une information n'est jamais portée par la couleur
seule : une erreur a une icône et un texte, une case cochée a une coche.

## Typographie (`F` et `T` dans `ui.tsx`)

**Instrument Sans**, gardée du chantier 1. Geist, Manrope et Plus Jakarta Sans ont été comparées : Geist est
devenue la police de toutes les applis « façon Linear », Manrope et Plus Jakarta celles des modèles de sites. Instrument
Sans est une grotesque un peu serrée, nette en petit et caractérielle en grand, et elle est déjà chargée.

| Rôle | Taille / interligne | Graisse | Approche |
|---|---|---|---|
| Titre d'écran | 30 / 36 | demi (600) | −0,8 |
| Titre de section | 19 / 24 | demi | −0,2 |
| Texte courant, champs | 16 / 22 | normal (400) | 0 |
| Labels | 15 / 20 | moyen (500) | 0 |
| Secondaire | 14 / 20 | normal | 0 |
| Mentions | 13 / 18 | normal | 0 |
| Bouton | 17 / 22 | demi | −0,1 |

Peu de gras : le 700 n'est plus utilisé dans les nouveaux composants. La hiérarchie vient de la taille, de la
couleur (`texte` / `doux` / `faible`) et de l'espace.

## Espace et formes

- Grille de 4 px. Marges d'écran : 20 px jusqu'à 374 px de large, 24 px au-delà.
- Entre deux sections : 40 px. Entre un titre de section et son contenu : 16 px. Entre deux champs : 20 px.
- Rayons : 14 px pour les champs et le bouton, 999 px pour les petites pastilles. Pas de carte dans une carte.
- Pas d'ombre. La profondeur vient des trois niveaux de surface (`fond` → `carte` → `haute`).
- Zones tactiles : 44 × 44 px minimum. Hauteur des champs : 52 px. Bouton : 56 px.

## Mouvement

- 150 à 220 ms, courbe de sortie. Le focus d'un champ change le contour en 150 ms.
- Étoiles : petit rebond (ressort) sur l'étoile touchée, sans dépasser 1,18×.
- Tout s'éteint si le téléphone demande de réduire les animations (`AccessibilityInfo.isReduceMotionEnabled`).

## Composants réutilisables (`src/components/`)

- `Champ` : label toujours visible au-dessus, mention « facultatif » discrète, icône ou préfixe, états focus,
  valide, invalide, désactivé, chargement, texte d'aide et compteur.
- `Case` : case à cocher personnalisée. Toute la ligne est cliquable, et elle reste une vraie case pour les lecteurs
  d'écran.
- `Bouton` : plein ambre, pressé, désactivé (gris, sans opacité trompeuse), en cours, réussi.
- `Etoiles` : affichage (au dixième) et saisie (demi-étoiles, glisser le doigt, clavier, lecteur d'écran).
- `Icone` : les quelques icônes vectorielles utiles (retour, Instagram, lieu, coche, alerte, bouclier). Une icône
  n'apparaît que si elle aide à comprendre.

## Écran Noter

Une seule page, en trois temps séparés par l'espace et la typographie (pas par des cartes) :

1. **Qui** : nom, Instagram, ville, confirmation des 18 ans.
2. **Ton expérience** : les étoiles, au centre, avec un libellé qui décrit l'expérience, jamais la personne.
3. **Ton avis** : le commentaire, puis « Ce qui sera public » avec l'aperçu exact de l'avis, la charte, et le bouton.

On a écarté le parcours en deux étapes : il ajoute un écran et un bouton « Suivant » pour un formulaire qui tient en
une page. Le bouton n'est pas collé en bas de l'écran : sur mobile, il cacherait le commentaire et le compteur quand
le clavier est ouvert. À sa place, une ligne au-dessus du bouton dit ce qu'il reste à remplir.

Sur ordinateur (900 px et plus), deux colonnes : le formulaire à gauche, l'aperçu et ce qui sera public à droite,
qui reste visible pendant qu'on écrit.
