# Pour Louis à son retour

Ce que le pilotage a décidé pendant ton absence, ce que tu dois remplir, et les questions que
toi seul peux trancher. Tenu à jour par le pôle Pilotage.

## Décisions prises pour toi

- **Vision** : piste 2 du pôle Produit, à savoir des avis honnêtes en bien comme en mal, de 0,5 à 5 étoiles, une modération
  forte et des alertes de danger privées. Plus des villes, un top du mois, pas de photos, le monde en commençant par le Québec.
- **Top du mois** : seulement les fiches récupérées par leur propriétaire, et pas de classement des pires.
- **Avis masqué** automatiquement dès 3 signalements en attente.
- **Confirmation** avant chaque action admin.
- **18 ans minimum pour s'inscrire**, vérifié en base (décision du pôle Juridique).
- **Relecture** : les pages de texte seul sont relues par le Pilotage ; le code et la base passent par le pôle Qualité.
- **Base** : migrations seulement additives (rien n'est supprimé sans toi).
- **Idées du pôle Produit retenues pour les prochains chantiers** (voir `docs/produit/idees.md`) :
  - un lien « Note-moi » à partager en story ;
  - des qualités à cocher ;
  - « Comment tu le connais ? » obligatoire ;
  - un délai de 24 h sur les avis à 2 ★ ou moins ;
  - un bouton « utile » ;
  - contester un avis ;
  - le top du mois avec son palmarès (voir `docs/produit/top-du-mois.md`).
- **Nom de l'appli : Avisé** (choisi par le pôle Design). Les deux autres pistes étaient Cote (« avoir la cote ») et Noté.
- **Look (v7, 2026-12-23, à ta demande)** : proche d'Instagram. Blanc ou noir, un rond à initiales par personne, cinq icônes, peu de
  texte. Plus de personnages dessinés ni de grands fonds jaunes. Les règles sont dans `DESIGN.md`.
- **Écrans pleins (2026-12-24, à ta demande)** : six tuiles de rôle dans l'accueil, Chercher et Noter, des places à prendre dans le
  top, et des avis inventés, toujours marqués « Exemple », tant qu'il n'y en a pas de vrais.
- **Top en direct (2026-12-24, à ta demande)** : dès 2 avis et 4 sur 5, sans attendre la fin du mois. À resserrer avant d'ouvrir au
  public (`docs/securite/reglages-essai.md`).
- **Provisoire, à confirmer** :
  - la récupération d'une fiche met dans le top par défaut, avec un interrupteur pour en sortir ;
  - le lancement se fait dans les universités et chez les amis majeurs, pas dans les cégeps (17 ans).

## Essai avec 10 amis : à faire, dans l'ordre (2026-12-23)

La v6 et la version d'essai sont dans `main`. Le site est en ligne : https://socialreview.vercel.app (étapes 2 à 5 faites ; v6, v7 et v8
collées par Louis, la v8 le 2026-12-24, non contrôlé d'ici). Les 2 fiches de vraies personnes sont
supprimées (dit par Louis le 2026-12-24). Le nom et le courriel attendent l'ouverture au public. Reste : l'entente de Supabase, les
invitations, puis fermer les inscriptions.

**L'ordre compte** : l'appli d'abord, la base ensuite. L'ancienne appli ne marche plus avec la base v6. La nouvelle marche avec les deux.

1. **Crée un courriel réservé à Avisé** : il s'affiche dans les pages légales.
2. **Mets le site en ligne avec Vercel** (les noms des boutons peuvent changer un peu) :
   - va sur vercel.com/new et connecte-toi avec GitHub ;
   - trouve `socialreview`, puis « Import » ;
   - ne change ni « Build Command » ni « Output Directory » : `vercel.json` s'en occupe ;
   - ouvre « Environment Variables » et recopie les 2 lignes de ton fichier `.env` : `EXPO_PUBLIC_SUPABASE_URL` et
     `EXPO_PUBLIC_SUPABASE_KEY`. **Jamais une clé qui commence par `sb_secret_`** ;
   - ajoute `EXPO_PUBLIC_RESPONSABLE` (ton nom) et `EXPO_PUBLIC_CONTACT` (le courriel de l'étape 1) ;
   - clique sur « Deploy », attends 2 à 3 minutes, puis donne l'adresse au Pilotage, qui la contrôle.
3. **Dis « fusionne l'essai dans main » au Pilotage.** Vercel met le site à jour tout seul.
4. **Dans Supabase, SQL Editor** : colle `supabase/a-coller/v6.sql`, puis Run. Tu dois lire « C'est bon : la v6 est dans la base. »
   Fais ensuite la même chose avec `supabase/a-coller/v7.sql`, puis `supabase/a-coller/v8.sql` (le top en direct, 2026-12-24).
5. **Règle Supabase** : `docs/securite/reglages-essai.md`, environ 10 minutes.
6. **Supprime les 2 fiches de vraies personnes** et accepte l'entente de Supabase : `docs/juridique/essai-prive.md`.
7. **Attends le feu vert du Pilotage**, puis invite 2 ou 3 amis. Si tout va bien le lendemain, invite les autres.
   Le message à leur envoyer est dans `docs/juridique/essai-prive.md`.
8. **Quand tout le monde est inscrit, ferme les inscriptions** (`docs/securite/reglages-essai.md`).

Pendant l'essai, ouvre Modération chaque jour : les avis de tes amis sur l'appli y arrivent.

**Si Vercel bloque**

| Ce que tu vois | Quoi faire |
|----------------|------------|
| `socialreview` n'est pas dans la liste | Clique sur le lien qui règle l'accès à GitHub (« Adjust GitHub App Permissions » ou « Install ») et coche ce dépôt |
| « Deploy » échoue avec du rouge | Copie les dernières lignes du journal au Pilotage |
| « Il manque le fichier .env » sur le site | Les 2 variables manquent : Settings, Environment Variables, puis redéploie |
| Après une mise à jour, le site montre l'ancienne version | Redéploie en décochant « Use existing Build Cache » |
| Le site demande de se connecter à Vercel | Settings, Deployment Protection : prends l'adresse de production, ou retire la protection |

**Ce que la v6 apporte**
- Demander le retrait d'une fiche sans compte, et télécharger ses données.
- L'avis en cours d'écriture n'est plus perdu, et l'envoi ne tourne plus sans fin.
- L'accueil et l'inscription sont plus clairs, et le site s'installe sur un téléphone.
- L'appli et la base ne montrent que ce qu'il faut sur les comptes, et la modération est plus solide.

**Vérifié** : tous les parcours sur un vrai PostgreSQL local, avant et après la v6, et le texte à coller, essayé deux fois de suite.
**Pas vérifié** : ta vraie base, un vrai téléphone, un vrai courriel, le site chez Vercel.

**Avant d'ouvrir au public** (pas nécessaire pour l'essai) : `docs/juridique/liste-publication.md`, « Ta liste, dans l'ordre ». En France, pas d'ouverture sans l'avis écrit d'un avocat.

## v4 fusionnée dans `main` (2026-12-19) : on note un rôle, pas une personne

**Ta décision** : la piste 3. On note quelqu'un comme coloc, proprio, vendeur·se, acheteur·se, prestataire ou
coéquipier·ère, et plus jamais dans sa vie privée. Le détail est dans `docs/produit/v4-roles.md`.

**Ce qui a changé**
- **Noter** : on choisit d'abord « À quel titre ? », puis les qualités propres au rôle.
- **Fiches** : une note par rôle, sans moyenne globale.
- **Top** : un classement par rôle et par ville.
- **Rédaction** : un avertissement s'affiche si l'avis parle d'un sujet interdit (physique, santé, religion, vie amoureuse).
- **Limite** : 2 rôles au plus par auteur et par fiche.
- **iOS** : un plan B est prêt. Le réglage `PLAN_B_IOS` limite l'appli iOS aux fiches récupérées ; il est désactivé pour l'instant.

**Risque, d'après le pôle Juridique (`docs/juridique/risques-v4.md`)**
- **Apple** : le risque de refus passe d'environ 80 % à environ 50 %. Précédent : Openigloo, une appli d'avis sur les proprios, est sur l'App Store.
- **Loi 25 et Code civil** : le risque passe d'élevé à moyen.
- **Ce qui bloque encore** : l'avocat, l'EFVP, l'accord avec Supabase et l'e-mail de contact.

**Données** : à ta demande, tes 3 anciens avis sans rôle (personne A ×2, personne B) ont été supprimés. La base ne
contient plus aucun avis. Les fiches de la personne A et de la personne B existent encore, sans avis.

**Pas encore vérifié** : publier un avis depuis l'écran (le navigateur est connecté sur ton compte, donc personne
ne l'a fait), la limite de 2 rôles à l'écran, et un vrai téléphone.

## v3 fusionnée dans `main` (2026-12-18, commit 68bcd79)

**Ce qui est livré**
- **Une vraie appli** :
  - 4 onglets en bas (Accueil, Top, Chercher, Moi), le logo demi-étoile, une icône d'appli et un écran de démarrage ;
  - « Noter » en 3 étapes courtes, des champs sans « ex. », le préfixe « @ » sans logo Instagram, Montréal par défaut ;
  - des retours haptiques, des squelettes de chargement, des états vides qui invitent à agir, la carte story à partager.
- **Les fonctions** :
  - « Comment tu le connais ? », les qualités (positives seulement) et le délai de 24 h sur les avis à 2 ★ ou moins ;
  - le bouton « Utile », « Contester » avec ses motifs, le top du mois avec son palmarès figé le 1er, l'histogramme des notes ;
  - l'expulsion d'un compte (sans réinscription possible), une archive d'un an et un filtre contre les téléphones et adresses.
- **Les textes** : charte, conditions d'utilisation, confidentialité, page publique « Supprimer ton compte », fiches des stores
  (`docs/juridique/fiche-store.md`) et guide de modération (`docs/juridique/moderation.md`).
- **Les contrôles** :
  - 82 tests sur 82 passent, la relecture Qualité est faite et ses 6 points importants sont corrigés ;
  - la base est à jour, toutes les migrations sont appliquées.

**Pas encore vérifié**
- Les écrans réservés à la personne qui possède une fiche (Contester, l'interrupteur du top) et l'écran admin
  n'ont été testés que par le code. Le mode automatique m'a empêché de me connecter avec un compte de test.
  **Ouvre l'écran Admin et ta fiche avec ton compte (5 minutes).**
- Rien n'a encore été testé sur un vrai téléphone : seulement la version web, aux tailles d'un téléphone.
  Pour l'essayer : `npx expo start`, puis Expo Go.
- Le code n'est **pas encore envoyé sur GitHub** : `main` est en avance sur `origin/main`.

**À trancher par toi**
- L'identifiant de l'appli est `ca.avise.app`. On peut le changer jusqu'au premier envoi aux stores, après il est définitif.
- Un compte expulsé peut encore supprimer son compte ou sa fiche (droit à l'effacement). La trace reste dans l'archive.

## v3 (2026-12-18) : où on en est

Quatre pôles travaillent en parallèle d'après `docs/produit/v3-cahier-des-charges.md` et
`docs/produit/recherche-v3.md`. Le Pilotage fusionne leur travail, la Qualité relit le tout, puis ça passe dans `main`.

**Décisions prises par le Pilotage (tu peux revenir sur chacune)**
- Onglets **Accueil · Top · Chercher · Moi**. « Noter » est un grand bouton, pas un onglet (règle Apple).
- **Logo : la demi-étoile** (moitié ambre, moitié blanc cassé). L'étoile à 4 branches a été écartée parce qu'elle est
  devenue le symbole de l'IA.
- Une fiche **non récupérée** ne se lit qu'avec un compte et n'apparaît dans aucun fil.
- **« Apparaître dans le top » est désactivé par défaut** : la Loi 25 (art. 9.1) l'exige.
- « Date » et « Ex » deviennent **« Relation perso »**, pour éviter l'effet « Tea ».
- Les avis des comptes de moins de 7 jours **comptent dans la moyenne de la fiche** et portent un petit
  « Nouveau compte ». Ils ne comptent pas pour le top. Sans cette règle, aucune fiche n'aurait de note pendant la première semaine.
- **Ordre de lancement** : le web d'abord, puis Android, puis iOS. Pour iOS, il faudra sans doute une version qui ne montre que
  les fiches récupérées : la règle Apple 5.1.1 (viii) interdit de compiler des données sur des gens sans leur accord.

**Ce que toi seul peux faire avant d'ouvrir** (le détail est dans `docs/juridique/liste-publication.md`, « Ta liste, dans l'ordre »)
1. Décider du sort des 2 avis sur de vraies personnes (personne A et personne B). Le Juridique recommande de les supprimer.
2. Créer un e-mail de contact et me le donner.
3. Accepter le DPA de Supabase (supabase.com/legal/dpa) et faire l'**EFVP**.
4. **Consulter un avocat** : les questions sont prêtes dans la liste.
5. Remplir les [À REMPLIR PAR LOUIS] (ton nom, ton titre, ton adresse).
6. Réactiver « Confirm email » dans Supabase (Authentication, puis Email).
7. Pour Android : un compte Google Play Console et **12 testeurs pendant 14 jours**. Commence à les recruter maintenant.

## Fait pendant ton absence

- **Cœur v2 fusionné** : villes du monde (71 442), demi-étoiles, filtre d'insultes, 10 avis par jour, avis masqué à
  3 signalements, signalement Danger avec les numéros d'aide, blocage, suppression de compte, inscription 18+.
  Relu par le pôle Qualité, 38 tests sur 38.

## Suites notées (pas urgentes)

- **Produit** : quand le propriétaire d'une fiche bloque quelqu'un, les anciens avis de cette personne sur sa fiche
  restent visibles pour les autres. Les réponses d'un avis masqué restent aussi visibles. À trancher au prochain chantier.
- **Ménage** : supprimer l'ancienne version de « noter » (région, note entière) quand plus rien ne l'utilise.

## À remplir ou faire faire (pôle Juridique)

1. Les [crochets] de la page légale : nom et titre du responsable, e-mail de contact, date de l'EFVP, durée de
   conservation après suppression du compte, nom et adresse de l'éditeur.
2. **Évaluation des facteurs relatifs à la vie privée (EFVP)** à faire vraiment : la Loi 25 l'exige avant
   d'envoyer des données hors du Québec (Supabase aux États-Unis).
3. **Faire relire par un avocat** : publier des avis, même négatifs, sur des gens qui n'ont rien
   accepté (Loi 25, Code civil art. 35-37, diffamation).
4. Numéros d'aide hors du Canada (aujourd'hui : 911 et 988).
5. **Vérifier l'écran Admin** avec ton compte (1 minute) : chaque bouton demande maintenant une
   confirmation. Aucun pôle n'a pu le tester, il fallait un compte admin.

## Questions pour toi

1. **Masquer sa fiche** : une personne notée peut-elle retirer sa fiche de la recherche ?
   C'est plus sûr pour la Loi 25 et Apple, mais les personnes mal notées partiront.
   En attendant, provisoirement : non, avec le droit de contester un avis.
2. **Modération par IA avant publication** : es-tu d'accord pour payer un coût par avis et
   envoyer le texte à un prestataire hors Québec, à déclarer dans la politique de confidentialité ?
