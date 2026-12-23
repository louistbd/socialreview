# Avisé : direction artistique (v6)

**v6 (2026-12-23)**, après le premier essai. Les amis de Louis ont dit deux choses : on ne comprend pas tout de suite
le principe, et ça ressemble à un site fait à la chaîne par une IA. La v6 répond aux deux : une présentation qu'on joue
au lieu de la lire, et une identité qui n'appartient qu'à Avisé. L'historique (v3 à v5) est dans git.

## L'idée : le trombinoscope

On note des **gens**. Alors Avisé montre des gens : chaque nom donne un visage dessiné, toujours le même, et chaque
personne a sa **vignette**, comme dans un album à collectionner : cadre blanc, portrait, note dans le coin, nom sur une
bande noire. C'est le seul geste fort. Tout le reste est sobre.

- **Le visage sort du nom, et de rien d'autre** (`src/lib/visage.ts`). Les peaux n'existent pas (bleu, rose, vert), les
  accessoires tombent au hasard, sans rien de religieux ni de genré : le portrait ne dit rien de la vraie personne.
- **Une vraie personne garde son visage quelle que soit sa note.** L'humeur (`humeur`) ne sert qu'aux personnages inventés
  de la présentation. On ne dessine jamais quelqu'un « penaud » parce qu'il est mal noté.
- **Pas de photo** : on ne rend personne plus identifiable que nécessaire.
- **La couronne** est au n° 1 du mois, et à personne d'autre.

## Ce qu'on ne fait pas

La liste des signes qui font « fait à la chaîne ». Avant d'ajouter un écran, la relire.

- Une petite icône filaire dans un rond pâle, à côté de chaque ligne. Une ligne de liste n'a pas d'icône.
- Des encadrés teintés pour tout ce qu'on veut dire. Un titre et un paragraphe suffisent ; `Note` (gris) pour un avertissement.
- Des cartes identiques à perte de vue. La carte est pour un avis, pas pour une section.
- Une étiquette au-dessus d'un titre, un sous-titre gris sous chaque titre, un mot en couleur dans une phrase.
- Des points médians entre les infos (« A · B · C »), des flèches « → », des tirets longs, des dégradés.
- « Trois façons de… », « pas X, mais Y », les slogans, les phrases qui marcheraient pour n'importe quelle appli.
- Un fondu vers le haut sur chaque bloc. Un seul mouvement par écran, et il raconte quelque chose.

## Couleurs (`C` dans `src/components/ui.tsx`)

Jaune, noir, blanc. Toutes les autres couleurs viennent des visages. Les valeurs vivent dans `src/components/couleurs.ts` ;
un écran ne lit que `C`.

| Jeton | Sombre | Clair | Usage |
|---|---|---|---|
| `jaune` / `surJaune` | `#FFCF1A` / `#111111` | les mêmes | **Une surface** : le haut des onglets, la présentation, la carte story |
| `fond`, `carte`, `barre` | `#000000` | `#FFFFFF` | Fond, cartes, barre du bas |
| `haute` | `#202020` | `#F0F0F0` | Pressé, bouton secondaire, `Note` |
| `bord` / `bordChamp` | `#383838` / `#8C8C8C` | `#DEDEDE` / `#767676` | Filets / contour d'un champ (3:1) |
| `texte` / `doux` / `faible` | `#FFFFFF` / `#C6C6C6` / `#9E9E9E` | `#111111` / `#454545` / `#666666` | Principal, secondaire, mentions |
| `bouton` / `surBouton` | `#FFCF1A` / `#111111` | `#111111` / `#FFFFFF` | Bouton plein : jaune sur le noir, noir sur le blanc |
| `etoile` / `etoileTrait` | `#FFCF1A` | `#FFCF1A` / `#111111` | En clair, un contour noir détache l'étoile du blanc |
| `erreur` / `erreurFond` / `ok` | `#FF8A7A` / `#331512` / `#6FD19A` | `#C22A1C` / `#FCE9E6` / `#17794A` | États |

