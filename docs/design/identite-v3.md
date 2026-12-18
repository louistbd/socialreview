# Avisé : guide de marque (v3)

Pôle Identité, 2026-12-18. Ce guide complète `DESIGN.md` (« Ambre nocturne ») : il ne change ni les jetons
ni les composants, il donne à l'appli un logo, une icône et une voix.

Fichiers sources : `docs/design/identite-v3/` (SVG). Comparaison des quatre pistes : `identite-v3/planche.png`.

![Planche des quatre pistes](identite-v3/planche.png)

## 1. Les pistes

| Piste | Symbole | Logo-mot | Idée |
|---|---|---|---|
| **A · Guillemets** | `«★»` : une étoile ambre entre deux guillemets français | « Avisé » | L'avis rapporté, le bouche-à-oreille : « ce qu'on dit de quelqu'un ». Les guillemets français signent une appli d'ici. |
| **B · Demi-étoile** | une étoile coupée en deux : moitié gauche ambre, moitié droite blanc cassé | « avisé », accent ambre | La note à la demi-étoile près. Un avis n'est ni tout blanc ni tout noir. |
| **C · Regard** | un œil en amande dont la pupille est une étoile | « AVISÉ » espacé | Se renseigner avant de rencontrer, garder l'œil ouvert. |

Fichiers par piste : `piste-<nom>-symbole.svg`, `-complet.svg`, `-icone.svg` (1024 px), `-favicon.svg` (48 px,
vérifié à 16 px).

### Ce que chaque piste donne en petit

- **A** : à 1024 px, c'est la plus singulière. À 16 px, les quatre chevrons se fondent : il faut une version
  réduite à un chevron par côté (`piste-a-guillemets-favicon.svg`). C'est donc deux dessins au lieu d'un, et la
  forme, trois fois plus large que haute, se perd dans le carré d'une icône.
- **B** : la forme tient dans le carré et reste lisible à 16 px. Elle se reconnaît d'abord à sa silhouette
  d'étoile, puis à la coupure entre les deux couleurs.
- **C** : lisible à 16 px, mais le trait de l'œil devient gris et l'étoile se réduit à un point.

### La piste du Pilotage : D · Accent-étoile

La recherche v3 (`docs/produit/recherche-v3.md`, § 7) recommande une autre piste : l'accent du « é » remplacé
par une petite étoile ambre à 4 branches inclinée de 20°, un grand « é » en icône, l'étoile seule en favicon.
Elle est dessinée pour la comparer (`piste-d-accent-etoile-*.svg`, 4ᵉ ligne de la planche).

**Ce qui est bon** : tout part du nom. Le « é » est la lettre qui rend « avisé » français, et l'étoile y est
posée sans symbole à côté. Le logo-mot seul suffit, ce qui va bien dans l'en-tête de l'accueil.

**Pourquoi elle n'est pas retenue** :
1. **L'étoile à 4 branches est le symbole de l'IA.** Depuis 2024, Gemini, Copilot et la plupart des boutons
   « générer » ont adopté cette étincelle. Une appli d'avis humains et signés qui la porterait aurait l'air
   d'un outil d'IA : c'est le cliché générique qu'il faut éviter.
2. **Elle crée deux familles d'étoiles.** Les notes de l'appli ont 5 branches, le logo en aurait 4. La
   demi-étoile, elle, est l'étoile des notes.
3. **L'accent perd son sens.** Une étoile n'a pas de pente : en petit, on lit « avisė » ou « avisè », pas
   « avisé ». Pour un nom français, l'accent compte.
4. **Deux marques au lieu d'une.** L'icône est un « é » et le favicon une étoile seule : on n'apprend pas un
   signe, on en apprend deux. En 16 px, l'étincelle inclinée ressemble à une tache.
5. **Une lettre seule sur fond sombre**, c'est l'icône par défaut de beaucoup d'applis.

**Sur la critique de la demi-étoile** (« moitié pleine, moitié contour, générique ») : elle vise une
demi-étoile en contour, comme l'icône `star_half` de Material, qui disparaît en petit. La nôtre est pleine des
deux côtés, ambre et blanc cassé, et le « é » ambre du logo-mot la relie au nom. Le risque d'une forme connue
reste réel : c'est pour ça que la coupure, les couleurs et l'accent ambre ne doivent jamais varier (§ 2).

**La bulle-étoile** (une branche en queue de bulle) n'a pas été dessinée : le Pilotage relève lui-même qu'elle
évoque une messagerie, et une bulle est le premier cliché des applis d'avis.

