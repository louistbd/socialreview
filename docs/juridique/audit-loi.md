# Relecture de l'appli contre la loi

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique, 2026-12-22, sur le commit 77ebd7b. Chaque phrase des
> textes a été comparée au code et aux règles de la base, rejouées sur un PostgreSQL local. La base en service et un vrai
> téléphone n'ont pas été contrôlés.

## Les écarts trouvés

| # | Ce qui n'allait pas | Loi en jeu | Suite |
|---|---------------------|------------|-------|
| 1 | La politique disait « On ne fait aucun profilage ». Or l'appli calcule des notes sur le comportement de personnes. | Loi 25, art. 8.1 | Phrase retirée, calculs décrits (section 6). Question ajoutée au dossier avocat. |
| 2 | La mention « Nouveau compte » n'était pas dite | Loi 25, art. 8 | Ajoutée (section 2) |
| 3 | Ce qui est gardé sur l'appareil n'était pas dit | Loi 25, art. 8 | Ajouté (section 2) |
| 4 | Les limites automatiques par 24 h n'étaient pas dites | Loi 25, art. 8 | Ajoutées (section 6) |
| 5 | 7 jours promis à une personne sans compte : difficile à tenir seul | Loi 25, art. 32 | 30 jours, par écrit. Le guide de modération vise toujours 7 jours. |
| 6 | L'avis de modification des conditions n'annonçait ni l'ancienne version ni la date | LPC, art. 11.2 | Ajoutées (conditions, art. 15) |
| 7 | « Ton compte est supprimé » pour un mensonge sur l'âge : l'appli expulse, elle ne supprime pas | Exactitude | « Fermé » |
| 8 | En récupérant sa fiche, on accepte qu'elle soit lue **sans compte**. La politique le dit, l'écran non. | Loi 25, art. 9.1 et 14 | À coder : Fonctions |
| 9 | À l'inscription, le lien vers la politique existe, mais rien ne dit l'essentiel : à quoi servent les données, où elles sont, comment les retirer | Loi 25, art. 8 et 17 | À coder : Fonctions |
| 10 | « Supprimés pour de bon » à la suppression du compte, sans dire ce qui reste | Loi 25, art. 8 et 23 | À coder : Fonctions, un lien vers « Supprimer ton compte » |
| 11 | Une réponse retirée par l'admin n'était pas archivée : aucune preuve en cas de litige | C.c.Q., art. 2929 | Corrigé par `20261223120000_v6_reponses.sql` (**pas encore appliquée**), et dit dans la politique |

**Phrases à mettre dans l'appli :**
- **Récupérer sa fiche (8)** : « En récupérant ta fiche, tu acceptes que tout le monde puisse la lire avec ses avis, même
  sans compte. Tu pourras la supprimer quand tu veux. »
- **Inscription (9)** : « Tes données servent à faire marcher Avisé et à le modérer. Elles sont hébergées aux États-Unis. Tu
  peux les consulter, les corriger ou supprimer ton compte. » Puis le lien vers la politique.
- **Suppression du compte (10)** : « Quelques traces restent un temps limité, ou plus longtemps après une expulsion : vois
  lesquelles. »

## Ce qui tient

- **Vie privée** (C.c.Q., art. 35 à 37) : rôles fermés, sujets interdits, aucune adresse ni photo, retrait accordé sur
  demande. Le point ouvert reste le même : la personne n'a pas donné son accord et n'est pas prévenue.