**Sur le jaune**, les deux modes sont pareils. `<SurJaune.Provider value>` le dit aux composants : `Bouton`, `Action`, `Champ`,
`Puce`, `Etoiles`, `Logo` et `Info` y passent en noir et blanc tout seuls. `Ecran` le pose sur son `bandeau`.

`tests/couleurs.test.ts` vérifie les contrastes : une couleur posée sur un nouveau fond s'y ajoute.

## Deux modes

- **Web** : `C.fond` vaut `var(--a-fond)`. Le navigateur change de palette en direct, sans perdre une saisie en cours.
- **iOS et Android** : le mode est lu à l'ouverture et gardé tant que l'appli n'est pas relancée. Il reste sombre tant que
  `app.json` dit `"userInterfaceStyle": "dark"`. Avant de passer à `"automatic"` :
  1. donner un écran de démarrage clair à `expo-splash-screen` (fond et image ; l'actuel, noir, clignoterait avant une appli claire) ;
  2. construire une version et l'essayer sur un iPhone et un Android : barre d'état, clavier, onglets, changement de mode en cours de route.
  Lu dans le code installé et la configuration générée (`expo prebuild`) : rien ne s'y oppose. Jamais essayé sur un téléphone.
- **Carte story** : l'écran autour de la carte est sombre sur le web (forcé dans `_layout.tsx`). La carte, elle, est jaune partout.
- **Le haut du téléphone** (heure, batterie) prend la couleur du haut de l'écran : jaune sur les onglets, la couleur de la personne
  sur une fiche, le fond ailleurs. `_layout.tsx` et `fiche/[id].tsx` changent `theme-color`.

Tous les textes respectent WCAG 2.2 AA dans les deux modes (4,5:1), les contours utiles et les étoiles 3:1. Une information n'est jamais portée par la couleur seule.

## Typographie (`F` et `T`)

**Passion One** pour les titres, les notes et les noms sur les vignettes : grasse, serrée, elle tient en grand et se reconnaît.
**Instrument Sans** pour tout ce qu'on lit. Une police chargée par graisse (Android ne choisit pas la graisse d'une police chargée).
Les deux sont libres (OFL, `public/assets/polices/LICENCE.txt`).

| Rôle | Taille | Police |
|---|---|---|
| `T.grand` : titre d'écran, accroche | 46, rétrécit pour un long pseudo | Passion One |
| `T.titre` : étape de Noter, nom sur la fiche | 38 | Passion One |
| `T.section` | 26 | Passion One |
| `T.corps` | 16 | Instrument Sans |
| `T.doux` / `T.mention` | 14 / 13 | Instrument Sans |
| Note d'une fiche | 64 (un rôle), 40 (une ligne par rôle) | Passion One |

## Navigation

- **Quatre onglets en bas : Accueil, Top, Chercher, Moi.** Noter n'est pas un onglet (l'étude : un onglet « + »
  pousse à noter n'importe qui). On note depuis le bouton noir de l'accueil, le bouton au bas du Top, la fiche de la
  personne ou la barre latérale sur ordinateur.
- **iOS et Android : `NativeTabs`** (`expo-router/native-tabs`, `src/app/(onglets)/_layout.tsx`), donc la vraie barre
  du système, avec SF Symbols et Material, et qui se replie au défilement sur iOS.