Ce que la piste D apporte quand même : le logo-mot « avisé » doit pouvoir vivre seul. Il le peut ici,
puisque l'accent ambre porte déjà la couleur de la note.

### Le choix : **B · Demi-étoile**

1. **On comprend ce que c'est.** Louis disait qu'« on ne sait pas ce que c'est ». Une étoile, c'est une note.
   Une demi-étoile, c'est la note d'Avisé, de 0,5 à 5. Personne d'autre ne met la demi-étoile au centre.
2. **C'est le produit lui-même.** Le composant `Etoiles` remplit déjà les étoiles de la gauche, en ambre. Le
   logo, c'est la demi-étoile de l'écran Noter. On le reconnaît sans l'avoir appris.
3. **Ça défend la vision.** On note des gens sans leur accord : la marque doit dire « nuance et justesse »,
   pas « jugement » ni « surveillance ». La moitié blanche dit qu'on ne tranche pas en entier.
   La piste C a été écartée pour cette raison : un œil qui regarde des gens qui n'ont rien demandé, c'est
   exactement le reproche qu'on veut éviter.
4. **Un seul dessin pour toutes les tailles,** de l'icône de 1024 px au favicon de 16 px, sans version réduite.
5. **Deux couleurs, qui ont un sens.** L'ambre veut toujours dire « ce que tu donnes » (`DESIGN.md`). Dans le
   logo, c'est la moitié donnée. L'accent ambre du « é » fait le lien entre le symbole et le mot.

## 2. Le logo

### Construction

- **Étoile** : cinq branches dodues (creux à 50 % du rayon, comme l'étoile de l'appli), pointes arrondies. Elle
  est coupée sur l'axe vertical, sans espace entre les deux moitiés.
- **Logo-mot** : « avisé » en minuscules, Instrument Sans demi-gras (600), approche −1,5 %, converti en tracés.
  L'accent aigu est ambre, le reste blanc cassé.
- **Logo complet** : la hauteur de l'étoile va de la ligne de base au sommet de l'accent. L'espace entre
  l'étoile et le « a » mesure 34 % de cette hauteur.

### Versions

| Version | Fichier | Usage |
|---|---|---|
| Complet, couleur | `piste-b-demi-etoile-complet.svg` | En-tête d'accueil, écran de connexion, site, presse |
| Symbole, couleur | `piste-b-demi-etoile-symbole.svg` | Icône, avatar des réseaux, favicon, petits espaces |
| Une couleur | `<Logo couleur="…" />` | Sur l'ambre (en `#1B1405`), en gravure, sur une photo. La moitié droite passe à 40 %. |
| Android monochrome | `android-monochrome.svg` | Icônes à thème d'Android 13 et plus (même règle à 40 %) |

### Fichiers de l'appli

| Fichier | Taille | Source | Règle suivie |
|---|---|---|---|
| `assets/images/icon.png` | 1024 × 1024 | `icone.svg` | Fond plein `#0E0E10` sans transparence ni coins arrondis : le système applique son masque. L'étoile occupe 53 % de la largeur. |
| `android-icon-foreground.png` | 1024 × 1024, transparent | `android-foreground.svg` | Le canevas fait 108 dp. Tout le dessin tient dans le cercle de sécurité de 66 dp (rayon 313 px) : le point le plus éloigné est à 290 px du centre. Fond `#0E0E10` réglé dans `app.json`. |
| `android-icon-monochrome.png` | 1024 × 1024, transparent | `android-monochrome.svg` | Même cadrage, blanc et alpha seulement. |
| `splash-icon.png` | 1024 × 1024, transparent | `splash.svg` | Affiché à 120 px de large sur `#0E0E10` (`imageWidth`). |
| `icon-ios-dark.png` | 1024 × 1024, transparent | `ios-sombre.svg` | Icône sombre d'iOS 18 et plus : le système pose son propre fond sombre (`ios.icon.dark`). `ios.icon.light` reprend `icon.png`. |
| `icon-ios-tinted.png` | 1024 × 1024, transparent | `ios-teinte.svg` | Icône teintée : niveaux de gris que le système colore. Moitié gauche blanche, moitié droite grise (`#7A7A7A`). |
| `favicon.png` | 48 × 48 | `favicon.svg` | Carré arrondi sombre, pour rester lisible sur un onglet clair comme sombre. |

Pour régénérer après une retouche d'un SVG (l'outil n'est pas une dépendance de l'appli) :

