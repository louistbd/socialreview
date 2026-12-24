# Top du mois — conception (pôle Produit, 2026-12-16)

> **Depuis la v8 (2026-12-24, demande de Louis)** : l'écran Top montre un classement **en direct**, sur tous les avis, et ne repart
> plus de zéro. On y entre avec les avis de 2 personnes et 4 sur 5 de moyenne, partout ou dans une ville. Les règles ci-dessous
> (5 avis dans le mois, comptes de 7 jours, pas de notes croisées, 3 fiches par ville) ne servent plus qu'au **palmarès** du 1er du
> mois et à ses badges. L'interrupteur est coupé par défaut (Loi 25).

Le classement des personnes les mieux notées du mois, remis à zéro le 1er. Pas de
classement des pires (vision). Dépend du chantier Cœur v2 (villes, demi-étoiles, avis masqués).

## Qui peut y entrer

- **Seulement les fiches récupérées** par leur propriétaire (`fiches.owner_id` rempli).
- Avec un interrupteur **« Apparaître dans le top »** dans le compte, activé par défaut au
  moment de la récupération, avec une phrase qui l'explique. On peut le couper à tout moment :
  la fiche sort du top en cours et de l'affichage des palmarès passés. Récupérer sa fiche ne
  veut pas forcément dire accepter d'être classé ; l'interrupteur rend l'accord explicite.
- **Au moins 5 avis comptés dans le mois** (voir plus bas).

## Quels avis comptent

Un avis compte pour le mois si :
- il a été écrit ou modifié dans le mois (`updated_at`) ;
- il n'est pas masqué par la modération ;
- son auteur a un compte vieux d'au moins 7 jours (et un e-mail confirmé, quand le chantier
  Publication l'aura réactivé) ;
- il n'est pas **réciproque** : si A note B et B note A dans le même mois, ces deux avis ne
  comptent pas pour le top. Ils restent affichés sur les fiches.

## Le score

On ne classe pas sur la moyenne brute : une fiche avec un seul avis à 5 ★ passerait devant
une fiche à 4,8 ★ sur 30 avis. On utilise une **moyenne pondérée** (comme IMDb), qui ajoute
5 avis fictifs à 3,5 ★ :

```
score = (5 × 3,5 + somme des notes du mois) / (5 + nombre d'avis du mois)
```

| Avis du mois | Score |
|--------------|-------|
| 1 avis à 5 ★ (pas éligible de toute façon) | 3,75 |
| 5 avis à 5 ★ | 4,25 |
| 10 avis, moyenne 4,8 | 4,37 |
| 30 avis, moyenne 4,6 | 4,44 |

Les deux réglages (5 avis fictifs, 3,5 ★) se changent à un seul endroit ; on les ajustera
quand il y aura du monde. En cas d'égalité, celui qui a le plus d'avis passe devant.

## Ce qu'on affiche

- **Top 10 par ville** (une ville apparaît dès qu'elle a 3 fiches éligibles), plus un
  **top 10 monde**. Pour le lancement, ça veut surtout dire le top de Montréal.
- Pour chaque ligne : rang, nom, @Insta, ville, **moyenne du mois** (« 4,8 ★ · 12 avis ») et,
  quand le chantier Qualités existera, ses 3 qualités les plus cochées.
- **Le meilleur avis du mois** de la personne : le plus « utile » (idée 5), sinon le plus
  récent à 4 ★ ou plus qui a un texte. Avec le pseudo de son auteur, puisque les avis sont signés.
- Une phrase sous le tableau : « Le classement tient compte du nombre d'avis. »
- Pas de photo.

## Remise à zéro

- Pendant le mois, le top est affiché **en direct** (« En ce moment »).
- Le 1er à 0 h, heure de Montréal, le classement du mois écoulé est **figé dans un palmarès** :
  on le garde, et la fiche gagne un badge « Top 10 Montréal · novembre 2026 » (idée 8).
- Le nouveau mois repart de zéro : seuls les avis écrits ou modifiés après le 1er comptent.

## Triche

| Triche | Parade |
|--------|--------|
| Faux comptes créés pour se noter | Compte de 7 jours minimum, limite d'avis par jour (Cœur v2), e-mail confirmé. |
| Deux potes qui se notent 5 ★ l'un l'autre | Les avis réciproques ne comptent pas. |
| Une bande de comptes neufs qui notent la même fiche | Écran admin « À surveiller » : fiches dont plus de la moitié des avis du mois viennent de comptes de moins de 30 jours. L'admin peut exclure une fiche du mois. |
| Modifier un vieil avis pour qu'il compte ce mois-ci | Accepté : c'est un avis à jour. La limite par jour compte aussi les modifications. |

## Pour le chantier qui le construira

- En base : une fonction en lecture publique `top_du_mois(ville, mois)` qui applique les règles
  ci-dessus, une colonne `fiches.dans_le_top` (l'interrupteur) et une table `palmares`
  remplie le 1er du mois par une tâche planifiée (pg_cron).
- Tests de la base : fiche non récupérée exclue, moins de 5 avis exclue, avis réciproques
  ignorés, compte de moins de 7 jours ignoré, avis masqué ignoré, ordre des scores.
