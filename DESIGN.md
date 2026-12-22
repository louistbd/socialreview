# Avisé — direction artistique (v3)

Mise à jour le 2026-12-18 pour la v3 (pôle Interface). La direction « Ambre nocturne », décidée le 2026-12-17, est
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
- **Sombre uniquement** (`userInterfaceStyle: "dark"`).
- **Le logo est la demi-étoile** du pôle Identité (`<Logo />`, guide `docs/design/identite-v3.md`), en haut de l'accueil à 26 px, sans texte « Avisé » à côté. La voix et les micro-copies suivent ce guide (« courriel », « Publier mon avis », « C'est en ligne »).
- **Des initiales, pas de photos.** Chaque personne a un monogramme sur une teinte sourde tirée de son nom
  (`Monogramme`). Pas de photo de profil : on ne rend personne plus identifiable que nécessaire.

## Couleurs (`C` dans `src/components/ui.tsx`)

| Jeton | Valeur | Usage |
|---|---|---|
| `fond` | `#0E0E10` | Fond des écrans |
| `barre` | `#141417` | Barre d'onglets, barre latérale, feuilles |
| `carte` | `#1A1A1E` | Champs, groupes de lignes, cartes |
| `haute` | `#24242A` | Surface pressée, barres vides de l'histogramme |
| `bord` | `#2E2E34` | Filets (1 px) |
| `texte` | `#F3F1EC` | Texte principal (17,1:1 sur fond) |
| `doux` | `#A8A59E` | Texte secondaire (7,8:1) |
| `faible` | `#8C8982` | Mentions (5,0:1 sur carte) |
| `accent` | `#F5B53F` | Ton action (10,6:1 sur fond) |
| `accentFond` | `#2A2213` | Fond des invitations et des avertissements doux |
| `surAccent` | `#1B1405` | Texte sur l'ambre (10,1:1) |
| `erreur` / `erreurFond` | `#FF7B6E` / `#2A1716` | Erreurs, actions destructrices, signalements graves |
| `ok` | `#7FCF9C` | Validation, « Fiche récupérée » |
| `voile` | `rgba(0,0,0,.6)` | Derrière une feuille ou la boîte Noter sur ordinateur |

Tous les textes respectent WCAG 2.2 AA. Une information n'est jamais portée par la couleur seule.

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
  pousse à noter n'importe qui). On note depuis le bouton ambre de l'accueil, le « + » de l’accueil et du Top, la fiche de la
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
| Accueil | `(onglets)/index.tsx` | Accroche « Le bouche-à-oreille, signé. », fausse barre de recherche, bouton ambre Noter, le n° 1 du mois de la ville, les avis à la une, l'invitation « On parle peut-être de toi ». |
| Top | `(onglets)/top.tsx` | Puce ville, compte à rebours jusqu'au palmarès du 1er. Le n° 1 en grande carte avec son meilleur avis, le podium 2-3, puis la liste. Jamais de classement des pires. |
| Chercher | `(onglets)/chercher.tsx` | Un champ « Nom ou @ ». Sans compte, seulement les fiches récupérées. Pas de résultat : on propose de noter la personne. |
| Moi | `(onglets)/moi.tsx` | Ma fiche, lien Note-moi, carte story, interrupteur « Apparaître dans le top » (coupé par défaut, une carte pose la question une fois), mes avis, comptes bloqués, réglages, déconnexion, suppression du compte. |
| Fiche | `fiche/[id].tsx` | Monogramme, nom, badge « Fiche récupérée ». Note, histogramme des notes de ½ à 5 (façon Letterboxd), qualités les plus citées, badges du palmarès. Ligne de confiance discrète qui ouvre « Comment ça marche ». Avis en lignes denses séparées par des filets, triés par Utile ; un compte de moins de 7 jours porte la puce « Nouveau compte ». Les relations Date et Ex s'affichent « Relation perso ». Signaler et Bloquer sont dans des menus « ··· », jamais en bouton rouge. |
| Noter | `noter.tsx` | Quatre étapes (voir plus bas). |
| Connexion | `connexion.tsx` | Contrôle segmenté Se connecter / Créer un compte. À l'inscription, deux cases obligatoires : 18 ans ou plus, et « J'ai lu et j'accepte la charte et les conditions d'utilisation ». |
| Mot de passe | `nouveau-mot-de-passe.tsx` | Ouvert par le lien « Mot de passe oublié ? » reçu par courriel. |
| Carte story | `story.tsx` | Une carte 9:16 à capturer et le bouton « Partager mon lien ». |
| Modération | `admin.tsx` | Contestations en premier, puis signalements (danger en tête) avec « Expulser » l'auteur, liens proposés, récupérations. |
| Charte, mentions, conditions | `charte.tsx`, `legal.tsx`, `conditions.tsx` | Les textes du pôle Juridique (`src/lib/textes.ts`), rendus par `Markdown`. Le courriel de contact est visible dans Moi. |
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

## La voix

Tutoiement, phrases courtes, verbes simples. Le vide est une invitation, pas une excuse : « Personne n'a encore parlé
de Charles Bruneau. Tu connais Charles ? ». Les erreurs disent quoi faire. Les boutons disent ce qui va se passer, et le
même mot revient après : « Publier » donne « Publié ».

## Composants (`src/components/`)

- `ui.tsx` : jetons ; `Ecran`, `Bouton` (plein, secondaire, discret, danger ; en cours, réussi), `BoutonIcone`, `Action`,
  `Champ`, `Case`, `Puce`, `Etiquette`, `Monogramme`, `Groupe` et `Ligne` (listes groupées façon réglages iOS),
  `Section`, `Squelette`, `Vide`, `Erreur`, `Info`, `Feuille`.
- `Barres.tsx` : barre d'onglets web, barre latérale ordinateur, `useOuvrirNoter`.
- `AvisCard.tsx` : un avis en carte ou en ligne (`plat`), avec relation, qualités, réponse, Utile et menu « ··· ».
- `Etoiles.tsx`, `Signaler.tsx` (motifs et numéros d'aide), `ChoixVille.tsx` (puce ville et feuille de recherche),
  `Markdown.tsx`, `Icone.tsx`, `Logo.tsx` (pôle Identité).

## En attente

- **Carte story** : aujourd'hui, on fait une capture d'écran. Une vraie image demande `react-native-view-shot` et
  `expo-sharing`.