- **Diffamation** : pseudo, attente de 24 h, contestation, réponse, archive d'un an. Avisé ne vérifie pas les faits, et le dit.
- **Hébergeur** (loi sur le cadre juridique des technologies de l'information, art. 22) : agir dès qu'on apprend qu'un
  contenu est illicite. **30 jours est le délai pour répondre, pas pour laisser en ligne un contenu grave.**
- **Pourriel** (LCAP) : l'appli n'envoie que des courriels de compte. Aucun message publicitaire, aucune invitation envoyée
  à la place du membre. À revoir si tu écris un jour pour faire connaître Avisé.
- **Consommateur** (LPC) : service gratuit. On ne sait pas si la loi s'y applique : question déjà posée à l'avocat. Le texte
  des conditions est écrit comme si oui.

## Ce que la v6 règle

Comparé ligne par ligne à `20261223100000_v6_droits_personnes.sql` et à `20261223100001_v6_relecture.sql` (commit 36d1d6b, **pas encore appliquées**) : copie
de ses données, demande de retrait sans compte, version des textes acceptés, départ d'un signaleur, comptes de 3 jours,
durées de 12 et 24 mois, avis republié qui attend 30 jours. L'empreinte de l'adresse IP est effacée par une purge quotidienne : 2 jours au plus.

À savoir : une demande de retrait n'est pas liée à un compte et reste donc si la personne le supprime. C'est écrit.

## Vérifié à la source, ou de mémoire ?

| Point | Statut |
|-------|--------|
| Règles d'Apple 1.2, 1.5, 5.1.1 et 5.1.2 (version du 16 octobre 2026) | **Lu à la source le 22 décembre** |
| Loi 25, art. 8, 8.2, 9.1, 14, 17, 23, 28, 28.1 et 32 | Lus sur LégisQuébec par ce pôle le 18 ou le 19 décembre, d'après nos documents. **Pas relus.** |
| Loi 25, art. 32 : 30 jours, sinon refus présumé | Retrouvé le 22 décembre dans des décisions de la Commission, assez anciennes. Rien trouvé qui dise si ce délai vaut aussi pour l'art. 28.1. |
| Loi 25, art. 8.1 : ce qu'est le profilage | Résumé d'un guide de l'industrie (juin 2022). Que la loi vise aussi le « comportement » : **de mémoire** |
| LPC, art. 11.2 : préavis de 30 jours, ancienne et nouvelle clause | Projet de règlement de 2010 et résumé d'un jugement de 2025 (Romano c. Vidéotron). **Texte de l'article non lu** |
| Technologies de l'information, art. 22 | Commentaires de cabinets sur A.B. c. Google : un intermédiaire averti d'un contenu illicite doit le retirer. **Texte de l'article non lu** |
| C.c.Q., art. 2929 : un an pour la réputation | Confirmé par des sites juridiques. **Texte non lu** |
| C.c.Q., art. 35 à 37 | Lus le 18 ou le 19 décembre, d'après nos documents. **Pas relus** |
| LCAP : courriels de compte permis | **De mémoire**, rien de probant trouvé |
| Google : normes contre l'abus d'enfants, pour les applis « Social », rencontre et clavardage anonyme | Extrait de l'aide de Google. Avisé vise « Style de vie », donc a priori non visé. Une règle claire est quand même dans les conditions, art. 6. |

LégisQuébec, la Commission, l'aide de Google et la documentation d'Expo sont bloquées dans notre environnement.

## Ce que les stores et le web demandent, et qu'on peut coder sans Louis

| Point | Où | Statut |
|-------|----|--------|
| Déclarer que l'appli n'utilise que le chiffrement standard, sinon Apple pose la question à chaque envoi | `app.json`, iOS | De mémoire : à vérifier dans la documentation d'Expo |
| Déclarer le français comme langue de l'appli iOS | `app.json`, iOS | De mémoire, même remarque |
| Préparer `eas.json`, nécessaire pour fabriquer l'appli | Racine du dépôt | Le compte Expo reste à créer par Louis |
| Manifestes de confidentialité d'Apple | Déjà fournis par React Native, Expo et le stockage (vus dans `node_modules`) | À contrôler au premier envoi |
| Page d'assistance avec un contact | `/legal` suffit une fois le courriel rempli (règle 1.5 lue) | Rien à coder |
| Page de suppression du compte | `/supprimer-compte` | Fait |

Le reste demande Louis : comptes, courriel, captures sur un vrai téléphone.
