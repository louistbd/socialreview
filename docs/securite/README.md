# Sécurité de la base : règles et vérification (v5)

La clé de l'appli est publique : toutes les règles sont donc dans la base, pas dans l'appli. Chaque règle ci-dessous
a au moins un test dans `tests/db/local/regles/`.

## Vérifier

```bash
tests/db/local/lancer.sh             # tout, en quelques secondes
tests/db/local/lancer.sh limites     # un seul fichier
```

Le script crée un PostgreSQL jetable sans réseau, imite Supabase (`auth`, rôles `anon`, `authenticated` et
`service_role`), rejoue **toutes** les migrations, puis teste les règles. Il ne lit ni `.env` ni la vraie base.
À lancer avant d'ajouter une migration à la base, et après chaque nouvelle migration.

`10_catalogue.sql` contient la liste complète des droits et des fonctions ouvertes. Une nouvelle table ou fonction
publique le fait échouer : c'est voulu, il faut alors l'ajouter à la liste en connaissance de cause.

Pas couvert ici : l'API de Supabase elle-même, l'inscription et les courriels (Supabase Auth), les réglages du tableau
de bord, les tâches planifiées (seule leur inscription est vérifiée) et PostgreSQL 17 (le test tourne sur la version locale).

## Les règles

| Sujet | Règle | Test |
|---|---|---|
| Fiches non récupérées | Lisibles avec un compte seulement ; leurs avis, réponses et statistiques aussi | 20 |
| Avis à 2 ★ ou moins | Lisibles après 24 h ; avant, par l'auteur et l'admin seulement | 20 |
| Avis masqués ou sans rôle | Lisibles par l'auteur et l'admin seulement | 20 |
| Réponses | Masquées avec leur avis, et quand la personne qui répond est expulsée | 20, 40 |
| Blocage par la personne notée | Les avis de l'auteur bloqué, anciens compris, disparaissent pour elle seule ; il n'écrit plus sur sa fiche | 20 |
| Identités | E-mails, votes, signalements et créateurs de fiches ne sont jamais donnés aux membres (l’admin voit les signalements) | 30, 60 |
| Fiche et compte | L'API dit si une fiche est récupérée et lesquelles sont à soi, pas à qui sont les autres ; d'un compte, elle ne donne que le pseudo. Colonnes ouvertes une à une | 31 |
| Sans compte | Seul le pseudo des auteurs d'avis visibles se lit | 30 |
| Écriture | Un membre n'écrit que ce que l'appli prévoit, et en son nom | 10, 30 |
| Masquage | 3 signaleurs distincts, dont le compte avait au moins 3 jours en signalant ; une décision de l'admin tient tant que l'avis ne change pas. Un avis republié sur la même fiche dans les 30 jours après un masquage ou un retrait attend l'admin | 40, 46, 47 |
| File de modération | Garde le texte signalé même si l'avis change ; un « danger » en attente y reste, même si l'avis disparaît ou si un autre signalement est rejeté | 45 |
| Expulsion | Plus aucune action, sauf supprimer son compte ou sa fiche ; e-mail refusé à l'inscription | 40 |
| Récupération | Validée par l'admin, pour l'@ vérifié et lui seul | 50 |
| Admin | Chaque action vérifie elle-même le rôle | 60 |
| Conservation | Signalements : 12 mois après leur traitement, ou après leur envoi s'ils n'ont jamais été traités. Copie de l'avis signalé : 90 jours après le traitement, sans identifiant si le compte est supprimé. Archive : 1 an, sans l'identifiant du signaleur s'il a supprimé son compte. Demandes de retrait : 12 mois après traitement, 24 si jamais traitées. Retours : 12 mois. Compteur d'actions : 2 jours (30 pour le retrait d'un avis masqué) | 85, 86, 87 |
| Purge et visibilité | La purge ne masque ni ne démasque aucun avis ; un avis masqué attend une décision de l'admin | 86 |
| Demandes de retrait | Ouvertes à tous, même réponse que la fiche existe ou non ; lues par l'admin seulement. L'origine d'un envoi sans compte est une empreinte salée, effacée en 24 h, jamais l'adresse | 87 |
| Mes données | Chacun lit ce que la base garde sur lui, sans rien apprendre de plus sur les autres | 88 |
| Textes | Un nom se voit ; ni caractère qui renverse l'affichage, ni pile d'accents ; les pseudos de l'équipe (avise, admin, moderation, support…) sont réservés | 89 |
| Réponses retirées | Une réponse retirée par l'admin reste 1 an dans l'archive, avec les signalements qui la citent ; effacée par son auteur, ou partie avec son avis ou sa fiche, elle n'y laisse rien de plus | 89 |
| Retours | Écrits avec un compte, 20 par jour ; lus par l'admin seulement ; effacés avec le compte et après 12 mois | 91 |
| Accès | Chaque rôle face à chaque table et à chaque fonction d'admin ; compte supprimé : identifiant effacé partout, sauf archive et expulsion | 97 |
| Accord | La version des textes acceptée est gardée, avec la date ; illisible, elle ne bloque pas l'inscription | 88 |

## Limites par compte et par 24 h

| Action | Maximum |
|---|---|
| Nouveaux avis (et donc nouvelles fiches) | 10 |
| Signalements | 20, plus 20 pour « danger » |
| Contestations | 20 |
| Demandes de récupération | 5 |
| Liens nom / @Instagram proposés | 5 |
| Blocages | 50 |
| Votes « utile » | 200 |
| Demandes de retrait | 5 (sans compte : 20 par origine, 100 par heure en tout) |
| Retours | 20 |

Ce qui est supprimé compte quand même. Les maximums se changent dans `20261222100002_v5_limites.sql` (par une nouvelle
migration). La création de comptes se limite dans Supabase Auth, pas ici.

## Choix faits

- Le blocage ne masque pas les avis pour les autres : sinon, bloquer effacerait ses mauvais avis (décision du 2026-12-18).
- `fiches.created_by` reste mais est toujours vide ; l'information est gardée dans `private.fiches_createurs`.
- Les migrations v5 ne changent aucun masquage existant.
