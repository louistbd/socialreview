# Avisé v3 : cahier des charges (Pilotage, 2026-12-18)

Louis veut, dans quelques jours, une appli **publiable et solide** :
- qui ressemble à une vraie appli mobile, pas à une page web ;
- qui a du caractère : un logo, une voix ;
- qu'on a envie d'utiliser et à qui on fait confiance.

Son but, en deux parties :
1. un **classement des meilleures personnes** ;
2. **éviter aux gens de faire de mauvaises rencontres**, en respectant les règles des pôles Juridique et Modération.

Décisions déjà prises :
- outil pour se renseigner sur quelqu'un sans son accord (mémoire du 2026-12-18) ;
- une fiche porte un nom, un @Insta ou les deux, et les liens entre les deux sont validés par l'admin ;
- on note de 0,5 à 5 étoiles ;
- les avis sont signés ;
- il n'y a pas de photos de personnes ;
- il n'y a pas de classement des pires ;
- l'appli est réservée aux 18 ans et plus.

## Règle de visibilité (nouvelle, décision du Pilotage)

Le panel anti-consensus a montré que le fil « derniers avis » transforme des gens qui n'ont rien
accepté en spectacle. On garde l'outil, mais on retire la vitrine.

- **Fiche récupérée** (la personne a pris sa fiche, donc elle accepte d'être là) : lisible par tout le
  monde, même sans compte. C'est ce qui rend le lien « Note-moi » possible.
- **Fiche non récupérée** : lisible seulement **connecté**. On la trouve par la recherche, et elle
  n'apparaît dans aucun fil, aucun classement, aucune page publique.
- L'**accueil** ne montre que des fiches récupérées : le top du mois et les bons avis récents (4 ★ et plus) sur
  des fiches récupérées qui ont accepté d'apparaître dans le top.
- Le web ne doit pas être indexé : `noindex` sur tout le site, sauf l'accueil public.

## Navigation (4 onglets en bas, comme une appli)

> **Mis à jour d'après `recherche-v3.md`** : les onglets sont Accueil · Top · Chercher · Moi, et « Noter » n'est pas un onglet (règle Apple). Le tableau ci-dessous est remplacé par cette ligne.

| Onglet | Contenu |
|--------|---------|
| **Accueil** | Le top du mois (Montréal par défaut, ville modifiable), les bons avis récents, l'invitation « Récupère ta fiche ». |
| **Chercher** | La recherche par nom ou @ ; l'écran d'une fiche s'ouvre depuis ici. |
| **Noter** (bouton central) | Le parcours pour noter quelqu'un, présenté comme une feuille qui monte du bas. |
| **Moi** | Ma fiche avec son lien « Note-moi » et sa carte story, mes avis, mes réglages, la charte, les mentions légales, la déconnexion. |

## Fonctions (toutes à livrer)

1. **« Comment tu le connais ? »** est obligatoire. Liste fermée : ami·e, coloc, collègue, camarade
   d'études, date, ex, famille, voisin·e, client·e / prestataire, autre. Le choix s'affiche sur l'avis
   (« Coloc · il y a 3 jours »).
2. **Qualités à cocher**, de 0 à 3 par avis, dans une liste fermée et **positive seulement** : drôle,
   fiable, généreux·se, ponctuel·le, de bon conseil, à l'écoute, honnête, respectueux·se, motivant·e,
   créatif·ve, calme, bon vivant. La fiche montre les 3 qualités les plus citées.
3. **Délai de 24 h sur les avis à 2 ★ ou moins** :
   - l'auteur le voit et peut le modifier ;
   - les autres ne le voient qu'après 24 h ;
   - l'appli le dit à l'auteur (« Publié demain à 14 h, tu peux encore le modifier »).
4. **Bouton « Utile »** sur un avis : un par compte, et pas sur ses propres avis. Il fait remonter les
   meilleurs avis.
5. **Contester un avis** : la personne propriétaire de la fiche demande une vérification. La demande
   passe en tête de la file de l'admin, et l'avis contesté reste visible en attendant.
6. **Top du mois**, selon `docs/produit/top-du-mois.md` :
   - seulement les fiches récupérées, avec l'interrupteur « Apparaître dans le top » activé par
     défaut à la récupération ;
   - au moins 5 avis comptés dans le mois ;
   - un score pondéré ;
   - les avis réciproques, ceux des comptes de moins de 7 jours et les avis masqués sont exclus ;
   - un palmarès figé le 1er du mois, qui donne un badge.
7. **Lien « Note-moi »** et **carte story** pour sa propre fiche récupérée : un lien partageable et une
   image « 4,6 ★ · 12 avis · drôle, fiable ».
8. **Accord à l'inscription** : une case « J'ai lu et j'accepte la charte » (règle Apple 1.2) en plus
   de la case 18 ans.

## Expérience

- C'est une appli : onglets natifs, grands titres, feuilles qui montent du bas, retours haptiques sur
  mobile, états vides qui invitent à agir, squelettes de chargement, tirer pour rafraîchir.
- Les champs sont simples : un label court, pas de « ex. » dans les placeholders, pas d'icône
  Instagram (seulement le préfixe « @ »).
- Noter se fait en étapes courtes, une idée par écran : qui, puis la note, puis comment tu le connais
  et les qualités, puis un mot si tu veux, puis l'aperçu et la publication.
- Le ton tutoie, parle sobrement et donne confiance. On ne fait jamais peur.

## Répartition

| Qui | Domaine | Fichiers |
|-----|---------|----------|
| Session **Fonctions** | Base de données, règles et tests des fonctions 1 à 8 | `supabase/migrations/`, `tests/db/`, `src/lib/api.ts` (nouveau : appels et types) |
| Session **Identité** | Logo, icône d'appli, écran de démarrage, favicon, guide de marque | `assets/`, `src/components/Logo.tsx`, `docs/design/identite-v3.md`, champs icône et splash de `app.json` |
| Session **Juridique** | Textes : charte, mentions légales, conditions, fiche App Store / Play Store, liste de contrôle avant publication | `docs/juridique/` |
| Session **Interface** | Navigation, écrans, composants, parcours Noter, carte story | `src/app/`, `src/components/` (sauf `Logo.tsx`), `src/lib/` (sauf `api.ts`), `DESIGN.md`, dépendances d'interface |
| **Pilotage** | Recherche, arbitrages, intégration, critique en boucle, fusions, bilan pour Louis | `docs/pilotage/`, `docs/produit/` |
| Session **Qualité** | Relecture de l'ensemble avant fusion | lecture seule, puis corrections |

Personne ne pousse de migration sur la base de production sans l'accord de Louis : le Pilotage la
lui demande en une seule fois, à la fusion.

## Contrat entre la base et l'interface

Les sessions Fonctions et Interface travaillent en même temps. Elles respectent ces noms. Si
Fonctions doit en changer un, elle le note dans `src/lib/api.ts` et prévient le Pilotage.

`src/lib/api.ts`, écrit par Fonctions et lu par Interface, contient :

- **Types et libellés**
  - `type Relation = 'ami' | 'coloc' | 'collegue' | 'etudes' | 'date' | 'ex' | 'famille' | 'voisin' | 'client' | 'autre'`
    et `RELATIONS: Record<Relation, string>`.
  - `type Qualite = 'drole' | 'fiable' | 'genereux' | 'ponctuel' | 'bon_conseil' | 'ecoute' | 'honnete' | 'respectueux' | 'motivant' | 'creatif' | 'calme' | 'bon_vivant'`
    et `QUALITES: Record<Qualite, string>`.
- **Écriture des avis**
  - `noterV3({ ficheId, nom, insta, villeId, adulte, note, texte, relation, qualites })` appelle la RPC
    `noter_v3` et renvoie l'id de la fiche. L'ancienne RPC `noter` reste en place jusqu'à la fusion de l'interface.
  - L'avis porte `relation` et `qualites text[]` (3 au plus), plus `visible_le timestamptz`, qui vaut
    `created_at + 24 h` si la note est de 2 ★ ou moins, sinon `created_at`.
- **Bouton « Utile »** : `utile(avisId, oui: boolean)`, avec le nombre de votes et « j'ai voté » lisibles
  sur l'avis : `nb_utiles` et `mon_utile`, par une vue ou par `SELECT_AVIS_V3`.
- **Contester un avis** : `contester(avisId, raison)`, réservé à la personne propriétaire de la fiche.
- **Top du mois**
  - `topDuMois(villeId?: number, mois?: string)` renvoie
    `{ rang, fiche_id, nom, insta, ville, moyenne, nb, score, qualites: Qualite[], meilleur_avis }`.
  - `reglerTop(ficheId, oui)` règle l'interrupteur `fiches.dans_le_top`.
  - `palmaresDe(ficheId)` renvoie les badges `{ mois, ville, rang }`.
- **Accueil** : `aLaUne(villeId?)` renvoie les bons avis récents (4 ★ et plus) sur des fiches récupérées
  qui ont accepté d'apparaître dans le top.
- **Fiche** : `qualitesDe(ficheId)` renvoie les qualités les plus citées, avec leur nombre.
- **Inscription** : les métadonnées portent `charte: true` en plus de `majeur: true`. La base refuse
  l'inscription si l'une des deux manque. La case « J'ai lu et j'accepte la charte » s'affiche à l'inscription.
- **Lecture** : une personne non connectée ne lit que les fiches récupérées et leurs avis. Une personne
  connectée lit aussi les fiches non récupérées.
