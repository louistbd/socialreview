# Appli d'avis — feuille de route vers une vraie appli

Validée par Louis le 2026-12-16. Le prototype marche (comptes, fiches, avis, signalements,
récupération, admin, tests), mais il est vide et pas beau. Ce document fixe la direction et
découpe le travail en chantiers, chacun mené dans sa propre conversation
(discussion → plan → construction).

## Organisation (décidée par Louis le 2026-12-16)

**Pôles permanents**, une conversation chacun, pour toute la durée du projet :

| Pôle | Rôle |
|------|------|
| Pilotage | Chef de projet : tient ce fichier, lance les chantiers, vérifie leur travail et le fusionne dans `main`. |
| Produit et innovation | Seul à décider ce qu'est l'appli et quelles fonctions on ajoute. Chaque idée validée devient un chantier. |
| Design | Look de l'appli : maquettes, couleurs, police, écrans. |
| Qualité et sécurité | Bugs, sécurité de la base (RLS, RPC), tests. Relit chaque chantier avant fusion. Reçoit tous les bugs. |
| Juridique et modération | Loi 25, règles des stores, modération des avis. |

**Chantiers temporaires** : un par fonction à construire, sur sa propre branche. Chacun naît
d'une décision du pôle Produit, passe par Qualité, puis le Pilotage le fusionne.

**Règles**
1. Une seule vision : seul le pôle Produit la décide, et il l'écrit dans ce fichier.
   Tout le monde part de ce fichier.
2. Rien n'entre dans `main` sans relecture du pôle Qualité.
3. Deux ou trois conversations actives à la fois, pas plus.

**État au 2026-12-16 (soir)** : vision tranchée par le Pilotage, à qui Louis a donné carte
blanche (« Prends des décisions… je te fais vraiment confiance »), à partir de ce que Louis a
dit aux pôles Produit et Design. Les choix marqués *(Pilotage)* sont à confirmer par Louis.

## Vision (décidée le 2026-12-16)

- **Ce que c'est** : l'appli où l'on note les gens qu'on connaît, **en bien comme en mal**,
  honnêtement, comme on note un resto. Des avis signés, sur des personnes retrouvables par
  leur nom, leur @Insta et leur ville.
- **Notes** : de 0,5 à 5 étoiles, demi-étoiles comprises. Texte facultatif.
- **Où** : le monde entier, en commençant par le Québec. Le lieu d'une fiche est une **ville**
  choisie dans une barre avec autocomplétion (fini les régions).
- **Modération forte**, condition pour exister sur les stores (cf. Tea, retirée par Apple en
  2025) :
  - filtre d'insultes avant publication ;
  - règle claire : on donne son avis, on n'accuse pas d'un crime ;
  - un avis signalé est masqué jusqu'à vérification *(Pilotage : dès 3 signalements)* ;
  - limite d'avis par jour ;
  - la personne notée peut répondre (déjà fait) ;
  - bloquer un utilisateur, supprimer son compte.
- **Danger réel** : jamais affiché publiquement. On le signale en privé à la modération
  (motif « Danger ») et l'appli montre les numéros d'aide (911, lignes d'écoute).
- **Pas de photos de personnes.**
- **Une appli vivante** : recherche par nom, **top du mois** des mieux notés avec leurs
  meilleurs avis, remis à zéro chaque mois, fil des derniers avis, tableau des scores.
  *(Pilotage)* Le top ne montre que les personnes qui ont **récupéré leur fiche** : elles ont
  accepté d'être visibles, ce qui évite l'effet « hot or not » refusé par Apple. Pas de
  classement des pires.
- **Look** : façon Uber et Instagram, noir et blanc, beaucoup d'espace, une seule couleur sur
  les étoiles (style « Nuit blanche » sobre, mode sombre et clair).
- **Nom** : à choisir par le pôle Design (« Vouch » écarté par Louis).

## Anti-objectifs

- Devenir un outil de harcèlement, de diffamation ou d'accusation publique (cf. Peeple, Lulu,
  Tea).
- Des fiches sur des mineurs.
- Publier des photos de gens sans leur accord.
- Une appli refusée par Apple ou Google faute de modération.

## Contraintes

- On garde la base : Expo SDK 58 + expo-router, Supabase (projet `appli-avis`), règles
  imposées en base (contraintes, RLS, RPC), tests Jest (dont tests de la base).
- Lire `AGENTS.md` (docs Expo versionnées, `npx expo install`, lint + tsc avant de finir).
- Les secrets restent dans `.env` (jamais affiché ni commité). Comptes de démo dans
  `.test-accounts.local`. Le compte de Louis (`loxis`) est admin.
- Migrations de la base partagée : seulement **additives** (on ajoute, on ne détruit pas de
  données) et testées. Toute suppression de données ou de colonne attend l'accord de Louis.
- Textes de l'interface en français, tutoiement.

## Chantiers

| Chantier | Mené par | Contenu | État |
|----------|----------|---------|------|
| Identité visuelle | Pôle Design | Nom, logo, couleurs, police, composants (`ui.tsx`, `Etoiles.tsx` avec saisie en demi-étoiles), icône, écran de démarrage | lancé |
| Cœur v2 | Chantier dédié | Villes avec autocomplétion, notes en demi-étoiles, avis bons et mauvais, modération forte (filtre, masquage, limite/jour, motif Danger, blocage, suppression de compte) | lancé |
| Page légale et charte | Pôle Juridique | Loi 25, charte de la communauté (ce qu'on peut écrire ou pas) | lancé |
| Petits bugs + confirmations admin | Pôle Qualité | Les 4 bugs trouvés, confirmation avant les actions admin | lancé |
| Idées et top du mois | Pôle Produit | Recherche, idées de fonctions classées, conception du top du mois | lancé |
| Refonte des écrans | à lancer | Tous les écrans avec le nouveau look | après Design |
| Top du mois et tableau des scores | à lancer | D'après la conception du pôle Produit | après Cœur v2 |
| Notifications | à lancer | Nouvel avis, réponse, récupération validée | plus tard |
| Publication | à lancer | Vrais e-mails, builds iPhone/Android, stores | à la fin |
