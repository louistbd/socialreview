# Appli d'avis — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une appli Expo (iPhone, Android, web) où l'on crée des fiches sur des gens (nom ou @Insta + région), on les note sur 5 avec un avis signé, et où la personne peut récupérer, répondre et supprimer sa fiche, avec signalements traités par un admin.

**Architecture:** Toutes les règles métier vivent dans Postgres (Supabase) : contraintes, RLS, et quelques fonctions RPC pour les actions multi-étapes. L'appli Expo (expo-router) n'est qu'un affichage qui appelle supabase-js. Les tests de règles tournent contre le projet Supabase de dev avec deux comptes de test.

**Tech Stack:** Expo (dernier SDK via `create-expo-app`), TypeScript, expo-router, @supabase/supabase-js, @react-native-async-storage/async-storage, jest-expo, Supabase CLI (`npx supabase`).

**Spec:** `docs/superpowers/specs/2026-12-16-appli-avis-design.md`

## Prérequis (Louis, une seule fois, avant la tâche 2)

1. Créer un compte gratuit sur supabase.com et un projet (région Europe).
2. Créer `C:\Users\louis\OneDrive\Desktop\app\.env` (jamais commité) avec :
   `EXPO_PUBLIC_SUPABASE_URL=…`, `EXPO_PUBLIC_SUPABASE_ANON_KEY=…`, `SUPABASE_SERVICE_ROLE_KEY=…` (Settings → API).
3. `npx supabase login` puis `npx supabase link --project-ref <ref>` (demande le mot de passe de la base).

## Global Constraints

- Jamais d'adresse : la localisation est une `region` de la liste fermée (18 valeurs, `lib/regions.ts`).
- Avis : note entière 1–5, texte facultatif ≤ 1000 caractères. Réponse ≤ 1000 caractères.
- Pseudo unique, 3–20 caractères `[a-zA-Z0-9_.]`.
- @Insta stocké normalisé : minuscules, sans `@`, sans URL, regex `^[a-z0-9._]{1,30}$`, unique.
- Un avis par (fiche, auteur). Pas d'avis sur sa propre fiche.
- Case « 18 ans ou plus » obligatoire (`adulte = true`) à la création de fiche.
- Lecture possible sans compte ; toute écriture exige un compte.
- Toute règle est imposée en base (contrainte, RLS ou RPC) ; l'appli ne fait qu'afficher les erreurs.
- `.env` dans `.gitignore`. La clé service_role ne sert qu'aux tests, jamais dans l'appli.
- Textes de l'interface en français.

## Review Focus

1. @Insta saisi sous forme `@Tom.DBS`, ` tom.dbs `, `instagram.com/tom.dbs/` → même fiche `tom.dbs` (test tâche 1 + tâche 3).
2. Quelqu'un renote une personne déjà notée → son avis est modifié, pas d'erreur ni de doublon (test tâche 3).
3. Fiche supprimée par sa propriétaire puis recréée par un autre → refus avec message clair (test tâche 3).
4. Un non-admin appelle directement `valider_claim` ou supprime un avis d'autrui via l'API → refus (test tâche 3).
5. Recherche avec `%` ou `_` dans le texte → traités comme des caractères, pas des jokers (test tâche 5).

---

### Task 1: Projet Expo, tests et utilitaires purs

**Files:**
- Create: projet via `npx create-expo-app@latest . --template default` (dans le dossier actuel), puis supprimer les écrans d'exemple (`npm run reset-project`)
- Create: `lib/insta.ts`, `lib/regions.ts`, `tests/insta.test.ts`
- Modify: `.gitignore` (ajouter `.env`), `package.json` (script `"test": "jest"`, preset `jest-expo`)

**Interfaces:**
- Produces: `normalizeInsta(input: string): string | null` (null si invalide) ; `REGIONS: readonly string[]` (18 valeurs exactes ci-dessous) ; `type Region = typeof REGIONS[number]`.

