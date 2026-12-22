# Avant d'ouvrir Avisé : où on en est

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique, mis à jour le 2026-12-22 (v5).
> Chaque point « fait » a été lu dans le code (commit 77ebd7b). **La base en service n'a pas été contrôlée**, ni l'appli
> sur un vrai téléphone.

## Ta liste, dans l'ordre

**N'ouvre pas encore au public.** Des gens auront une fiche sans l'avoir demandé et sans le savoir : seul un avocat peut
dire si c'est permis. Fais les actions 1 à 5 cette semaine, le reste en attendant sa réponse.

| # | Une action | Où |
|---|------------|----|
| 1 | Rends le dépôt privé | GitHub, Settings, « Danger Zone », « Change visibility » |
| 2 | Active la double authentification | GitHub, Supabase, l'hébergeur du site, ta boîte courriel |
| 3 | Supprime les 2 fiches de vraies personnes | `moderation.md`, section 7 |
| 4 | Crée le courriel de contact, et donne l'adresse au Pilotage | Une boîte que tu liras chaque jour |
| 5 | Envoie le courriel à un avocat | Il est déjà écrit au début de `dossier-avocat.md` |
| 6 | Active « Confirm email » | Supabase, Authentication, fournisseur Email |
| 7 | Accepte l'entente sur les données (DPA) et garde une copie | [supabase.com/legal/dpa](https://supabase.com/legal/dpa) |
| 8 | Donne au Pilotage les infos à afficher | La liste est juste en dessous |
| 9 | Complète et signe l'évaluation de vie privée | `efvp-brouillon.md`, après l'avis de l'avocat |
| 10 | Essaie l'appli sur ton téléphone | Noter, contester, signaler, supprimer un compte |
| 11 | Mets le site en ligne avec son nom de domaine | Avec le Pilotage |
| 12 | Ouvre la file de modération chaque jour | Moi, puis Modération. Un « Danger » se traite en 24 h. |

**Les infos de l'action 8 :**
- le nom et l'adresse postale à afficher, et ton titre (tu es responsable des renseignements personnels par défaut) ;
- la région de la base, et la durée des sauvegardes et des journaux : elles se lisent dans Supabase ;
- le nom de l'hébergeur du site et du service qui envoie les courriels.

**Pour les stores, plus tard :**

| # | Une action | À savoir |
|---|------------|----------|
| 13 | Crée ton compte Google Play | S'il est personnel et récent, il faut 12 testeurs pendant 14 jours de suite |
| 14 | Crée ton compte Apple Developer | Ton nom, ou celui de ta société, sera affiché |
| 15 | Donne un mot de passe aux 2 comptes de démo | Avec des personnes inventées seulement |

**Deux décisions à prendre avec l'avocat :** publier en ton nom ou créer une société, et quoi faire s'il dit non aux fiches
créées sans accord (renoncer, ou n'ouvrir qu'avec des fiches récupérées).

---

## A. Ce qui est fait dans le code

Les migrations sont dans `supabase/migrations/`, les écrans dans `src/app/`.

### Inscription et accès

| Point | Preuve |
|-------|--------|
| 18 ans ou plus, refusé par la base sinon | `20261217100003_majeur.sql`, `connexion.tsx` |
| Accord à la charte et aux conditions, refusé par la base sinon | `20261218110000_v3.sql` (partie 9), `connexion.tsx` |
| La fiche exige la case « 18 ans ou plus » | `20261217002235_schema.sql`, `noter.tsx` |
| Sans compte, seules les fiches récupérées se lisent, par une règle de la base | `20261218110000_v3.sql` (partie 4), test dans `tests/db/v3.test.ts` |
| Recherche à 3 caractères au moins, dans l'appli | `(onglets)/chercher.tsx` |
| `noindex` sur tout le site | `vercel.json`, `_layout.tsx` |

### Avis

