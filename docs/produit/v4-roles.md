# Avisé v4 : on note un rôle, pas une personne (Pilotage, 2026-12-19)

## La décision

Louis a choisi la piste 3 : sur le modèle de Rate My Professors, **on note quelqu'un dans un rôle où les autres ont
un intérêt légitime à savoir**. Avant de signer un bail, d'acheter sur Marketplace, d'engager un déménageur ou de
choisir un coéquipier, on voit ce qu'en disent ceux qui l'ont déjà croisé dans ce rôle.

**Pourquoi.** Noter quelqu'un dans sa vie privée (date, ex, ami, famille) :
- fait refuser l'appli par Apple, en vertu de la règle 5.1.1 (viii) ;
- a coulé Lulu (2013), Peeple (2015) et Tea (retirée de l'App Store en 2025) ;
- expose le plus à la diffamation et à la Loi 25.

Noter un comportement dans un rôle, comme on note un prof sur son cours, se défend beaucoup mieux. Le risque ne tombe
pas à zéro : l'avocat et l'EFVP restent obligatoires.

**Accroche** : « Avant de signer un bail, d'acheter ou d'engager quelqu'un, vois ce qu'en disent ceux qui l'ont croisé. »

## Les rôles (liste fermée)

| Code | Libellé | Qui note qui | Qualités possibles (positives, 3 au plus) |
|------|---------|--------------|--------------------------------------------|
| `coloc` | Coloc | Une personne qui a vécu avec elle | propre, paie à temps, respecte le calme, partage bien, communique bien, fiable |
| `proprio` | Proprio | Un locataire, à propos de son propriétaire ou gestionnaire | répond vite, répare vite, respecte le bail, honnête, respecte l'intimité, prix juste |
| `vendeur` | Vendeur(se) | Un acheteur, dans une vente entre particuliers | conforme à l'annonce, honnête sur l'état, ponctuel(le), prix respecté, sympathique |
| `acheteur` | Acheteur(se) | Un vendeur, dans une vente entre particuliers | ponctuel(le), paie comme convenu, tient parole, poli(e) |
| `prestataire` | Prestataire | Un client d'un travailleur autonome : déménageur, coiffeur, photographe, tuteur, réparateur… | travail soigné, ponctuel(le), respecte le devis, bon conseil, communique bien |
| `equipe` | Coéquipier(ère) | Un membre de la même équipe de projet, d'études ou de sport | fait sa part, fiable, ponctuel(le), bonnes idées, bonne ambiance |

**Écartés volontairement** :
- toute la vie privée : date, ex, relation perso, ami, famille, voisin ;
- `collègue` : un avis sur un collègue touche à l'emploi, et la diffamation coûte cher ;
- `locataire` noté par son proprio : au Québec, les listes noires de locataires posent un problème de discrimination et
  de vie privée.

## Ce qui change dans l'appli

1. **Noter, étape 3**. « Comment tu le connais ? » devient **« À quel titre ? »** (obligatoire). On choisit un des
   6 rôles, puis jusqu'à 3 qualités **propres à ce rôle**.
2. **Un avis = un rôle.** Une même personne peut avoir un avis comme coloc et un autre comme vendeuse, mais un seul
   avis par auteur, par fiche et par rôle. La règle actuelle d'un avis par fiche passe à un avis par rôle.
3. **La fiche** :
   - affiche une note **par rôle** (« Coloc 4,6 ★ · 5 avis », « Vendeuse 5 ★ · 2 avis ») ;
   - chaque rôle a ses meilleures qualités et son histogramme ;
   - il n'y a plus de moyenne globale, puisqu'une note de coloc ne dit rien d'une vendeuse ;
   - on peut filtrer les avis par rôle.
4. **Le top du mois** se fait **par rôle et par ville** : « Meilleurs colocs · Montréal », « Meilleurs prestataires ·
   Montréal ». Il garde les mêmes règles : opt-in, fiches récupérées, 5 avis de 5 auteurs dans le mois et dans ce rôle.
5. **La charte**. Un avis ne parle **que du comportement dans le rôle**. On n'y parle jamais du physique, de la vie
   amoureuse ou sexuelle, de la santé, de la religion, des origines, ni de la famille. Le filtre et la modération
   s'appuient sur cette règle.
6. **Les textes** :
   - l'accueil, la recherche et les états vides parlent de colocs, de ventes et de services ;
   - la fiche store et les notes pour Apple présentent Avisé comme une appli de réputation entre particuliers (un peu
     comme les évaluations de Marketplace ou d'Airbnb), pas comme une appli pour noter les gens.

## Données existantes

- Les avis dont la relation n'est pas un rôle (`ami`, `collegue`, `etudes`, `perso`, `famille`, `voisin`, `autre`)
  restent en base avec `role = null`. Ils deviennent **invisibles pour tous, sauf l'admin**, en attendant la décision
  de Louis. C'est réversible, rien n'est supprimé.
- `client` devient `prestataire`, et `coloc` reste `coloc`.

## Répartition

| Pôle | Travail |
|------|---------|
| **Fonctions** | Migration (rôle, qualités par rôle, unicité par rôle, statistiques et top par rôle, données existantes), tests, `src/lib/api.ts` |
| **Interface** | L'étape « À quel titre ? », la fiche par rôle, le top par rôle, les textes de l'accueil et des états vides |
| **Juridique** | Charte, conditions, mentions, fiche store et notes Apple, nouvelle estimation du risque avec Apple et la loi |
| **Qualité** | Relecture complète avant la fusion |