`REGIONS` = Auvergne-Rhône-Alpes, Bourgogne-Franche-Comté, Bretagne, Centre-Val de Loire, Corse, Grand Est, Hauts-de-France, Île-de-France, Normandie, Nouvelle-Aquitaine, Occitanie, Pays de la Loire, Provence-Alpes-Côte d'Azur, Guadeloupe, Martinique, Guyane, La Réunion, Mayotte.

- [ ] **Step 1:** `git init`, créer le projet, `npx expo install jest-expo jest @types/jest`, ajouter `.env` au `.gitignore`.
- [ ] **Step 2: Test qui échoue** `tests/insta.test.ts` :
```ts
expect(normalizeInsta('@Tom.DBS')).toBe('tom.dbs');
expect(normalizeInsta('  tom.dbs ')).toBe('tom.dbs');
expect(normalizeInsta('https://www.instagram.com/tom.dbs/')).toBe('tom.dbs');
expect(normalizeInsta('instagram.com/tom.dbs?igsh=xyz')).toBe('tom.dbs');
expect(normalizeInsta('tom dbs')).toBeNull();
expect(normalizeInsta('')).toBeNull();
expect(normalizeInsta('a'.repeat(31))).toBeNull();
expect(REGIONS).toHaveLength(18);
```
- [ ] **Step 3:** `npm test` → FAIL (module introuvable).
- [ ] **Step 4:** Implémenter `normalizeInsta` (trim, minuscules, retirer préfixe URL instagram et `?…`, `/` final, `@` initial, puis tester la regex) et `REGIONS`.
- [ ] **Step 5:** `npm test` → PASS. `npx expo start --web` affiche un écran vide sans erreur.
- [ ] **Step 6:** Commit `init: projet Expo, normalizeInsta, régions`.

### Task 2: Schéma de base et RLS

**Files:**
- Create: `supabase/migrations/20261216000001_schema.sql`, `tests/db/helpers.ts`, `tests/db/schema.test.ts`

