# Avisé — direction artistique (v5)

**v5 (2026-12-22, pôle Design)** : mode clair, couleur portée par les gens, accueil qui montre un avis, Top en podium,
accessibilité du web réparée. L'identité ne change pas. Ce qui suit est à jour ; l'historique de la v3 est dans git.

Base posée le 2026-12-18 pour la v3. La direction « Ambre nocturne », décidée le 2026-12-17, est
gardée. Ce qui change, c'est la forme : Avisé est maintenant une vraie appli mobile, avec des onglets, des titres
larges, des feuilles qui montent du bas et un parcours Noter en quatre étapes. Sources :
`docs/produit/v3-cahier-des-charges.md` et l'étude des applis de référence `docs/produit/recherche-v3.md`, dont les
arbitrages l'emportent sur le cahier. Captures : `docs/design/captures-v3/`.

## Le sujet

On note une **expérience vécue avec une vraie personne**. Deux choses doivent se sentir en même temps : le geste de
noter doit être un petit plaisir, et la page doit inspirer confiance, parce qu'on parle de quelqu'un d'identifiable.
La critique de Louis sur la v2 (« la page web d'un mec qui l'a développée, vide, sans caractère ») fixe le cap :
des écrans pleins, une voix, et les conventions d'une appli de téléphone.

## Ambre nocturne, en bref

- **L'ambre veut dire « tu agis ».** Les étoiles que tu donnes, le bouton qui publie, la puce choisie, le champ actif.
  Le reste est neutre. Sur un écran, un seul bouton ambre plein au maximum.
- **Les étoiles sont la signature**, dessinées en vecteur : contour fin vide, ambre plein donné.
- **Sombre ou clair selon le téléphone** (voir « Deux modes »).
- **La couleur vient des gens** : le décor reste neutre, les pastilles sont vives. Pas de couleur par rôle ni par section.
- **Le logo est la demi-étoile** du pôle Identité (`<Logo />`, guide `docs/design/identite-v3.md`), en haut de l'accueil à 26 px, sans texte « Avisé » à côté. La voix et les micro-copies suivent ce guide (« courriel », « Publier mon avis », « C'est en ligne »).
- **Des initiales, pas de photos.** Chaque personne a un monogramme sur une teinte vive tirée de son nom
  (`Monogramme`). Pas de photo de profil : on ne rend personne plus identifiable que nécessaire.

## Couleurs (`C` dans `src/components/ui.tsx`)

Les valeurs vivent dans `src/components/couleurs.ts`. Un écran ne lit que `C`, jamais un code couleur en dur.

| Jeton | Sombre | Clair | Usage |
|---|---|---|---|
| `fond` | `#0E0E10` | `#F5F5F3` | Fond des écrans |
| `barre` | `#151518` | `#FFFFFF` | Barre d'onglets, feuilles |
| `carte` | `#1C1C21` | `#FFFFFF` | Cartes, groupes, champs |
| `haute` | `#2A2A31` | `#E8E7E3` | Surface pressée, marches du podium, barres vides |
| `bord` | `#36363E` | `#DAD8D2` | Filets |
| `bordChamp` | `#75726B` | `#86837B` | Contour d'un champ (3:1 : on voit où écrire) |
| `texte` / `doux` / `faible` | `#F3F1EC` / `#B3B0A8` / `#9C9992` | `#17161A` / `#504D47` / `#625F58` | Principal, secondaire, mentions |
| `accent` | `#F5B53F` | `#7F5000` | **Texte et icônes** d'action : foncé en clair, sinon illisible |
| `surAccent` | `#1B1405` | `#FFFFFF` | Texte sur un aplat `accent` |
| `ambre` / `surAmbre` | `#F5B53F` / `#1B1405` | les mêmes | **Aplats** : bouton plein, puce choisie, logo, marche n° 1 |
| `accentFond` | `#2E2512` | `#FFEFC9` | Invitations, avertissements doux |
| `etoile` / `etoileTrait` | `#F5B53F` | `#F7B32B` / `#A86C00` | Étoile donnée ; en clair, un contour foncé la détache du blanc |
| `erreur` / `erreurFond` / `ok` | `#FF7B6E` / `#2E1917` / `#7FCF9C` | `#B3261E` / `#FCE8E6` / `#1B7341` | États |

