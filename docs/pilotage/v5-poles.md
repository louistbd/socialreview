# v5 : les pôles en parallèle (Pilotage, 2026-12-22)

Lis d'abord `AGENTS.md`, `docs/pilotage/retour-louis.md`, `docs/produit/v4-roles.md` et `docs/juridique/liste-publication.md`.
But : une appli que Louis a envie de montrer à ses amis, sûre, et prête à ouvrir une fois l'avocat et l'EFVP passés.

## Qui touche à quoi

Chaque pôle ne modifie que ses fichiers. Besoin d'un changement chez un autre pôle : l'écrire dans son compte rendu.

| Pôle | Branche | Fichiers |
|---|---|---|
| Sécurité | `claude/v5-securite` | `supabase/**` (migrations `20261222100000` à `20261222119999`), `tests/db/**`, `docs/securite/**` |
| Design | `claude/v5-design` | `src/components/**`, `src/app/_layout.tsx`, `src/app/(onglets)/_layout*`, `index.tsx`, `top.tsx`, `chercher.tsx`, `connexion.tsx`, `nouveau-mot-de-passe.tsx`, `assets/**`, `DESIGN.md` |
| Fonctions | `claude/v5-fonctions` | `noter.tsx`, `fiche/[id].tsx`, `moi.tsx`, `admin.tsx`, `story.tsx`, `src/lib/**` sauf `textes.ts`, `supabase/migrations/2026122212*` |
| Juridique | `claude/v5-juridique` | `docs/juridique/**`, `docs/produit/**`, `src/lib/textes.ts`, `charte.tsx`, `legal.tsx`, `conditions.tsx`, `supprimer-compte.tsx` |
| Qualité | `claude/v5-qualite` | `tests/*.test.ts`, `tests/navigateur/**`, `scripts/**`, `.github/**`, `package.json` (scripts), `README.md`, `docs/qualite/**` |

`docs/pilotage/**` et `vercel.json` : Pilotage seulement.

## Règles communes

- **Partir de `claude/friendly-newton-io6uob`**, pousser seulement sur sa branche, ne jamais fusionner, pas de pull request.
- **La vraie base est interdite** : aucune clé, aucune connexion. Tester le SQL sur le PostgreSQL 16 local
  (`/usr/lib/postgresql/16`, avec un faux schéma `auth`), et les écrans avec `scripts/fausse-base.js`.
- **Migrations additives**, jamais appliquées par un pôle : Louis les appliquera. L'appli doit continuer à marcher sur la
  base actuelle tant qu'elles ne le sont pas, sinon le dire en tête du compte rendu.
- **Le dépôt est public** : aucun nom de vraie personne, aucune clé, aucune adresse. Une faille trouvée dans la base en service se décrit
  au Pilotage par message, sans mode d'emploi dans le dépôt.
- Pas de nouvelle dépendance sans vraie raison, écrite dans le compte rendu. On garde les décisions de Louis (rôles, pas de photo,
  pas de classement des pires, avis signés, top désactivé par défaut).
- Commits petits et clairs, en français. `npx tsc --noEmit`, `npx expo lint` et `npx jest --selectProjects app` passent avant chaque envoi.
- Faire peu de choses, bien finies. S'arrêter quand ce qui reste n'apporte plus grand-chose à Louis.
- Ne pas demander à Louis : choisir, puis noter le choix. Ce que lui seul peut trancher va dans le compte rendu.

## Compte rendu

À la fin : un message au Pilotage, 20 lignes au plus. Ce qui a changé pour l'utilisateur, ce qui est vérifié et comment, ce qui ne l'est
pas, les migrations à appliquer, les demandes aux autres pôles, les décisions pour Louis.

## Signature

À la demande de Louis (2026-12-23), les modifications ont son compte GitHub pour auteur, avec l'adresse masquée de GitHub, et lui seul : aucune ligne « Co-Authored-By ».
