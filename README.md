# Avisé

L'appli pour noter ses colocs, son proprio, un vendeur ou un prestataire.
Cette page explique comment la lancer sur ton ordinateur Windows.

## La première fois

1. Installe **Node.js** (version « LTS ») depuis [nodejs.org](https://nodejs.org) et **Git** depuis [git-scm.com](https://git-scm.com).
   Garde les choix proposés.
2. Ouvre **PowerShell** : touche Windows, tape `powershell`, puis Entrée.
3. Copie ces lignes une par une, avec Entrée après chacune :

   ```powershell
   cd $HOME\Documents
   git clone https://github.com/louistbd/socialreview.git
   cd socialreview
   npm.cmd install
   copy .env.example .env
   notepad .env
   ```

   `npm.cmd install` prend quelques minutes. Les lignes « warn » ne sont pas graves.
4. Le Bloc-notes s'ouvre sur le fichier `.env`. Remplace les deux premières valeurs, `EXPO_PUBLIC_SUPABASE_URL` et
   `EXPO_PUBLIC_SUPABASE_KEY`, par celles de ton projet Supabase (Project Settings, puis API Keys). Enregistre et ferme.
   Ce fichier reste sur ton ordinateur : ne l'envoie à personne.

## Lancer Avisé

Dans PowerShell :

```powershell
cd $HOME\Documents\socialreview
npx.cmd expo start --web
```

Avisé s'ouvre dans ton navigateur. Laisse PowerShell ouvert pendant que tu l'utilises.
Pour arrêter : clique dans PowerShell, puis **Ctrl + C**.

Si ton dossier est ailleurs, remplace `$HOME\Documents\socialreview` par son adresse.

**Attention :** c'est la vraie base. Un avis publié ici est un vrai avis.

## Récupérer les derniers changements

Arrête Avisé (Ctrl + C), puis :

```powershell
git pull
npm.cmd install
npx.cmd expo start --web
```

## Savoir si tout marche

```powershell
npm.cmd run verifier
```

Cette commande essaie Avisé toute seule, avec des personnes inventées. Elle ne touche pas à la vraie base.
À la fin, elle écrit **« Avisé marche. »** ou les lignes **ÉCHEC** à copier dans Claude.

Si elle dit que Playwright manque, installe-le, puis relance-la :

```powershell
npm.cmd install --no-save playwright
npx.cmd playwright install chromium
```

## Vérifier le site en ligne

Après chaque mise en ligne, avec l'adresse de ton site :

```powershell
node scripts/controle-en-ligne.js https://adresse-de-ton-site
```

Elle regarde seulement, elle ne change rien. À la fin : **« Le site en ligne marche. »** ou des lignes **PROBLÈME** qui disent quoi faire.

## Problèmes fréquents

| Ce que tu vois | Quoi faire |
|---|---|
| « l'exécution de scripts est désactivée sur ce système » | Écris `npm.cmd` et `npx.cmd`, pas `npm` ni `npx`. |
| « npm.cmd n'est pas reconnu » ou « git n'est pas reconnu » | Ferme PowerShell et rouvre-le. Si ça continue, réinstalle Node.js ou Git. |
| « Could not read package.json » ou « not a git repository » | Tu n'es pas dans le bon dossier : `cd $HOME\Documents\socialreview`. |
| Une page toute noire ou vide | Le fichier `.env` manque ou est vide : reprends l'étape 4, puis relance. |
| « Port 8081 is being used » | Avisé tourne déjà dans une autre fenêtre. Ferme-la, ou réponds `y`. |
| Les changements n'apparaissent pas | Ctrl + C, puis `npx.cmd expo start --web --clear`. |
| `git pull` dit « Your local changes… would be overwritten » | Tape `git stash`, puis `git pull`. Tes modifications sont mises de côté, pas perdues. |

Rien ne marche ? Copie tout le message de PowerShell dans Claude, **sans** le contenu de `.env`.

## Pour les pôles

Règles : `AGENTS.md` et `docs/pilotage/`. Contrôles et défauts connus : `docs/qualite/`.