Pastilles : 8 teintes (`TEINTES`), les mêmes dans les deux modes, initiales en blanc (5,2:1 au moins).

## Deux modes

- **Web** : `C.fond` vaut `var(--a-fond)`. Le navigateur change de palette en direct, sans perdre une saisie en cours.
- **iOS et Android** : le mode est lu à l'ouverture et gardé tant que l'appli n'est pas relancée. Il reste sombre tant que
  `app.json` dit `"userInterfaceStyle": "dark"`. Avant de passer à `"automatic"` :
  1. donner un écran de démarrage clair à `expo-splash-screen` (fond et image ; l'actuel, noir, clignoterait avant une appli claire) ;
  2. construire une version et l'essayer sur un iPhone et un Android : barre d'état, clavier, onglets, changement de mode en cours de route.
  Lu dans le code installé et la configuration générée (`expo prebuild`) : rien ne s'y oppose. Jamais essayé sur un téléphone.
- **Carte story** : sombre sur le web (forcé dans `_layout.tsx`), parce que la note y ressort bien mieux. Elle suivrait le mode clair
  sur téléphone : lisible, mais la note devient brune.

Tous les textes respectent WCAG 2.2 AA dans les deux modes (4,5:1), les contours utiles et les étoiles 3:1. Une information n'est jamais portée par la couleur seule.

## Typographie (`F` et `T`)

**Instrument Sans** seule, une police chargée par graisse (Android ne choisit pas la graisse d'une police chargée).

| Rôle | Taille / interligne | Graisse |
|---|---|---|
| `T.grand` : titre large d'onglet, accroche de l'accueil | 34 / 40 | demi, −1 |
| `T.titre` : titre d'étape, nom sur la fiche | 30 / 36 | demi, −0,8 |
| `T.section` | 19 / 24 | demi |
| `T.corps` | 16 / 22 | normal |
| `T.doux` | 14 / 20 | normal |
| `T.mention` | 13 / 18 | normal |
| Note d'une fiche | 52 / 58 | demi, chiffres tabulaires |

## Navigation

- **Quatre onglets en bas : Accueil, Top, Chercher, Moi.** Noter n'est pas un onglet (l'étude : un onglet « + »
  pousse à noter n'importe qui). On note depuis le bouton ambre de l'accueil, le bouton au bas du Top, la fiche de la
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
| Accueil | `(onglets)/index.tsx` | Sans compte : « Coloc, proprio, vendeur : lis les avis avant de dire oui. », la recherche, le bouton ambre, puis **un exemple d'avis** (personne inventée, annoncée comme exemple). Avec un compte, le titre est court et l'exemple disparaît. Ensuite les n° 1 du mois et les avis récents ; s'il n'y a rien, les six rôles en tuiles, qui ouvrent Noter. À partir de 1200 px, l'exemple et « On parle de toi » passent dans une colonne à droite. Sans compte, « Fait pour être juste » dit en trois points ce qui protège la personne notée : seulement des règles que l'appli applique vraiment. Quatre avis récents, puis « Voir plus d'avis ». Le champ de recherche ouvre Chercher avec le curseur déjà dans le champ. |
| Top | `(onglets)/top.tsx` | Une phrase qui dit la règle et les jours restants, le choix du rôle, puis **un vrai podium** (2, 1, 3 sur des marches). Vide, le podium reste dessiné : « Les trois places sont à prendre », et les trois étapes pour y entrer. Plein : l'avis sur le n° 1, la suite de la liste, puis les mêmes étapes. Jamais de classement des pires. |
| Chercher | `(onglets)/chercher.tsx` | Un champ « Nom ou @ » et les trois façons de trouver quelqu'un. Sans compte, seulement les fiches récupérées, et on le dit sans ce mot. Pas de résultat : on propose de noter la personne. |
| Moi | `(onglets)/moi.tsx` | Ma fiche, lien Note-moi, carte story, interrupteur « Apparaître dans le top » (coupé par défaut, une carte pose la question une fois), mes avis, comptes bloqués, réglages, puis mes données et la déconnexion, enfin la suppression du compte. En décembre et en janvier, « Ton année » mène à la carte de l'année. |
| Fiche | `fiche/[id].tsx` | Monogramme, nom, badge « Fiche récupérée ». Note, histogramme des notes de ½ à 5 (façon Letterboxd), qualités les plus citées, badges du palmarès. Ligne de confiance discrète qui ouvre « Comment ça marche ». Avis en lignes denses séparées par des filets, triés par Utile ; un compte de moins de 7 jours porte la puce « Nouveau compte ». Les relations Date et Ex s'affichent « Relation perso ». Signaler et Bloquer sont dans des menus « ··· », jamais en bouton rouge. |
| Noter | `noter.tsx` | Quatre étapes (voir plus bas). |
| Connexion | `connexion.tsx` | Contrôle segmenté Se connecter / Créer un compte. Venu de Noter sans compte : on dit pourquoi il faut un compte et on ouvre sur l'inscription. L'inscription commence par le pseudo, la seule chose qu'on choisit (champ plus haut, « Tes avis seront signés … ») ; le courriel et le mot de passe suivent, une aide courte sous chacun. Les liens de lecture sont gris et soulignés, l'ambre reste au bouton, et l'essentiel sur les données se lit juste au-dessus du bouton, avant de l'activer. Deux cases obligatoires : 18 ans ou plus, et « J'ai lu et j'accepte la charte et les conditions d'utilisation ». Formulaire vide, le bouton reste vif : y toucher dit ce qu'il faut remplir. |
| Demander un avis | `components/DemanderAvis.tsx` | Pour qui n'a pas encore de fiche (Accueil, Moi, Chercher sans résultat) : un lien qui ouvre « Nouvelle fiche » avec son nom et son @. Sans ça, quelqu'un qui cherche son nom dans une base vide n'a que « Noter » soi-même. |
| Écran d'accueil du téléphone | `components/Installer.tsx` | Une ligne dans Moi, jamais une fenêtre. Le navigateur propose l'installation : la ligne l'ouvre. iPhone, ou Android sans proposition : trois étapes dans une feuille. Déjà installé, ou rien de sûr à dire : pas de ligne. |
| Version d'essai | `components/Essai.tsx` | Tout part avec `VERSION_ESSAI`. Étiquette à côté du logo (sous le logo dans la barre latérale), consigne dans la page et jamais en fenêtre, « Donner mon avis sur Avisé » en haut des Réglages. Pas d'« Inviter un ami » pendant l'essai. |
| Aperçu d'un lien | `public/apercu.png` | 1200 × 630. L'essentiel tient dans le carré du milieu : WhatsApp recadre. |
| Mot de passe | `nouveau-mot-de-passe.tsx` | Ouvert par le lien « Mot de passe oublié ? » reçu par courriel. Sur le web, les jetons du lien quittent l'adresse dès qu'ils sont lus (recharger la page demande donc un nouveau lien). Dit quel compte va changer, demande 8 caractères, puis déconnecte les autres appareils ; si ça échoue, on dit que le mot de passe est bien changé et on propose de réessayer. |
| Carte story | `story.tsx` | Une carte 9:16 à capturer et le bouton « Partager mon lien ». Sous 3 avis, pas de note : « Note-moi. » en grand et cinq étoiles vides. |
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
2. **À quel titre** : un des 6 rôles, obligatoire ; toucher un rôle passe à la suite. L'étape est sautée si on vient avec un
   rôle (« Note ton proprio », ou le rôle affiché sur une fiche).
3. **La note** : « Comment était Sacha comme coloc ? », les étoiles au centre, demi-étoiles, et un libellé qui décrit l'expérience, jamais la personne.
4. **Un mot** : jusqu'à trois qualités, « Un mot » facultatif, puis l'aperçu exact
   de l'avis, l'avertissement des 24 h si la note est de 2 ou moins, trois garanties et la charte.

Après la publication, la fiche propose de noter quelqu'un d'autre ou d'inviter un ami.

Aucun champ n'a de texte d'exemple : le v2 « ex. Camille Tremblay » est supprimé partout.

## Ce qui fait une appli

- **Retours haptiques** (`src/lib/haptique.ts`, `expo-haptics`) : choix d'une étoile, d'une puce, Utile, publication
  réussie ou en erreur. Rien sur le web.
- **Squelettes** pendant les chargements (`Squelette`, `SqueletteLigne`), **tirer pour rafraîchir** sur les onglets et
  la fiche (`Ecran onRefresh`), rechargement au retour sur un onglet.
- **États vides qui invitent** (`Vide`) : chaque vide dit quoi faire et propose le bouton qui le fait.
- **Transitions** : feuilles et modales qui montent, étapes de Noter qui glissent (220 ms). Tout s'éteint si le système
  demande de réduire les animations (`useMoinsDeMouvement`, et `prefers-reduced-motion` sur le web).
- **Zones sûres** sur tous les écrans, **cibles de 44 px** au minimum, focus visible au clavier sur le web
  (`:focus-visible`).

## Boutons et pastille

- **Un bouton secondaire se voit partout** : dans une `Carte` ou une `Feuille`, il passe tout seul à `haute`. Rien à faire dans l'écran.
- **Nouveaux avis** : pastille ambre sur l'onglet Moi (`useNouveauxAvis`), « 9+ » au plus. Elle s'éteint quand on a vu sa fiche.

## Page web de départ et site installable

- **`public/index.html`** s'affiche avant le JavaScript : fond et demi-étoile tout de suite, jamais un écran blanc. Il porte aussi la
  description, `theme-color` dans les deux modes, le manifeste et l'icône d'écran d'accueil iOS. Ses couleurs sont copiées de `couleurs.ts`.
- **Polices web** : `public/assets/polices/*.woff2`, déclarées dans `public/index.html` et pas chargées par `expo-font`
  (`polices.web.ts` est vide). Ne pas les précharger : elles disputent le réseau au JavaScript et le titre arrive plus tard (mesuré).
- **`public/manifest.webmanifest`** et `public/icones/` : icônes 192 et 512, une 512 « maskable » (l'étoile tient dans le cercle), 180 pour iOS.
- **Titre de l'onglet** : `TITRES` dans `_layout.tsx` ; une fiche pose le sien avec `useTitre`. Tout nouvel écran s'y ajoute.

## Accessibilité

- **Web : `accessibilityState` ne sort pas** (react-native-web l'ignore). Ajouter aussi `aria-checked`, `aria-selected`,
  `aria-pressed` ou `aria-current`, comme dans `Puce`, `Case` et `Barres`.
- **Titres** : le titre d'écran est de niveau 1 ; étaler `NIVEAU_2` sur un titre de section fait à la main.
- **Rien de cliquable dans une case à cocher** ou un bouton : le lien va à côté.
- **Grande taille de texte** : pas de hauteur fixe autour d'un texte ; `MAX_TITRE` limite seulement les grands titres.

## La voix

Tutoiement, phrases courtes, verbes simples. Le vide est une invitation, pas une excuse : « Personne n'a encore parlé
de Camille Exemple. Tu connais Camille ? ». Les erreurs disent quoi faire. Les boutons disent ce qui va se passer, et le
même mot revient après : « Publier » donne « Publié ».

## Composants (`src/components/`)

- `couleurs.ts` : les deux palettes. `Podium.tsx`, `Roles.tsx` (tuiles et icônes des six rôles).
- `ui.tsx` : jetons ; `Ecran`, `Bouton` (plein, secondaire, discret, danger ; en cours, réussi), `BoutonIcone`, `Action`,
  `Champ`, `Case`, `Puce`, `Etiquette`, `Monogramme`, `Groupe` et `Ligne` (listes groupées façon réglages iOS),
  `Section`, `Squelette`, `Vide`, `Erreur`, `Info`, `Feuille`.
- `Points` (dans `ui.tsx`) : trois ou quatre choses à savoir, sans carte, parce qu'il n'y a rien à toucher.
- `Barres.tsx` : barre d'onglets web, barre latérale ordinateur, `useOuvrirNoter`.
- `AvisCard.tsx` : un avis en carte ou en ligne (`plat`). Avec `fiche`, la personne notée est en tête et l'auteur signe en bas. Rôle, qualités, réponse, Utile et menu « ··· ».
- `Etoiles.tsx`, `Signaler.tsx` (motifs et numéros d'aide), `ChoixVille.tsx` (puce ville et feuille de recherche),
  `Markdown.tsx`, `Icone.tsx`, `Logo.tsx` (pôle Identité).

## En attente

- **Carte story** : aujourd'hui, on fait une capture d'écran. Une vraie image demande `react-native-view-shot` et
  `expo-sharing`.
