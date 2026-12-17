# Appli d'avis — décisions prises pendant la construction

Choix faits sans te demander, avec ce qu'ils coûtent s'ils sont faux, puis les petits défauts laissés pour plus tard.

## Décisions

- Setup: Ruling: nouveau dépôt, commit initial des docs sur main puis branche appli-avis — il faut un premier commit pour brancher — coût nul.
- Task 1: Ruling: écrans dans src/app et code dans src/lib, src/components (au lieu de app/, lib/) — structure imposée par le modèle Expo SDK 58 — coût nul.
- Task 1: Ruling: vérif web par `expo export --platform web` au lieu de `expo start --web` — non interactif — coût nul.
- Task 1: Ruling: tsconfig types ["jest"] — TS 6 n inclut plus les @types par défaut — coût nul.
- Task 2: Ruling: écritures d avis et de fiches uniquement via RPC noter (pas de policy insert/update directe) — une seule porte d entrée à sécuriser — si besoin d écrire en direct plus tard, ajouter une policy.
- Task 2: Ruling: tests T2 et T3 réunis dans tests/db/regles.test.ts, vérifiés après push des deux migrations — les tests d avis ont besoin de noter — coût nul.
- Task 2: Ruling: clés publishable/secret (EXPO_PUBLIC_SUPABASE_KEY, SUPABASE_SECRET_KEY) au lieu de anon/service_role + push via SUPABASE_DB_URL (pas de supabase login/link) — recommandation Supabase actuelle et moins d étapes pour Louis — coût nul.
- Task 2: Ruling: fonctions helpers is_admin et handle_new_user dans un schéma private non exposé — guide sécurité Supabase — coût nul.
- Task 2: Ruling: une fiche supprimée par l admin bloque aussi son @Insta — sinon elle réapparaît — si Louis veut autoriser la recréation, retirer le blocage.
- Task 2: Ruling: tests db dans un projet jest séparé (testEnvironment node, babel-preset-expo) — jest-expo remplace fetch par expo/fetch — coût nul.
- Task 2: Ruling: migration grants_service_role — accès API auto désactivé sur le projet, service_role n avait aucun droit — coût nul.
- Task 4: Ruling: useSession dans src/lib/useSession.tsx avec SessionProvider (contexte) — évite de recharger le profil sur chaque écran — coût nul.
- Task 4: Ruling: web output "single" au lieu de "server" — AsyncStorage ne marche pas au rendu serveur — si SEO voulu plus tard, revoir.
- Task 4: Ruling: comptes de démo confirmés créés via clé secrète (.test-accounts.local, non commité) ; inscription réelle non testée — e-mails de confirmation Supabase limités sur le plan gratuit — Louis doit tester une inscription lui-même.
- Task 5: Ruling: serveur web en mode CI (sans rechargement) et redémarré à chaque vérif — Metro plante (readlink EINVAL) sur les dossiers OneDrive en mode watch — recommander à Louis de déplacer le projet hors de OneDrive.
- Ruling: projet déplacé de OneDrive\Desktop\app vers C:\Users\louis\dev\appli-avis (accord de Louis) — OneDrive cassait Metro (readlink EINVAL) — coût si faux : ancien dossier à supprimer à la main
- Task 5: Ruling: tsc signale encore /compte (route créée en T7) — accepté jusqu'à T7 — aucun coût à l'exécution
- Task 7: Ruling: confirmations en deux temps dans la page (pas Alert.alert) — Alert ne fait rien sur le web — aucun
- Task 7: Ruling: validation de la récupération testée en écrivant directement en base (clé secrète), comme le plan le prévoit — l'écran admin vient en T8 — aucun
- Task 8: Ruling: lien Mentions légales aussi sur l'écran Connexion — un visiteur sans compte ne peut pas ouvrir Mon compte — aucun
- Task 8: Ruling: règle lint react/no-unescaped-entities désactivée — elle vise le HTML, pas le <Text> de React Native, et refuse toutes les apostrophes françaises — aucun
- Task 8: Ruling: is_admin de Louis pas encore mis (il n'a pas de compte dans l'appli) ; admin testé en donnant is_admin à demo_bob puis en le retirant — Louis doit créer son compte, puis je mets is_admin — l'écran admin reste inaccessible à Louis d'ici là
- Task 8: Ruling: Expo Go sur téléphone et vraie inscription par e-mail pas testés (impossible depuis ici) — à faire par Louis — bug mobile-seul possible

## Petits défauts laissés pour plus tard

- un signalement peut être inséré avec un statut choisi (ne fait que masquer son propre signalement) — limiter le grant insert aux colonnes utiles
- un avis modifié garde sa date et sa place dans le fil (updated_at inutilisé)
- une fiche sans @Insta supprimée peut être recréée par son nom (blocage par @Insta seulement, comme prévu)
- pas de suppression de compte dans l'appli — exigée par l'App Store avant publication
- les réponses du propriétaire ne peuvent pas être signalées ni supprimées par l'admin
- la colonne is_admin des profils est lisible par tous