- **Web : onglets JS** (`_layout.web.tsx`) avec notre barre `BarreOnglets`, parce que `NativeTabs` n'a pas de rendu
  web soigné. À partir de 900 px, la barre du bas disparaît au profit de `BarreLaterale` (logo, onglets, bouton
  « Noter quelqu'un »), et le contenu reste une colonne centrée de 600 px.
- **Titres larges** dans chaque onglet (`Ecran plein titre=…`), comme les applis iOS.
- **Noter, Connexion et Carte story s'ouvrent par le bas** (`presentation: 'modal'`, `slide_from_bottom`). Sur le web,
  Noter est un `transparentModal` : sur ordinateur, c'est une boîte de 600 px au centre, sur un voile.
- **Les menus et confirmations sont des feuilles** (`Feuille`) : elles montent du bas sur téléphone et se centrent
  sur ordinateur.

## Écrans

| Écran | Fichier | L'essentiel |
|---|---|---|
| Présentation | `bienvenue.tsx` | S'ouvre une fois, à la première visite de l'accueil, jamais par-dessus un lien reçu. Trois étapes qu'on joue, une idée et une phrase chacune : noter la vaisselle de Sacha (la pile et sa tête changent), voir la moyenne bouger sur sa vignette, le podium du mois (sa place dépend de la note donnée). « Passer » mène à l'accueil. Les règles de l'essai sont à l'accueil et au-dessus de l'inscription, jusqu'à « J'ai compris ». On la retrouve dans Moi et en bas de l'accueil. Rien n'est envoyé ni gardé. |
| Accueil | `(onglets)/index.tsx` | Sans compte : « Ton futur coloc a quelle note ? », trois vignettes inventées en éventail (`Eventail`), la recherche, « Noter quelqu'un ». Tout ça tient sans défiler, même sur un petit téléphone : l'éventail rapetisse. Avec un compte : « Tu cherches qui ? ». Ensuite les n° 1 du mois en vignettes couronnées, les derniers avis, les six rôles en objets, puis ce qu'on peut faire quand on est noté. Rien à montrer : les rôles d'abord, et un exemple d'avis annoncé comme inventé. |
| Top | `(onglets)/top.tsx` | Le podium (2, 1, 3 sur des marches noires) posé au bord du jaune, une vignette par marche. Vide, les places restent dessinées en pointillé et l'écran dit comment y entrer. Jamais de classement des pires. |
| Chercher | `(onglets)/chercher.tsx` | Un champ dans le jaune et une phrase utile. Sans compte, seulement les fiches récupérées, et on le dit. Pas de résultat : on propose de noter la personne. |
| Moi | `(onglets)/moi.tsx` | Mon visage sur le bord du jaune. Ma fiche, demander un avis, carte story, « Apparaître dans le top » (coupé par défaut, la question est posée une fois), mes avis, comptes bloqués, réglages, puis mes données, la déconnexion et la suppression du compte. En décembre et en janvier, « Ton année » mène à la carte de l'année. |
| Fiche | `fiche/[id].tsx` | Une affiche de bord à bord aux couleurs de la personne, le nom sur la bande noire. **Jamais de moyenne tous rôles confondus** : un seul rôle, sa note en grand dans le coin ; plusieurs, une ligne par rôle. Histogramme de ½ à 5, qualités les plus citées, places au palmarès, avis triés par Utile (« nouveau compte » avant 7 jours). Après une publication, un bandeau jaune passe au-dessus de l'affiche. Signaler et Bloquer sont dans des menus « ··· ». |
| Noter | `noter.tsx` | Quatre étapes (voir plus bas). |
| Connexion | `connexion.tsx` | Deux onglets soulignés, Se connecter et Créer un compte. Le visage se dessine pendant qu'on tape son pseudo. Venu de Noter sans compte : on dit pourquoi il faut un compte et on ouvre sur l'inscription. L'inscription commence par le pseudo, la seule chose qu'on choisit (champ plus haut, « Tes avis seront signés … ») ; le courriel et le mot de passe suivent, une aide courte sous chacun. Les liens de lecture sont gris et soulignés, et l'essentiel sur les données se lit juste au-dessus du bouton, avant de l'activer. Deux cases obligatoires : 18 ans ou plus, et « J'ai lu et j'accepte la charte et les conditions d'utilisation ». Formulaire vide, le bouton reste vif : y toucher dit ce qu'il faut remplir. |
| Demander un avis | `components/DemanderAvis.tsx` | Pour qui n'a pas encore de fiche (Accueil, Moi, Chercher sans résultat) : un lien qui ouvre « Nouvelle fiche » avec son nom et son @. Sans ça, quelqu'un qui cherche son nom dans une base vide n'a que « Noter » soi-même. |
| Écran d'accueil du téléphone | `components/Installer.tsx` | Une ligne dans Moi, jamais une fenêtre. Le navigateur propose l'installation : la ligne l'ouvre. iPhone, ou Android sans proposition : trois étapes dans une feuille. Déjà installé, ou rien de sûr à dire : pas de ligne. |
| Version d'essai | `components/Essai.tsx` | Tout part avec `VERSION_ESSAI`. Étiquette à côté du logo (sous le logo dans la barre latérale), consigne dans la page et jamais en fenêtre, « Donner mon avis sur Avisé » en haut des Réglages. Pas d'« Inviter un ami » pendant l'essai. |
| Aperçu d'un lien | `public/apercu.png` | 1200 × 630 : « Ton coloc, tu lui mets combien ? » et les trois vignettes de l'accueil. |
| Mot de passe | `nouveau-mot-de-passe.tsx` | Ouvert par le lien « Mot de passe oublié ? » reçu par courriel. Sur le web, les jetons du lien quittent l'adresse dès qu'ils sont lus (recharger la page demande donc un nouveau lien). Dit quel compte va changer, demande 8 caractères, puis déconnecte les autres appareils ; si ça échoue, on dit que le mot de passe est bien changé et on propose de réessayer. |
| Carte story | `story.tsx` | Une carte 9:16 à capturer et le bouton « Partager mon lien ». « Tu me mets combien ? » et la vignette de la personne. La note n'y est qu'à partir de 3 avis. |
| Une fiche parle de moi | `retrait.tsx` | Page publique, sans compte. Trois questions courtes en titres : « Pourquoi ? », « Quelle fiche ? », « Où te répondre ? ». Le champ du lien ne se montre que si on vient d'une fiche ou si on le demande. « Elle me met en danger » affiche d'abord les numéros d'aide. |
| Modération | `admin.tsx` | Demandes de retrait en tête, seulement s'il y en a (danger bordé de rouge). Une file vide tient sur une ligne. Contestations ensuite, puis signalements (danger en tête) avec « Expulser » l'auteur, liens proposés, récupérations. |
| Charte, mentions, conditions | `charte.tsx`, `legal.tsx`, `conditions.tsx` | Les textes du pôle Juridique (`src/lib/textes.ts`), rendus par `Markdown`. Le courriel de contact est visible dans Moi dès qu'il est rempli. |
| Page introuvable | `+not-found.tsx` | Une adresse inconnue : une phrase et le retour à l'accueil. |
| Supprimer ton compte | `supprimer-compte.tsx` | Page publique, sans compte (URL demandée par Google Play), liée depuis les mentions. |

**Règle de visibilité** : sans compte, une fiche non récupérée affiche « Connecte-toi pour voir cette fiche », et la
recherche ne montre que les fiches récupérées.

## Noter en quatre étapes

Une barre de progression en haut, le bouton toujours en bas de l'écran, au-dessus du clavier.

1. **Qui** : un seul champ « Nom ou @ ». On touche une fiche existante, ou « Créer la fiche de « x » ». La nouvelle
   fiche demande le nom, l'Instagram (préfixe « @ », pas d'icône), la ville si on n'a pas d'@ (puce, Montréal par
   défaut), et la case « Cette personne a 18 ans ou plus ». Une fiche « nom » sans @ peut recevoir un @ : c'est une
   proposition que la modération valide. L'étape est sautée si on vient d'une fiche qui a déjà son @.
