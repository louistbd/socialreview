# Vérifier Avisé

`npm run verifier` (environ 1 minute) : types, lint, tests, export web, puis les parcours dans un navigateur, sur une fausse base.

| Code de sortie | Sens | Pour le Pilotage |
|---|---|---|
| 0 | « Avisé marche. » | On peut accepter. |
| 1 | Une étape est en ÉCHEC, son détail est affiché | On refuse. |
| 2 | Rien ne casse, mais Playwright manque : les parcours n'ont pas tourné | On ne peut pas conclure. |

**Défauts connus** : ils sont dans `defauts-v5.md` et ne bloquent pas ; la commande affiche leurs numéros. Quand un pôle en corrige
un, enlever `CONNU(n)` de l'essai (ou la ligne de `CONNUS` dans `mise-en-page.essai.js`) : il devient bloquant.

## Les pièces

- `scripts/fausse-base.js` : `servir`, `ouvrir`, `journal`, appelés comme avant. Nouvelles options de `ouvrir` : `largeur`, `base`
  (deux comptes sur la même base), `rpc`, `confirmerCourriel`, et `connecte: 'a1'` pour un compte qui n'est pas admin.
- `scripts/base-simulee.js` : les données et les règles. Elle garde ce qu'on écrit et suit les migrations.
- `tests/navigateur/*.essai.js` : les parcours. Un seul fichier : `node --test tests/navigateur/noter.essai.js` après un export.
- `tests/fausse-base.test.ts` : compare noms de tables, colonnes, fonctions et qualités avec les migrations.
- `.github/workflows/controles.yml` : types, lint, tests et export à chaque envoi, sans clé. Les parcours n'y tournent pas.

## Une nouvelle fonction en base

La fausse base refuse, comme la vraie, une fonction ou une colonne qu'elle ne connaît pas, et le parcours échoue. Deux cas :
- **migration pas encore appliquée** : passer la fonction à l'essai, `ouvrir(b, { rpc: { ma_fonction: (args, { uid, t }) => … } })`,
  et vérifier aussi l'écran sans elle ;
- **migration appliquée** : l'ajouter à `base-simulee.js`.

## Fidélité, vérifiée le 2026-12-22

Les 18 migrations ont été jouées sur un PostgreSQL 16 local, avec les mêmes données d'exemple. Sur 192 comparaisons (lectures avec 3 comptes
et sans compte, refus, écritures, modération), 190 sont identiques. Les 2 autres : sans compte, lire `liens` ou `blocages` donne
une erreur dans la fausse base et une liste vide sur ce PostgreSQL ; l'appli ne le fait jamais. Supabase Auth n'a pas pu être comparé :
ses réponses sont écrites d'après sa forme connue.