```bash
D=docs/design/identite-v3; I=assets/images; R="npx --yes @resvg/resvg-js-cli --no-system-font"
$R --fit-width 1024 $D/icone.svg $I/icon.png
$R --fit-width 1024 $D/android-foreground.svg $I/android-icon-foreground.png
$R --fit-width 1024 $D/android-monochrome.svg $I/android-icon-monochrome.png
$R --fit-width 1024 $D/splash.svg $I/splash-icon.png
$R --fit-width 1024 $D/ios-sombre.svg $I/icon-ios-dark.png
$R --fit-width 1024 $D/ios-teinte.svg $I/icon-ios-tinted.png
$R --fit-width 48 $D/favicon.svg $I/favicon.png
```

Si l'étoile ou le mot changent, recopier aussi les tracés dans `src/components/Logo.tsx`.

### Zone de protection

![Zone de protection](identite-v3/zone-de-protection.svg)

- Autour du logo complet, laisser un vide d'au moins **x = la moitié de la hauteur du logo** (le carré ambre
  du schéma). Aucun texte, bord d'écran ni autre image n'entre dans cette zone.
- Autour du symbole seul, laisser un vide d'au moins **un quart de sa taille**.
- **Tailles minimales** : symbole, 16 px. Logo complet, 20 px de haut (90 px de large). En dessous, utiliser
  le symbole seul.

### Dans l'appli : `<Logo />`

```tsx
import { Logo } from '@/components/Logo';

<Logo />                                   // logo complet, 32 px de haut
<Logo variante="symbole" taille={24} />    // demi-étoile seule
<Logo taille={28} couleur="#1B1405" />     // une couleur, par exemple sur un fond ambre
```

- `taille` est la hauteur en px. Le symbole est carré, et le logo complet est 4,5 fois plus large que haut.
- Le composant est une image accessible (`accessibilityRole="image"`, `accessibilityLabel="Avisé"`).
  Ne pas ajouter de texte « Avisé » à côté pour les lecteurs d'écran.
- Pour la session Interface : le logo complet en haut de l'Accueil (24 à 28 px) peut remplacer le titre en texte.

### Ce qu'il ne faut pas faire

- Mettre l'ambre à droite ou les deux moitiés de la même couleur : la demi-étoile devient une étoile pleine.
- Séparer les deux moitiés, les décaler ou les faire tourner.
- Contourer l'étoile, lui ajouter une ombre, une lueur ou un dégradé.
- Recomposer « avisé » dans une autre police, en gras 700 ou en capitales, ou retirer l'accent.
- Mettre l'accent d'une autre couleur que l'ambre, sauf dans la version d'une seule couleur.
- Poser le logo couleur sur un fond clair : la moitié blanche disparaît. Sur fond clair, utiliser la
  version d'une seule couleur en `#0E0E10`.
- Mettre l'étoile dans une bulle, un cercle ou un écusson, ou l'entourer de petites étoiles décoratives.
- Utiliser la demi-étoile comme note réelle d'une personne : dans les écrans, une note se lit avec
  `Etoiles`, jamais avec le logo.

## 3. Couleur signature

L'**ambre `#F5B53F`** reste la couleur signature. Il est chaud, se voit sur un fond nocturne et ne ressemble
ni au jaune Snapchat, ni à l'orange d'Amazon, ni au rouge des applis de rencontre. On ne le change pas.

| Nom | Valeur | Usage |
|---|---|---|
| Ambre | `#F5B53F` | Moitié gauche du logo, accent du « é », étoiles données, bouton principal |
| Ambre survol / pressé | `#F8C25E` / `#DDA136` | États du bouton (déjà dans `ui.tsx`) |
| Sur ambre | `#1B1405` | Texte et logo d'une seule couleur posés sur l'ambre (10,1:1) |
| Ambre voilé | `#2A2216` (ambre à 12 % sur le fond) | Fond d'une pastille « Top du mois », d'un badge (proposition) |
| Ambre profond | `#8A5A00` | **Proposition** pour les supports clairs (fiche Store, presse, courriel) : texte ambre sur blanc à 5,9:1 |
| Nuit | `#0E0E10` | Fond de l'icône, du démarrage et de la carte story |
| Blanc cassé | `#F3F1EC` | Moitié droite du logo, logo-mot |

**Règle** : l'ambre reste rare. Sur un écran, il n'y a qu'un bouton ambre et les étoiles données. Une page
toute ambre perd le sens « ce que tu donnes ».