2. **Tu as connu Sacha comment ?** : six phrases avec leur objet dessiné (« On a vécu ensemble », « Je louais son logement »…),
   obligatoire ; toucher une phrase passe à la suite. L'étape est sautée si on vient avec un rôle.
3. **La note** : « Sacha en coloc, c'était comment ? ». Sa vignette est là, et la note s'y inscrit pendant qu'on règle les
   étoiles. Le libellé décrit ce qui s'est passé (« Ça s'est bien passé »), jamais la personne.
4. **Tu veux raconter ?** : jusqu'à trois qualités, « Ce qui s'est passé » facultatif, puis l'aperçu exact de l'avis,
   l'avertissement des 24 h si la note est de 2 ou moins, et en une phrase ce que la personne verra et pourra faire.

Après la publication, la fiche propose de noter quelqu'un d'autre ou d'inviter un ami.

Aucun champ n'a de texte d'exemple : le v2 « ex. Camille Tremblay » est supprimé partout.

## Ce qui fait une appli

- **Retours haptiques** (`src/lib/haptique.ts`, `expo-haptics`) : choix d'une étoile, d'une puce, Utile, publication
  réussie ou en erreur. Rien sur le web.
- **Squelettes** pendant les chargements (`Squelette`, `SqueletteLigne`), **tirer pour rafraîchir** sur les onglets et
  la fiche (`Ecran onRefresh`), rechargement au retour sur un onglet.