| Point | Preuve |
|-------|--------|
| Rôle obligatoire, liste fermée de 6, un avis par rôle | `20261219100000_v4_roles.sql` |
| 2 rôles au plus par auteur et par fiche | `20261219110000_v4_relecture.sql` |
| Avis sans rôle lisibles seulement par leur auteur et l'admin | `20261219110000_v4_relecture.sql` |
| Aucun libellé de vie privée à l'écran | `src/lib/api.ts` (`ROLES`), `src/lib/roles.ts` |
| Avis à 2 ★ ou moins caché 24 h, par une règle de la base | `20261218110000_v3.sql` (parties 3 et 4) |
| Filtre : insultes et accusations de crime | `20261217100002_coeur_v2.sql`, `20261217100004_durcissement.sql` |
| Filtre : téléphones et adresses | `20261218160000_v3_relecture.sql` (partie 7) |
| Avertissement si l'avis touche un sujet interdit | `src/lib/sujets.ts`, `noter.tsx` |
| 10 nouveaux avis au plus par 24 h, pas d'avis sur soi | `20261217100002_coeur_v2.sql`, `20261219100000_v4_roles.sql` |
| Plus de fil « derniers avis » : l'accueil ne montre que des fiches qui l'ont accepté | `20261219100000_v4_roles.sql` (`a_la_une`) |

### Personnes notées

| Point | Preuve |
|-------|--------|
| Récupérer sa fiche par un code Instagram validé par l'admin | `20261218160000_v3_relecture.sql`, `fiche/[id].tsx`, `admin.tsx` |
| Répondre, contester avec un motif, supprimer sa fiche | `fiche/[id].tsx`, `20261218140000_v3_moderation.sql` |
| Mention « Fiche créée par un membre. C'est toi ? » | `fiche/[id].tsx` |
| Voie sans compte : contact affiché sur l'accueil | `(onglets)/index.tsx` (**le courriel manque**, action 4) |
| Top désactivé par défaut, question claire | `20261218130000_v3_juridique.sql`, `(onglets)/moi.tsx` |

### Modération et effacement