**Propositions pour la session Interface** (à elle de décider, `ui.tsx` n'est pas modifié ici) :
- garder Instrument Sans : le logo-mot est dessiné avec, donc la marque et l'interface parlent la même
  langue. Une autre police décalerait le logo de l'appli ;
- ajouter `ambreVoile: '#2A2216'` aux jetons pour les badges du top, plutôt qu'un ambre plein qui ferait
  concurrence au bouton.

## 4. Voix

Avisé parle comme quelqu'un de Montréal qui a du jugement : direct, chaleureux, jamais moqueur.

- **On tutoie**, en français standard d'ici : « courriel », « magasiner », pas de joual forcé ni d'anglicisme
  gratuit.
- **On parle de l'expérience, jamais de la personne.** « Ça s'est mal passé » oui, « c'est quelqu'un de
  mauvais » non.
- **Court.** Une phrase, au besoin deux. Le verbe d'abord sur les boutons.
- **Honnête sur ce qui est public** : on dit qui verra quoi, et quand.
- **Pas de point d'exclamation en série ni d'émoji** dans l'interface. Une seule étoile, la nôtre.
- **Épicène** quand c'est possible (« la personne », « tu me connais ? ») plutôt que les points médians.

| Moment | Texte |
|---|---|
| Bouton principal de Noter | **Publier mon avis** |
| Question au-dessus des étoiles | **Comment ça s'est passé ?** |
| Recherche sans résultat | **Personne à ce nom pour l'instant.** Vérifie l'orthographe, ou cherche son @Insta. |
| Avis publié | **C'est en ligne.** Merci : ton avis aide la prochaine personne à mieux choisir. |
| Avis de 2 ★ ou moins publié | **Publié demain à 14 h.** D'ici là, tu peux encore le modifier. |
| Erreur réseau | **Impossible de joindre Avisé.** Vérifie ta connexion, puis réessaie. · Bouton : **Réessayer** |
| Invitation « Récupère ta fiche » | **On parle de toi sur Avisé ?** Récupère ta fiche pour voir chaque avis et en contester un si besoin. · Bouton : **Récupérer ma fiche** |
| Partage « Note-moi » | **Tu me connais ? Note-moi sur Avisé.** Ça prend trente secondes. |
| Top du mois vide | **Le top de décembre se joue encore.** Il faut 5 avis dans le mois pour y entrer. |
| Signalement envoyé | **Merci, c'est transmis.** On vérifie chaque signalement. |
| Placeholder du commentaire | Raconte ce que tu as vécu. Les faits, pas les insultes. |
| Porte d'entrée | Avisé est réservé aux 18 ans et plus. |

## 5. Slogans

1. **« Le bouche-à-oreille, signé. »**
2. « La note, à la demi-étoile près. »
3. « Avant de rencontrer, renseigne-toi. »

**Choix : « Le bouche-à-oreille, signé. »** Il dit ce qu'est l'appli (ce qu'on dit des gens, comme entre amis)
et ce qui la rend défendable : chaque avis porte le nom de son auteur. Le n° 2 explique le logo, mais il parle
de la mécanique, pas de la promesse : on le garde pour la fiche Store et l'écran Noter. Le n° 3 sonne comme une
appli de surveillance avant un rendez-vous, et il ferait de chaque personne notée un danger possible.

## 6. Carte story « Note-moi »

![Carte story](identite-v3/carte-story.png)

Source : `identite-v3/carte-story.svg` (1080 × 1920). La personne ci-dessus est fictive.

- **Réservée aux fiches récupérées**, générée depuis l'onglet Moi : la personne partage sa propre fiche.
- **Pas de photo de la personne**, puisque l'appli n'en a pas. Le nom porte la carte.
- Contenu, de haut en bas : le logo, « NOTE-MOI », le nom, le @Insta et la ville, les étoiles (à la
  demi-étoile, comme le logo), la note en grand, le nombre d'avis, les 3 qualités les plus citées, le badge du
  top s'il existe, puis l'appel « Cherche @… sur Avisé » sur l'ambre.
- **Zones sûres d'Instagram** : rien d'important dans les 270 px du haut ni les 340 px du bas, que
  recouvrent le nom du compte et la barre de réponse.
- Si la personne n'a pas de @Insta, l'appel devient « Cherche Camille R. sur Avisé ». Avec moins de 3 avis, on
  n'affiche pas la note, seulement « Note-moi sur Avisé » : une note sur un ou deux avis ne veut rien dire.
- La session Interface la construit (rendu dans l'appli, puis partage). Ce SVG en est la maquette.