- **États vides qui invitent** (`Vide`) : chaque vide dit quoi faire et propose le bouton qui le fait.
- **Mouvement** : feuilles et modales qui montent, étapes de Noter qui glissent (220 ms), éventail de l'accueil qui s'ouvre, vignettes
  qui se posent sur le podium (3e, 2e, puis 1re), assiettes qui tombent dans la présentation. Tout s'éteint si le système
  demande de réduire les animations (`useMoinsDeMouvement`, et `prefers-reduced-motion` sur le web).
- **Zones sûres** sur tous les écrans, **cibles de 44 px** au minimum, focus visible au clavier sur le web
  (`:focus-visible`).

## Boutons et pastille

- **Un bouton secondaire se voit partout** : dans une `Carte` ou une `Feuille`, il passe tout seul à `haute`. Rien à faire dans l'écran.
- **Nouveaux avis** : pastille sur l'onglet Moi (`useNouveauxAvis`), « 9+ » au plus. Elle s'éteint quand on a vu sa fiche.

## Page web de départ et site installable

- **`public/index.html`** s'affiche avant le JavaScript : fond jaune et demi-étoile tout de suite, jamais un écran blanc. Il porte aussi la
  description, `theme-color` dans les deux modes, le manifeste et l'icône d'écran d'accueil iOS. Ses couleurs sont copiées de `couleurs.ts`.
- **Polices web** : `public/assets/polices/*.woff2`, déclarées dans `public/index.html` et pas chargées par `expo-font`
  (`polices.web.ts` est vide). Ne pas les précharger : elles disputent le réseau au JavaScript et le titre arrive plus tard (mesuré).
