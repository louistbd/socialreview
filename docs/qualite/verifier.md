# Vérifier Avisé

`npm run verifier` (environ 1 minute) : types, lint, tests, textes juridiques à jour, règles de la base
(PostgreSQL jetable), export web, puis les parcours dans un navigateur, sur une fausse base. Une ligne « -- » : contrôle pas fait sur cet
ordinateur (Windows, ou pas de PostgreSQL) ; GitHub le fait à chaque envoi.

| Code de sortie | Sens | Pour le Pilotage |
|---|---|---|
| 0 | « Avisé marche. » | On peut accepter. |
| 1 | Une étape est en ÉCHEC, son détail est affiché | On refuse. |
| 2 | Rien ne casse, mais Playwright manque : les parcours n'ont pas tourné | On ne peut pas conclure. |

**Défauts connus** : ils sont dans `defauts-v5.md` et ne bloquent pas ; la commande affiche leurs numéros. Quand un pôle en corrige
un, enlever `CONNU(n)` de l'essai (ou la ligne de `CONNUS` dans `mise-en-page.essai.js`) : il devient bloquant.

## Les pièces

- `scripts/fausse-base.js` : `servir`, `ouvrir`, `journal`, appelés comme avant ; `lancerNavigateur`, un navigateur qui ne connaît que localhost. Nouvelles options de `ouvrir` : `largeur`, `base`
  (deux comptes sur la même base), `rpc`, `confirmerCourriel`, et `connecte: 'a1'` pour un compte qui n'est pas admin.
- `scripts/base-simulee.js` : les données et les règles. Elle garde ce qu'on écrit et suit les migrations.
- `tests/navigateur/*.essai.js` : les parcours. Un seul fichier : `node --test tests/navigateur/noter.essai.js` après un export.
- `tests/navigateur/vraie-base.sh` : les mêmes parcours, mais sur un vrai PostgreSQL local et jetable, avec toutes les migrations, les
  vrais droits et les vraies règles (`scripts/vraie-base.js` traduit les requêtes de l'appli). Environ 1 min 15, joué par GitHub à chaque
  envoi. Reste à part : la vraie couche PostgREST et Supabase Auth, qui sont imitées.
- `scripts/parcours-fonctions.js` : les 66 vérifications du pôle Fonctions (doubles touches, pannes, « Note-moi »).
- `tests/couleurs.test.ts` : contraste des textes en mode sombre et en mode clair. Nouvelle paire de couleurs : l'ajouter à la liste.
- `tests/fausse-base.test.ts` : compare noms de tables, colonnes, fonctions et qualités avec les migrations.
- `.github/workflows/controles.yml` : les mêmes contrôles à chaque envoi, sans clé. Les parcours y tournent dans Chromium, WebKit (Safari)
  et Firefox. Sur son ordinateur : `NAVIGATEUR=webkit node --test tests/navigateur/*.essai.js`, après `npx playwright install webkit`.
- `tests/navigateur/incidents.essai.js` : réseau coupé ou muet, session expirée, deux onglets, fiche ou compte supprimés ailleurs, emojis.

Dans Noter, « Continuer » et « Publier » ignorent exprès une touche moins de 500 ms après un changement d'étape : un essai passe par
`avancer(page)` (`outils.js`), sinon il échoue à tort.

## Le site en ligne

`node scripts/controle-en-ligne.js https://adresse-du-site` (moins d'une minute, ne modifie rien) : chaque page ouverte directement, réglages de
`vercel.json`, site caché de Google, cache, secrets oubliés dans le code livré, variables Vercel, base qui répond, erreurs dans le navigateur.
Une ligne « PROBLÈME » dit quoi faire. Codes : 0 tout va bien, 1 un problème, 2 pas de navigateur (Playwright absent).
Limites : il regarde sans compte, donc ni connexion ni publication. Une demande qui pourrait écrire est coupée et signalée. Si une nouvelle
fonction en lecture est appelée sans compte, l'ajouter à `LECTURES` dans le script. `controle-en-ligne.essai.js` l'essaie sur un faux Vercel
en bon état, puis abîmé de 14 façons.

## Une nouvelle fonction en base

La fausse base refuse, comme la vraie, une fonction ou une colonne qu'elle ne connaît pas, et le parcours échoue. Deux cas :
- **migration pas encore appliquée** : passer la fonction à l'essai, `ouvrir(b, { rpc: { ma_fonction: (args, { uid, t }) => … } })`,
  et vérifier aussi l'écran sans elle ;
- **migration appliquée** : l'ajouter à `base-simulee.js`.

## Fidélité, vérifiée le 2026-12-22

Les 21 premières migrations (jusqu'à `v5_limites`) ont été jouées sur un PostgreSQL 16 local, avec les mêmes données d'exemple. Sur 192 comparaisons (lectures avec 3 comptes
et sans compte, refus, écritures, modération), 192 sont identiques. Les limites par jour et le masquage v5 sont recopiés mais pas dans cette comparaison. Supabase Auth n'a pas pu être comparé :
ses réponses sont écrites d'après sa forme connue.
