# Essai privé : les règles

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique, 2026-12-23. Environ 10 amis majeurs, en France, sur le site.

## À envoyer aux testeurs

> Salut ! Je teste Avisé, un site d'avis sur des personnes dans un rôle (coloc, vente, équipe…). Tu veux l'essayer ?
> - Il faut avoir 18 ans ou plus.
> - Note seulement un autre testeur qui t'a dit oui, ou une personne inventée, sans @Instagram.
> - N'écris rien de privé ni de blessant, même pour rire.
> - Ne partage pas l'adresse du site.
> - Tes données sont hébergées aux États-Unis. Tu peux tout supprimer quand tu veux, et tout peut être effacé à la fin.
>
> Réponds « d'accord » si ça te va, et dis-moi si les autres testeurs peuvent te noter.

Garde les réponses : elles prouvent l'accord de chacun. Un testeur qui n'a pas dit oui ne peut pas être noté.

## Le message de la première visite

> Avisé est en essai privé, entre adultes invités : ne partage pas l'adresse. Note seulement un autre testeur qui t'a dit oui,
> ou une personne inventée, et sache que tout peut être effacé à la fin.

## Avant d'inviter

| # | Une action | Où |
|---|------------|----|
| 1 | (Fait, dit par Louis le 2026-12-24) Supprime les 2 fiches de vraies personnes | `moderation.md`, section 7 |
| 2 | Crée un courriel réservé à Avisé, sans ton adresse personnelle | Une boîte que tu lis chaque jour |
| 3 | (Reporté par Louis le 2026-12-24 ; à faire avant l'ouverture au public. D'ici là, les textes disent d'écrire à « la personne qui t'a envoyé le lien ».) Ajoute `EXPO_PUBLIC_RESPONSABLE` (ton nom) et `EXPO_PUBLIC_CONTACT` (ce courriel), puis redéploie | Vercel, réglages du projet, « Environment Variables » |
| 4 | Accepte l'entente sur les données | [supabase.com/legal/dpa](https://supabase.com/legal/dpa) |
| 5 | Quand tout le monde est inscrit, ferme les inscriptions | `docs/securite/reglages-essai.md`, qui explique tous les réglages de Supabase |

Pendant l'essai, les courriels des comptes ne sont pas vérifiés : regarde que tu reconnais tout le monde. Sans l'action 5, toute personne qui a l'adresse peut s'inscrire : l'essai n'est privé que si personne ne la partage.

## Pendant

- Ouvre Modération chaque jour. Une personne réelle qui n'a pas dit oui : retire sa fiche tout de suite.
- Un testeur change d'avis : retire sa fiche le jour même.

## À la fin

Dis la date aux testeurs, laisse-les télécharger leurs données, puis efface les comptes et les fiches. Garde seulement ce
que tu as appris, sans nom.

## Les crochets des textes

| Information | Pendant l'essai |
|-------------|-----------------|
| Nom du responsable, courriel | **Nécessaires.** Ils viennent des variables de l'action 3, jamais du dépôt, qui est public. |
| Adresse postale, évaluation et ententes, sauvegardes, journaux, tribunal | Une phrase « Version d'essai privée : … » dit que ce n'est pas encore fait. |
| Date, hébergeur du site | Remplis. |

Avant d'ouvrir au public, cherche « Version d'essai privée » et « essai » dans `docs/juridique` et remplace tout.