- **`public/manifest.webmanifest`** et `public/icones/` : icônes 192 et 512, une 512 « maskable » (l'étoile tient dans le cercle), 180 pour iOS.
- **Bas de l'écran sur iPhone** : `viewport-fit=cover`, et la page, le fond et la barre du bas ont la même couleur. Sans ça, une bande
  d'une autre couleur reste sous la barre quand Avisé est ajouté à l'écran d'accueil. Ne pas utiliser `black-translucent`.
- **Hauteur** : `100dvh`, jamais `vh`. Posé sur l'écran d'accueil d'un iPhone, `100vh` compte aussi la barre de l'heure : l'appli dépasse, la barre
  du bas est coupée et tout glisse sous le doigt (WebKit 316008). La page elle-même ne défile jamais ; si le clavier la laisse décalée,
  `_layout.tsx` la remet en place.
- **À l'ouverture** : du jaune jusqu'au premier écran, jamais du blanc ni un bout d'accueil qui disparaît. À la première visite, la présentation se
  télécharge en même temps que l'accueil (`_layout.tsx`). Son bouton reste en bas de l'écran, hors du défilement.
- **Au doigt** : rien à toucher sous 40 × 30 px, aucun texte sous 12 px, « Noter quelqu'un » visible dès l'arrivée. `tests/navigateur/telephone.essai.js`
  le vérifie sur cinq tailles de téléphone.
- **Titre de l'onglet** : `TITRES` dans `_layout.tsx` ; une fiche pose le sien avec `useTitre`. Tout nouvel écran s'y ajoute.

## Accessibilité

- **Web : `accessibilityState` ne sort pas** (react-native-web l'ignore). Ajouter aussi `aria-checked`, `aria-selected`,
  `aria-pressed` ou `aria-current`, comme dans `Puce`, `Case` et `Barres`.
- **Titres** : le titre d'écran est de niveau 1 ; étaler `NIVEAU_2` sur un titre de section fait à la main.
- **Rien de cliquable dans une case à cocher** ou un bouton : le lien va à côté.
- **Grande taille de texte** : pas de hauteur fixe autour d'un texte ; `MAX_TITRE` limite seulement les grands titres.

## La voix

On écrit comme on parle à un ami. Tutoiement, phrases courtes, un vrai détail plutôt qu'une promesse : « La vaisselle date de
septembre », pas « une expérience insatisfaisante ». Chaque phrase apprend quelque chose ; sinon, on l'enlève.

- L'humour est dans les exemples inventés. Dans une erreur, un retrait, un signalement ou la modération, on est simple et sérieux.
- Le vide dit quoi faire. Les erreurs disent quoi faire. Un bouton dit ce qui va se passer.
- On note un rôle : « Sacha en coloc », « comme proprio », « pour ses ventes » (`COMME_ROLE`), jamais « Sacha est… ».
- Pas de doublet « vendeur(se) » : on nomme la chose (« Vente », « Achat », « Service »).

## Composants (`src/components/`)

- `couleurs.ts` : les deux palettes.
- `Visage.tsx` : `Vignette` (l'image d'Avisé), `Portrait` (sans nom ni note), `Trombine` (rond, dans une liste), `Buste`, `Motif`.
- `Objets.tsx` : les objets des six rôles (vaisselle, clé, vélo, billets, camion, ballon), chacun sur sa tuile de couleur : sans elle, le trait noir disparaît en mode sombre. `Roles.tsx` : les six tuiles à toucher.
- `Podium.tsx`, `Eventail.tsx`.
- `ui.tsx` : jetons ; `Ecran` (`bandeau` dans le jaune, `affiche` de bord à bord), `SurJaune`, `Bouton` (plein, secondaire, discret,
  danger), `BoutonIcone`, `Action` (lien souligné), `Champ`, `Case`, `Puce`, `Etiquette`, `Groupe` et `Ligne`, `Section`, `Note`,
  `Squelette`, `Vide`, `Erreur`, `Info`, `Feuille`.
- `Barres.tsx` : barre d'onglets web, barre latérale ordinateur, `useOuvrirNoter`.
- `AvisCard.tsx` : un avis en carte ou en ligne (`plat`). Avec `fiche`, la personne notée est en tête et l'auteur signe en bas. Rôle, qualités, réponse, Utile et menu « ··· ».
- `Etoiles.tsx`, `Signaler.tsx` (motifs et numéros d'aide), `ChoixVille.tsx` (puce ville et feuille de recherche),
  `Markdown.tsx`, `Icone.tsx`, `Logo.tsx` (pôle Identité).

## En attente

- **Carte story** : aujourd'hui, on fait une capture d'écran. Une vraie image demande `react-native-view-shot` et
  `expo-sharing`.
