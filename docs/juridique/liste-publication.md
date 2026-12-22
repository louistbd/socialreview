# Avant d'ouvrir Avisé : où on en est

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique, mis à jour le 2026-12-22 (v5).
> Chaque point « fait » a été lu dans le code de la branche `claude/v5-juridique` (base : commit b6d9438). **La base en
> service n'a pas été contrôlée**, ni l'appli sur un vrai téléphone.

## Le résumé (deux minutes)

**L'appli est presque prête. Ce qui manque, ce sont surtout des démarches que toi seul peux faire.** Sur les règles
demandées à l'appli, tout ce qui bloquait est codé, sauf une chose : ton courriel de contact, que l'appli affiche encore
sous la forme « [À REMPLIR PAR LOUIS] ».

**N'ouvre pas encore au public.** Le risque principal n'est pas technique : des gens auront une fiche sans l'avoir
demandé et sans le savoir. Seul un avocat peut dire si c'est permis, et à quelles conditions.

**Ce que tu as à faire, dans cet ordre :**

| # | Démarche | Ce qui est prêt |
|---|----------|-----------------|
| 1 | **Rendre le dépôt GitHub privé.** Il montre des noms de vraies personnes, y compris dans des captures et dans l'historique, et notre analyse des risques. | Rien à préparer, c'est un réglage |
| 2 | **Supprimer les 2 fiches de vraies personnes** qui restent dans la base (personne A et personne B) | `moderation.md`, section 7 |
| 3 | **Créer le courriel de contact** et le donner au Pilotage | Sa place est prévue partout |
| 4 | **Prendre rendez-vous avec un avocat** : c'est ce qui prend le plus de temps, lance-le tôt | `dossier-avocat.md` : le courriel à envoyer, le résumé, les questions |
| 5 | **Accepter le DPA de Supabase** (l'entente sur les données) et en garder une copie | Lien plus bas, C5 |
| 6 | **Compléter et signer l'EFVP**, l'évaluation que la loi demande avant d'envoyer des données hors du Québec | `efvp-brouillon.md`, à compléter |
| 7 | **Activer « Confirm email »** dans Supabase | Chemin plus bas, C7 |
| 8 | **Donner les infos à afficher** : nom, titre, adresse, dates | Liste plus bas, C8 |
| 9 | **T'engager à ouvrir la file de modération chaque jour** et tenir le registre des incidents | `moderation.md`, `registre-incidents.md` |

**Ensuite** : le web d'abord, puis Android (12 testeurs pendant 14 jours si ton compte est personnel et récent), puis iOS.
Apple reste le plus incertain : à notre avis, environ une chance sur deux d'être refusé la première fois. Un plan B est
déjà dans le code.

**Trois décisions qui t'appartiennent :**
- publier en ton nom ou créer une société ;
- quelle adresse postale afficher ;
- ce que tu fais si l'avocat dit non aux fiches créées sans accord : renoncer, ou n'ouvrir qu'avec des fiches récupérées.

---

**[B]** veut dire bloquant.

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
| Voie sans compte : contact affiché sur l'accueil | `(onglets)/index.tsx` (**le courriel manque**, B1) |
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
| Durées des textes comparées à la migration, ligne par ligne : copie vidée après 90 jours, signalement jamais traité effacé après 12 mois, identifiant de l'auteur retiré avec son compte (pas encore appliquée, voir B2) | `20261222112000_v5_durees.sql`, `tests/db/local/regles/86_durees.sql` |
| Supprimer son compte dans l'appli, et page publique pour Google | `(onglets)/moi.tsx`, `supprimer-compte.tsx` |
| Mot de passe oublié | `connexion.tsx`, `nouveau-mot-de-passe.tsx` |

### Textes et stores

| Point | Preuve |
|-------|--------|
| Charte, conditions, confidentialité et suppression de compte dans l'appli | `src/lib/textes.ts`, généré par `docs/juridique/generer-textes.mjs` |
| Aucun SDK de publicité, de statistiques ou de suivi | `package.json` |
| Plan B iOS : fiches récupérées seulement, éteint par défaut | `src/lib/reglages.ts` |
| Textes des fiches de stores et notes pour Apple | `fiche-store.md` |

## B. Ce qui reste dans l'appli

| # | Point | Qui | Bloquant ? |
|---|-------|-----|------------|
| B1 | Mettre le vrai courriel de contact et les autres crochets : modifier les sources, puis lancer `generer-textes.mjs` | Juridique, dès que Louis les donne | **[B tous]** |
| B2 | Appliquer `20261222111000_v5_file_moderation.sql`, puis `20261222112000_v5_durees.sql` : la politique de confidentialité les décrit déjà. Les autres sont notées comme appliquées par le Pilotage, à vérifier avant d'ouvrir. | Louis, avec le Pilotage | **[B tous]** |
| B3 | Essayer sur un vrai téléphone : noter, contester, signaler, supprimer son compte, file admin | Louis | **[B tous]** |
| B4 | Garder la version et la date des conditions acceptées. Aujourd'hui, on garde seulement « charte : oui ». | Fonctions, Sécurité | Non, utile en cas de litige |
| B5 | Publier la réponse d'une personne sans compte. Aujourd'hui, à la main dans Supabase (`moderation.md`, 4.3). | Fonctions | Non |
| B6 | Refuser une fiche avec un seul prénom et sans @ (risque d'erreur de personne) | Fonctions | Non |
| B7 | Numéros d'aide d'autres pays | Juridique | Seulement avant d'ouvrir hors du Canada |

## C. Ce que Louis doit faire lui-même

- [ ] **C1 [B tous] Rendre le dépôt privé.** Sur GitHub : Settings, puis « Danger Zone », puis « Change visibility ». Avant,
      vérifie que l'hébergeur du site garde son accès au dépôt. Effacer les noms dans les fichiers ne les retire pas de
      l'historique.
- [ ] **C2 [B tous] Supprimer les 2 fiches de vraies personnes.** Leurs avis sont déjà supprimés, d'après
      `docs/pilotage/retour-louis.md`. Personne d'autre ne doit le faire à ta place.
- [ ] **C3 [B tous] Créer le courriel de contact**, par exemple contact@ ton domaine. Il faut le lire chaque jour : c'est la
      seule voie pour quelqu'un qui n'a pas de compte.
- [ ] **C4 [B tous] Consulter un avocat** et obtenir un avis **écrit**. Tout est dans `dossier-avocat.md`.
- [ ] **C5 [B tous] Accepter le DPA de Supabase** ([supabase.com/legal/dpa](https://supabase.com/legal/dpa)) et en garder
      une copie datée. L'art. 17 de la Loi 25 demande une entente écrite. Vérifie aussi celle de l'hébergeur du site.
- [ ] **C6 [B tous] Terminer l'EFVP** : `efvp-brouillon.md`. Elle doit être faite **avant** l'ouverture (art. 3.3 et 17).
- [ ] **C7 [B tous] Activer « Confirm email »** : Supabase, Authentication, fournisseur Email. Sans ça, un compte jetable
      suffit pour lire toutes les fiches.
- [ ] **C8 [B tous] Donner les infos à afficher** :
  - nom de l'éditeur et adresse postale ;
  - ton nom et ton titre, comme responsable des renseignements personnels (art. 3.1 : c'est toi par défaut) ;
  - région, durée des sauvegardes et des journaux, dans le tableau de bord Supabase ;
  - hébergeur du site et service qui envoie les courriels ;
  - dates : EFVP, DPA, publication ;
  - tribunal compétent, après l'avis de l'avocat.
- [ ] **C9 [B tous] Tenir un registre des incidents**, même vide (art. 3.8) : copie `registre-incidents.md` dans un fichier
      **privé**.
- [ ] **C10 [B tous] Modérer chaque jour**, « Danger » en 24 h au plus. Choisis qui te remplace quand tu pars.
- [ ] **C11 [B tous] Protéger tes accès** : double authentification sur GitHub, Supabase, l'hébergeur et la boîte de contact.
- [ ] **C12 [B web] Nom de domaine et mise en ligne.** Les pages `/legal`, `/conditions` et `/supprimer-compte` doivent
      s'ouvrir sans compte.
- [ ] **C13 [B stores] Comptes de démo** : un mot de passe pour les deux comptes de démo, et 2 ou 3 personnes **inventées**
      dans les rôles proprio, vendeur(se) et prestataire.
- [ ] **C14 [B Android] Compte Google Play Console.** S'il est personnel et créé après le 13 novembre 2023, il faut 12
      testeurs inscrits pendant 14 jours de suite. Commence à les recruter.
- [ ] **C15 [B iOS] Apple Developer Program.** Regarde quel nom sera affiché comme vendeur.

## D. Le risque de refus ou de plainte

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

## E. L'ordre de lancement

1. **Web**, quand B1 à B3 et C1 à C12 sont faits : universités et amis majeurs, à Montréal. Quelques semaines de vraie
   modération serviront de preuve devant les stores.
2. **Android**, version complète. Le test fermé de 14 jours peut démarrer pendant le lancement web.
3. **iOS**, version complète d'abord. Si Apple cite 5.1.1 (viii) ou 5.1.2, passer `PLAN_B_IOS` à `true` et soumettre
   de nouveau. Ne pas plaider deux fois la même version.

## F. Sources

Règles d'Apple (16 octobre 2026) et de Google Play, LégisQuébec (à jour au 15 octobre 2026) : lues les 18 et 19 décembre.
Le 22 décembre, LégisQuébec et le site de la Commission étaient inaccessibles depuis notre environnement. Les articles
restés « à vérifier » sont dans `efvp-brouillon.md`, annexe A.
