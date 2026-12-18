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
| **Pilotage** (moi) | Interface : navigation, écrans, composants, intégration | `src/app/`, `src/components/` (sauf `Logo.tsx`), le reste de `src/lib/` |
| Session **Qualité** | Relecture de l'ensemble avant fusion | lecture seule, puis corrections |

Personne ne pousse de migration sur la base de production sans l'accord de Louis : le Pilotage la
lui demande en une seule fois, à la fusion.