**Interfaces:**
- Consumes: `REGIONS` (mêmes 18 libellés dans l'enum SQL `region`).
- Produces (tables, schéma `public`) :
  - `profiles(id uuid pk → auth.users on delete cascade, pseudo text unique, is_admin bool default false, created_at)` — créé par trigger `on auth.users insert` depuis `raw_user_meta_data->>'pseudo'`.
  - `fiches(id uuid pk, nom text 1–60 not null, insta text unique null check regex, region region not null, adulte bool not null check (adulte), owner_id uuid null → profiles, created_by uuid → profiles, created_at)`.
  - `avis(id uuid pk, fiche_id → fiches on delete cascade, author_id → profiles, note smallint check 1–5, texte text null check ≤1000, created_at, updated_at, unique(fiche_id, author_id))`.
  - `reponses(avis_id uuid pk → avis on delete cascade, texte text not null check 1–1000, created_at)`.
  - `blocked_instas(insta text pk, created_at)`.
  - `signalements(id, fiche_id null → fiches on delete cascade, avis_id null → avis on delete cascade, motif enum('harcelement','faux','mineur','cest_moi','autre'), detail text null ≤500, reporter_id → profiles, statut enum('en_attente','supprime','rejete') default 'en_attente', created_at, check exactement un de fiche_id/avis_id)`.
  - `claims(id, fiche_id → fiches on delete cascade, user_id → profiles, code text not null, statut enum('en_attente','valide','rejete') default 'en_attente', created_at)`, index unique partiel `(fiche_id, user_id) where statut='en_attente'`.
  - Vue `fiche_stats(fiche_id, moyenne numeric(2,1), nb int)` avec `security_invoker = true`.
  - Fonction `is_admin() returns bool` (security definer, stable, `search_path = ''`).
- Test helpers : `adminClient()` (service role), `makeUser(pseudo): Promise<SupabaseClient>` (crée l'utilisateur confirmé via `auth.admin.createUser` puis se connecte avec la clé anon), `anonClient()`, `cleanup()` (supprime les utilisateurs de test, préfixe pseudo `t_`).

RLS (activée sur toutes les tables) :
- Lecture `anon` + `authenticated` : profiles (pseudo seulement via vue ou colonnes publiques), fiches, avis, reponses, fiche_stats.
- avis : insert/update/delete par `author_id = auth.uid()` ; insert refusé si `fiches.owner_id = auth.uid()` ; delete aussi si `is_admin()`.
- fiches : pas d'insert direct (passe par `noter`, tâche 3) ; delete si `is_admin()`.
- reponses : insert/update/delete si l'utilisateur est `owner_id` de la fiche de l'avis.
- signalements : insert par `reporter_id = auth.uid()` ; select/update si `is_admin()`.
- claims : insert/select par `user_id = auth.uid()` ; select/update si `is_admin()`.
- blocked_instas : aucun accès direct.

- [ ] **Step 1: Tests qui échouent** `tests/db/schema.test.ts` (`@jest-environment node`, charge `.env`) :
  - anon lit `fiches` sans erreur ; anon ne peut pas insérer d'avis.
  - un avis avec `note: 6` ou `texte` de 1001 caractères → erreur.
  - user A ne peut ni modifier ni supprimer l'avis de user B (0 ligne affectée).
  - le propriétaire d'une fiche ne peut pas y insérer d'avis.
  - user non-admin ne lit pas `signalements`.
  - pseudo `ab` refusé à l'inscription.
- [ ] **Step 2:** `npm test -- tests/db` → FAIL (tables absentes).
- [ ] **Step 3:** Écrire la migration, `npx supabase db push`.
- [ ] **Step 4:** `npm test -- tests/db` → PASS. Vérifier `npx supabase db lint` sans erreur.
- [ ] **Step 5:** Commit `db: schéma, contraintes et RLS`.

### Task 3: Fonctions RPC

**Files:**
- Create: `supabase/migrations/20261216000002_rpc.sql`, `tests/db/rpc.test.ts`

**Interfaces:**
- Consumes: tables de la tâche 2.
- Produces (toutes `security definer`, `search_path = ''`, vérifient `auth.uid()` non nul) :
  - `noter(p_fiche_id uuid, p_nom text, p_insta text, p_region region, p_adulte bool, p_note int, p_texte text) returns uuid` — si `p_fiche_id` null : retrouve la fiche par `p_insta` normalisé s'il existe, sinon la crée (refus si insta dans `blocked_instas` : erreur `'fiche_bloquee'`) ; puis upsert de l'avis sur `(fiche_id, author_id)` ; refus `'auto_avis'` si l'appelant est propriétaire. Renvoie l'id de la fiche. Normalisation SQL identique à `normalizeInsta` (minuscules, sans `@`, regex) ; l'appli envoie déjà la valeur normalisée.
  - `demander_claim(p_fiche_id uuid) returns text` — fiche avec insta et sans propriétaire uniquement, sinon erreur `'non_recuperable'` ; crée un claim avec un code de 6 caractères `[A-Z0-9]` et le renvoie (renvoie le code existant si un claim est déjà en attente).
  - `valider_claim(p_claim_id uuid, p_ok bool) returns void` — refus `'interdit'` si non `is_admin()` ; si ok : `fiches.owner_id = claims.user_id`, supprime les avis que la propriétaire avait écrits sur sa propre fiche, statut `valide` ; sinon `rejete`.
  - `supprimer_ma_fiche(p_fiche_id uuid) returns void` — refus `'interdit'` si l'appelant n'est pas `owner_id` ; insère l'insta dans `blocked_instas`, supprime la fiche (cascade).
  - `traiter_signalement(p_id uuid, p_supprimer bool) returns void` — admin seulement ; si supprimer, supprime l'avis ou la fiche visée (statut `supprime`), sinon `rejete`.

- [ ] **Step 1: Tests qui échouent** `tests/db/rpc.test.ts` :
  - `noter` sans fiche avec insta `'tom.dbs'` crée une fiche ; un 2ᵉ appel d'un autre user avec `'tom.dbs'` renvoie la **même** fiche.
  - le même user appelle `noter` deux fois sur la même fiche → 1 seul avis, note mise à jour.
  - `p_adulte = false` → erreur ; `p_note = 0` → erreur.
  - claim : user B demande, user non-admin appelle `valider_claim` → erreur `interdit` ; admin (`is_admin` mis à true via service role) valide → `owner_id = B`.
  - B (propriétaire) appelle `noter` sur sa fiche → erreur `auto_avis`.
  - B appelle `supprimer_ma_fiche` → fiche et avis disparus ; user A rappelle `noter` avec `'tom.dbs'` → erreur `fiche_bloquee`.
  - user A appelle `supprimer_ma_fiche` sur une fiche dont il n'est pas propriétaire → erreur `interdit`.
- [ ] **Step 2:** `npm test -- tests/db/rpc` → FAIL.
- [ ] **Step 3:** Écrire la migration, `npx supabase db push`.
- [ ] **Step 4:** `npm test` → tout PASS.
- [ ] **Step 5:** Commit `db: fonctions noter, claims, suppression, signalements`.

### Task 4: Client Supabase, session, connexion

**Files:**
- Create: `lib/supabase.ts`, `lib/useSession.ts`, `lib/erreurs.ts`, `app/_layout.tsx`, `app/connexion.tsx`

**Interfaces:**
- Produces: `supabase: SupabaseClient` (AsyncStorage pour la session, `detectSessionInUrl: false`) ; `useSession(): { session: Session | null; profil: { id: string; pseudo: string; is_admin: boolean } | null; loading: boolean }` ; `messageErreur(e: { message: string }): string` qui traduit `fiche_bloquee`, `auto_avis`, `interdit`, `non_recuperable`, violation d'unicité de pseudo et contraintes de longueur en phrases françaises (défaut : « Une erreur est survenue. »).

- [ ] **Step 1: Test qui échoue** `tests/erreurs.test.ts` : `messageErreur({message:'fiche_bloquee'})` contient « supprimée par la personne » ; `messageErreur({message:'xyz'})` vaut « Une erreur est survenue. ».
- [ ] **Step 2:** `npm test` → FAIL ; implémenter ; → PASS.
- [ ] **Step 3:** Écran connexion : bascule « Se connecter / Créer un compte », champs e-mail, mot de passe, pseudo (inscription seulement, passé en `options.data.pseudo`). Après succès → retour à l'écran précédent.
- [ ] **Step 4: Vérification manuelle** (`npx expo start --web`) : créer un compte, se déconnecter, se reconnecter ; la ligne `profiles` existe avec le bon pseudo.
- [ ] **Step 5:** Commit `app: connexion et session`.

### Task 5: Accueil et fiche

**Files:**
- Create: `app/index.tsx`, `app/fiche/[id].tsx`, `components/Etoiles.tsx`, `components/AvisCard.tsx`, `lib/recherche.ts`, `tests/recherche.test.ts`

**Interfaces:**
- Produces: `escapeLike(s: string): string` (échappe `\`, `%`, `_`) ; `<Etoiles valeur={number} onChange?={(n:number)=>void} />` (lecture seule sans `onChange`, demi-étoile en lecture) ; `<AvisCard avis={…} reponse?={…} />` (pseudo auteur, étoiles, date relative, texte, bouton ⚑ fourni en tâche 7).

- [ ] **Step 1: Test qui échoue** : `escapeLike('50%_a')` → `'50\\%\\_a'`. FAIL → implémenter → PASS.
- [ ] **Step 2:** Accueil : recherche (`ilike` sur `nom` et `insta` avec `escapeLike`, 20 résultats, avec moyenne via `fiche_stats`) ; sans recherche, fil des 30 derniers avis (pseudo → nom de la fiche, étoiles, extrait) ; bouton « + Noter » (vers `/connexion` si non connecté, sinon `/noter`).
- [ ] **Step 3:** Fiche : nom, @insta, région, moyenne + nombre d'avis, bouton « Noter <prénom> » (`/noter?fiche=<id>`), liste des avis avec réponses.
- [ ] **Step 4: Vérification manuelle** : avec les données des tests, la recherche « tom » trouve la fiche ; la recherche « % » ne renvoie pas tout.
- [ ] **Step 5:** Commit `app: accueil et fiche`.

### Task 6: Écran Noter

**Files:**
- Create: `app/noter.tsx`

**Interfaces:**
- Consumes: `noter` RPC, `normalizeInsta`, `REGIONS`, `Etoiles`, `messageErreur`.

- [ ] **Step 1:** Si `?fiche=<id>` : préremplir note/texte avec l'avis existant de l'utilisateur s'il y en a un. Sinon : champs nom, @Insta (facultatif, validé par `normalizeInsta` avec message si invalide), région (liste `REGIONS`), case « Cette personne a 18 ans ou plus » ; pendant la saisie, proposer les fiches existantes correspondantes pour éviter les doublons.
- [ ] **Step 2:** Étoiles (obligatoires), texte (compteur `x/1000`), bouton « Publier » désactivé tant que note absente ou case non cochée → `noter(...)` → redirection vers la fiche. Erreurs via `messageErreur`.
- [ ] **Step 3: Vérification manuelle** : créer une fiche, renoter la même personne (l'avis est modifié), tenter de recréer une fiche bloquée (message clair).
- [ ] **Step 4:** Commit `app: noter`.

### Task 7: Signalement, compte, récupération et réponses

**Files:**
- Create: `components/SignalerBouton.tsx`, `app/compte.tsx`
- Modify: `components/AvisCard.tsx`, `app/fiche/[id].tsx`

**Interfaces:**
- Produces: `<SignalerBouton cible={{ fiche_id: string } | { avis_id: string }} />` — ouvre un choix de motif (Harcèlement, Faux / mensonger, Personne mineure, C'est moi et je veux la supprimer, Autre) + détail facultatif → insert `signalements` → « Merci, on regarde ça. ».

- [ ] **Step 1:** ⚑ sur chaque avis et sur la fiche (connexion requise).
- [ ] **Step 2:** Fiche sans propriétaire avec insta : lien « C'est toi ? Récupère ta fiche » → `demander_claim` → afficher le code et la consigne « Mets ce code dans ta bio Insta, on valide sous peu. ».
- [ ] **Step 3:** Si l'utilisateur est propriétaire : bouton « Répondre » sous chaque avis (insert/update `reponses`), bouton « Supprimer ma fiche » avec confirmation → `supprimer_ma_fiche` → accueil.
- [ ] **Step 4:** Compte : pseudo, mes avis (modifier / supprimer), ma fiche, mes demandes de récupération et leur statut, déconnexion.
- [ ] **Step 5: Vérification manuelle** avec 2 comptes : signaler, demander une récupération, (valider via SQL), répondre, supprimer la fiche.
- [ ] **Step 6:** Commit `app: signalement, compte, récupération`.

### Task 8: Admin et pages légales

**Files:**
- Create: `app/admin.tsx`, `app/legal.tsx`
- Modify: `app/compte.tsx` (lien Admin si `profil.is_admin`, lien Mentions légales)

- [ ] **Step 1:** Admin (redirige vers l'accueil si non admin) : signalements `en_attente` (motif, détail, contenu visé, auteur) avec « Supprimer » / « Rejeter » → `traiter_signalement` ; claims en attente (fiche, @insta cliquable vers `https://instagram.com/<insta>`, code attendu) avec « Valider » / « Refuser » → `valider_claim`.
- [ ] **Step 2:** Page légale : éditeur (à compléter par Louis), hébergeur Supabase, données collectées (e-mail, pseudo, avis, fiches), droit de suppression via « Supprimer ma fiche » ou signalement, contact (à compléter).
- [ ] **Step 3:** Mettre `is_admin = true` sur le profil de Louis (SQL editor).
- [ ] **Step 4: Vérification finale** : `npm test` tout PASS ; parcours complet sur le web puis sur téléphone via Expo Go (`npx expo start`, scanner le QR code) : inscription → noter → signaler → traiter en admin → récupérer → répondre → supprimer.
- [ ] **Step 5:** Commit `app: admin et mentions légales`.

## Hors plan (plus tard)

Débloquer un @Insta (pour l'instant l'admin le retire de `blocked_instas` à la main), notifications, photos, messages, publication sur les stores (EAS Build).