| Point | Preuve |
|-------|--------|
| Signaler un avis ou une fiche, motif « Danger » avec les numéros d'aide | `src/components/Signaler.tsx` |
| Masquage à 3 signaleurs, réponses masquées avec l'avis | `20261218150000_v3_blocage_prive.sql`, `20261218140000_v3_moderation.sql` |
| Bloquer un auteur | `20261217100002_coeur_v2.sql`, `fiche/[id].tsx` |
| Expulser, sans retour possible avec le même courriel | `20261218160000_v3_relecture.sql`, `admin.tsx` |
| File admin triée, danger et info privée en premier, confirmation avant chaque action | `admin.tsx` |
| Archive d'un an, signalements effacés après 12 mois, chaque jour | `20261218140000_v3_moderation.sql` |
| Copie de l'avis signalé affichée s'il a changé ou disparu ; « Danger » sans avis : « Classer », jamais « Supprimer la fiche » ; avertissement après 11 mois | `src/app/admin.tsx` (branche d'assemblage, commit ecde15a) |
| Durées des textes comparées à la migration, ligne par ligne : copie vidée après 90 jours, signalement jamais traité effacé après 12 mois, identifiant de l'auteur retiré avec son compte (appliquée selon Louis, non contrôlé) | `20261222112000_v5_durees.sql`, `tests/db/local/regles/86_durees.sql` |
| Supprimer son compte dans l'appli, et page publique pour Google | `(onglets)/moi.tsx`, `supprimer-compte.tsx` |
| Mot de passe oublié | `connexion.tsx`, `nouveau-mot-de-passe.tsx` |

### Textes et stores

| Point | Preuve |
|-------|--------|
| Charte, conditions, confidentialité et suppression de compte dans l'appli | `src/lib/textes.ts`, généré par `docs/juridique/generer-textes.mjs` |
| Aucun SDK de publicité, de statistiques ou de suivi | `package.json` |
| Plan B iOS : fiches récupérées seulement, éteint par défaut | `src/lib/reglages.ts` |
| Textes des fiches de stores et notes pour Apple | `fiche-store.md` |

## B. Ce qui reste à faire par les pôles

| Point | Qui | Avant d'ouvrir ? |
|-------|-----|:----------------:|
| Remplacer les crochets des textes par les vraies infos | Juridique, dès l'action 8 | Oui |
| Dire à l'écran qu'une fiche récupérée se lit sans compte, et l'essentiel de la confidentialité à l'inscription (`audit-loi.md`, points 8 à 10) | Fonctions | Oui |
| Demande de retrait sans compte, copie de ses données, version des textes acceptés (v6) | Sécurité, Fonctions | Oui |
| Publier la réponse d'une personne sans compte. Aujourd'hui, à la main (`moderation.md`, 4.3). | Fonctions | Non |
| Refuser une fiche avec un seul prénom et sans @ | Fonctions | Non |
| Numéros d'aide d'autres pays | Juridique | Seulement avant d'ouvrir hors du Canada |

Les migrations `20261223100000_v6_droits_personnes.sql`, `20261223100001_v6_relecture.sql` et
`20261223120000_v6_reponses.sql` sont écrites, **pas
appliquées** : les textes les décrivent déjà. Les appliquer avant leur mise en ligne, ou en même temps.

Toutes les migrations v5 sont appliquées **selon Louis (2026-12-22), non contrôlé** : à vérifier avant d'ouvrir.

**À tenir toi-même, sans date de fin :** le registre des incidents, même vide (`registre-incidents.md`, dans un fichier
**privé**), et le nom de la personne qui te remplace quand tu pars.

## C. Le risque de refus ou de plainte

Ce sont des estimations du pôle Juridique, pas des statistiques. Le raisonnement et les sources sont dans `risques-v4.md`.

| | Risque estimé | Pourquoi |
|---|---|---|
| Apple, version complète | Refus 45 à 60 % | Règle 5.1.1 (viii) : pas de renseignements compilés sans l'accord de la personne |
| Apple, fiches récupérées seulement | Refus 15 à 25 % | Reste la règle 1.2, sur le harcèlement |
| Google Play | Faible à moyen | Le vrai risque est un retrait après des plaintes |
| Loi 25 et Code civil | Moyen, plus faible pour proprio et prestataire | Personnes non consentantes et non prévenues |

- **Sanctions** (Loi 25, art. 90.12 et 91, lus le 18 décembre) : jusqu'à 50 000 $ de sanction administrative et de
  5 000 $ à 100 000 $ d'amende pénale pour une personne physique.
- **La meilleure protection au quotidien** est d'agir vite : un hébergeur est protégé tant qu'il agit promptement quand il
  apprend qu'un contenu est illicite (loi sur le cadre juridique des technologies de l'information, art. 22).

## D. L'ordre de lancement

1. **Web**, quand les actions 1 à 12 et la partie B sont faites : universités et amis majeurs, à Montréal. Quelques semaines de vraie
   modération serviront de preuve devant les stores.
2. **Android**, version complète. Le test fermé de 14 jours peut démarrer pendant le lancement web.
3. **iOS**, version complète d'abord. Si Apple cite 5.1.1 (viii) ou 5.1.2, passer `PLAN_B_IOS` à `true` et soumettre
   de nouveau. Ne pas plaider deux fois la même version.

## E. Sources

Règles d'Apple (16 octobre 2026) et de Google Play, LégisQuébec (à jour au 15 octobre 2026) : lues les 18 et 19 décembre.
Le 22 décembre, LégisQuébec et le site de la Commission étaient inaccessibles depuis notre environnement. Les articles
restés « à vérifier » sont dans `audit-loi.md` et dans `efvp-brouillon.md`, annexe A.
