# Relecture juridique des écrans de l'Interface v3 (2e tour)

> Pôle Juridique, 2026-12-18 vers 23 h. Lu dans `interface-v3-099b4e` tel quel, **y compris les
> modifications non commitées** de `fiche/[id].tsx` et `admin.tsx`. Comparé aux migrations de
> `claude/fonctions-v3-e8e3cc` jusqu'à c20d286 (`20261218110000_v3` à `20261218140000_v3_moderation`).
> Aucun fichier de l'Interface n'a été modifié.
>
> **Fidélité** : `src/lib/textes.ts` reprend `charte-v3.md`, `mentions-legales-v3.md` et
> `conditions-utilisation.md` **caractère pour caractère** (vérifié par comparaison automatique). Mais ces trois
> textes ont changé à ce tour, pour suivre ce que la base fait vraiment (expulsion, archive, motifs de
> contestation, blocage) : il faut régénérer `textes.ts` (ligne 1 du tableau).

| # | Fichier | Texte actuel | Texte demandé | Bloquant ? |
|---|---------|--------------|---------------|-----------|
| 1 | `src/lib/textes.ts` | Version du 1er tour des trois textes. Elle dit qu'un compte expulsé est « supprimé avec tes avis » ; la base le garde désactivé avec ses avis masqués. Elle laisse en crochets la durée d'archive, alors que l'archive d'un an existe. Elle ne connaît ni les motifs de contestation ni la règle du blocage. | Recopier tels quels les trois fichiers à jour de `docs/juridique/` (commit de ce tour) : charte (sections « Si une fiche parle de toi » et « Si la règle n'est pas respectée », dernier paragraphe), mentions (sections 2, 4, 9 et 11), conditions (art. 8). | **Oui** : sinon les textes décrivent mal l'expulsion et la conservation des données (Loi 25, art. 8 et 8.2). |
| 2 | `src/app/supprimer-compte.tsx` | Le nom de l'appli n'apparaît nulle part dans le texte. | Titre : « Supprimer ton compte Avisé ». Google exige que la page « reference the app or developer name ». | **Oui pour Google Play** |
| 3 | `src/app/supprimer-compte.tsx` | « tes signalements et contestations sont gardés jusqu'à leur traitement. » | Faux : ils sont effacés avec le compte (`signalements.reporter_id … on delete cascade`). Remplacer tout le texte par le texte du bas de ce document. | **Oui** : c'est la page déclarée à Google, elle doit être exacte. |
| 4 | `src/app/supprimer-compte.tsx` | Ne dit pas que la fiche récupérée est effacée et ne pourra plus être recréée, ni que l'archive de modération et la liste des e-mails bannis restent. | Voir le texte du bas de ce document. | **Oui** (Google : les données gardées doivent être annoncées) |
| 5 | `src/app/connexion.tsx` | Cases « J'ai 18 ans ou plus » et « J'ai lu et j'accepte la charte et les conditions d'utilisation », avec les deux liens. Bouton désactivé sans elles. La base refuse l'inscription sans `majeur` ni `charte`. | Rien à changer. | Conforme |
| 6 | `src/app/(onglets)/moi.tsx` | Interrupteur du top : « Ton nom, ta moyenne et ton meilleur avis seront visibles par tout le monde. » (même phrase dans la question). | « Ton nom, ta ville, ta moyenne, tes qualités et ton meilleur avis du mois seront visibles par tout le monde, même sans compte. Tu peux changer d'avis à tout moment. » L'accord doit être éclairé (Loi 25, art. 14) : dire tout ce que le top affiche (`top_du_mois` renvoie aussi la ville et les qualités). | Non (recommandé) |
| 7 | `src/app/(onglets)/moi.tsx` | Feuille « Supprimer ton compte ? » : « Ton compte, tes avis et ta fiche seront supprimés pour de bon. On ne pourra pas les récupérer. » | « Ton compte, tes avis et ta fiche seront supprimés pour de bon. Ta fiche ne pourra plus être recréée. » (`supprimer_mon_compte` bloque son @Instagram.) | Non |
| 8 | `src/app/fiche/[id].tsx` | Composant `Contester` : un seul champ libre, appel `contester(avis.id, raison)`. Avec la signature d'`api.ts` (`avisId, motif, raison`), la raison part comme motif et la base la refuse (`motif_contestation_check`). | Une liste de 5 motifs (`MOTIFS_CONTESTATION`), puis le champ « Ce qui ne va pas », facultatif sauf pour « Autre ». Libellé de `prive` : « Il révèle une info privée, menace ou accuse d'un crime ». C'est le seul motif que la base place en tête de file, et ce sont les trois cas que les textes promettent de retirer tout de suite. | **Oui** : la contestation, promise par tous les textes, ne fonctionnerait pas. |
| 9 | `src/app/fiche/[id].tsx` | Aide de `Contester` : « Il reste visible pendant la vérification, puis il est gardé ou supprimé selon la charte. » | Ajouter : « S'il révèle une info privée, menace ou accuse d'un crime, il est retiré dès que la modération le lit. » (mentions, section 11). | Non |
| 10 | `src/app/fiche/[id].tsx` | Feuille « Bloquer ce compte ? » : « Tu ne verras plus les avis de X, et il ne pourra plus noter ta fiche. Tu peux le débloquer depuis Moi. » | Pour la propriétaire de la fiche, ajouter : « Ses avis déjà publiés sur ta fiche restent visibles pour les autres. Pour en faire retirer un, conteste-le. » Remplacer « il » par « ce compte » (pronom neutre). | Non, mais à faire avec la règle du blocage (ligne 21) |
| 11 | `src/app/fiche/[id].tsx` | Écran sans compte : « C'est ce qui évite que des gens deviennent un spectacle sans l'avoir choisi. » | « La personne ne l'a pas récupérée : sa fiche n'est visible que des membres connectés. » La phrase actuelle se cite contre Avisé : elle reconnaît que des gens sont là sans l'avoir choisi, et laisse entendre qu'ils sont un spectacle pour les membres connectés. | Non (fortement recommandé) |
| 12 | `src/app/fiche/[id].tsx` | Fiche introuvable : « Elle n'existe pas ou a été supprimée par la personne concernée. » | « Elle n'existe pas ou a été retirée. » La modération retire aussi des fiches, et on ne révèle pas la démarche de la personne. | Non |
| 13 | `src/app/fiche/[id].tsx` | Feuille « Comment ça marche » : « La personne peut récupérer sa fiche, répondre à chaque avis et en contester un. » | « La personne peut récupérer sa fiche, répondre à chaque avis, en contester un ou faire retirer sa fiche. » Le retrait est ce qui rend l'outil défendable (risques-v3, point 9) ; il doit être visible. | Non (recommandé) |
| 14 | `src/app/fiche/[id].tsx` | Mention « Fiche créée par un membre · C'est toi ? Récupère-la ou demande son retrait. » ; dans « Récupérer ta fiche », « Pas d'Instagram ? Écris à [contact] » et « Demander son retrait » (signalement C'est moi). Filtre client du délai de 24 h, doublé par la RLS. | Rien à changer. | Conforme |
| 15 | `src/components/Signaler.tsx` | Après l'envoi : « On vérifie chaque signalement, et ton nom n'y apparaît pas. » | « On vérifie chaque signalement. La personne signalée ne saura pas que c'est toi. » La modération, elle, voit le pseudo du signaleur : la phrase actuelle laisse croire à l'anonymat complet. | Non (exactitude) |
| 16 | `src/app/noter.tsx` | Aide du champ « Un mot » : « Raconte ce que tu as vécu. Les faits, pas les insultes, et rien de privé (adresse, santé, vie intime). » | « Raconte ce que tu as vécu. Pas d'insulte, pas d'accusation de crime, rien de privé (adresse, santé, vie intime). » « Les faits » pousse vers des affirmations factuelles, là où est le risque de diffamation ; la charte interdit surtout l'accusation de crime. | Non (recommandé) |
| 17 | `src/app/noter.tsx` | Case « Cette personne a 18 ans ou plus », avec « C'est ta déclaration : l'appli ne vérifie pas l'âge. » ; « Nouvelle fiche : son nom, son @ ou les deux. Rien d'autre : ni photo, ni adresse. » ; délai de 24 h annoncé ; relation « Relation perso » ; points de l'aperçu ; lien vers la charte ; libellés « Très mauvaise expérience »… | Rien à changer. Les libellés de note parlent de l'expérience, pas de la personne : c'est la bonne formulation. | Conforme |
| 18 | `src/app/admin.tsx` | Confirmation d'Expulser : « Son compte et tous ses avis seront supprimés, et son courriel ne pourra plus servir à s'inscrire. C'est définitif. » | « Tous ses avis seront masqués, il ne pourra plus rien publier, voter, signaler ni contester, et son courriel ne pourra plus servir à s'inscrire. Supprime ensuite les avis qui enfreignent la charte. » C'est ce que fait `expulser` : rien n'est effacé. | Non (écran admin), mais à corriger pour que l'admin sache ce qu'il fait |
| 19 | `src/app/admin.tsx` | Contestations : le motif n'est ni chargé ni affiché, et le tri ne met en tête que les signalements Danger. Pas de bouton Expulser sur une contestation. | Charger `motif_contestation`, l'afficher (libellés de `MOTIFS_CONTESTATION`), trier par `priorite` desc puis date (la colonne existe en base). Ajouter Expulser sur les cartes de contestation. | **Oui** pour le motif et le tri (avec la ligne 8) ; non pour Expulser |
| 20 | `src/app/admin.tsx` | « Supprimer l'avis » : « L'avis sera supprimé définitivement. » | « L'avis sera retiré de l'appli. Une copie reste 1 an dans l'archive, lisible par l'admin seulement. » (`traiter_signalement` archive avant de supprimer.) | Non |
| 21 | Base : `20261218140000_v3_moderation.sql` (Fonctions) | `private.doit_masquer` masque **pour tout le monde** les avis d'un auteur bloqué par la propriétaire de la fiche. | Appliquer la règle tranchée par le Pilotage : ces avis sont cachés pour elle seule (déjà fait par la RLS `mes_bloques`) et restent visibles pour les autres. Retirer la condition sur `blocages` de `doit_masquer` et le déclencheur `maj_masque_blocage`, puis démasquer les avis concernés s'ils ne sont masqués par rien d'autre. | **Oui** : sinon l'appli contredit les textes, et une propriétaire pourrait cacher tous ses avis négatifs en bloquant leurs auteurs. |
| 22 | `src/app/(onglets)/index.tsx` | « À la une » : « Les bons avis récents, sur des personnes qui ont récupéré leur fiche. » ; vide : « Dès qu'une personne de [ville] reçoit un avis de 4 étoiles ou plus, il apparaît ici. » | « Les bons avis récents, sur des personnes qui ont choisi d'apparaître dans le top. » ; vide : « Les bons avis des personnes qui ont rejoint le top apparaîtront ici. » `a_la_une` ne renvoie que des fiches récupérées avec le top activé et un avis avec texte : la promesse actuelle est trop large. | Non |
| 23 | `src/app/(onglets)/index.tsx` | « On parle de toi sur Avisé ? Récupère ta fiche pour voir chaque avis, y répondre et en contester un si besoin. » | Ajouter « … ou la faire retirer ». | Non (recommandé) |
| 24 | `src/app/_layout.tsx` | Balise `robots` posée par JavaScript après le chargement : `noindex, nofollow` partout sauf `/`. | Garder, et ajouter si l'hébergeur le permet un en-tête `X-Robots-Tag: noindex` sur toutes les routes sauf `/` : les robots qui n'exécutent pas le JavaScript ne voient pas la balise. | Non (les fiches non récupérées sont déjà protégées par la RLS) |

## Texte demandé pour `supprimer-compte.tsx` (lignes 2 à 4)

Titre : **Supprimer ton compte Avisé**

```
Dans l'appli Avisé ou sur le site, ouvre **Moi**, puis **Supprimer mon compte**, et confirme.

Ce qui est effacé tout de suite :
- ton compte, ton pseudo et ton adresse courriel ;
- tes avis, tes réponses, tes votes « Utile », tes blocages, tes signalements et tes contestations ;
- ta fiche, si tu l'avais récupérée : elle et ses avis sont effacés, et elle ne pourra plus être recréée.

Ce qui reste :
- une fiche que tu as créée sur quelqu'un d'autre reste, sans tes avis ;
- si la modération avait retiré un de tes avis, sa copie est gardée 1 an dans une archive que seule l'administration peut lire, puis effacée ;
- si ton compte avait été expulsé, ton adresse courriel reste dans la liste qui empêche de se réinscrire.

Tu n'as plus accès à l'appli ? Écris à ${CONTACT} depuis l'adresse de ton compte, en demandant la suppression. On la fait et on te le confirme par courriel dans les 30 jours.
```

## À retenir

- **Bloquant avant publication** : lignes 1, 2, 3, 4, 8, 19 (motif et tri) et 21.
- **Aucune formulation relevée n'expose Avisé à la règle 5.1.1 d'Apple au-delà du concept lui-même.** La
  phrase la plus risquée devant un examinateur ou un tribunal est celle du « spectacle » (ligne 11).
- Les écrans tiennent les promesses de base des textes : âge, accord à la charte, lecture réservée aux
  comptes, délai de 24 h, top désactivé par défaut, contact sans compte, retrait de fiche.
