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

**État au 2026-12-16** : la vision est remise en question (voir ci-dessous). Le pôle Produit
la tranche en premier. Design et Juridique sont en pause en attendant. Le pôle Qualité
contrôle l'appli actuelle (il ne dépend pas de la vision).

## Vision — À TRANCHER par le pôle Produit

Deux questions ouvertes :
- **Le but premier** : dire du bien de ses potes (vision ci-dessous) ou prévenir les
  mauvaises rencontres (avis d'alerte) ?
- **La zone** : Montréal et le Québec, ou le monde entier ?

Vision d'origine, proposée par Claude et validée par Louis, valable jusqu'à décision :

- **Pour qui** : les 18–25 ans de Montréal (cégep, université, cercles d'amis), très présents
  sur Instagram. On démarre dans les cercles de Louis.
- **Où** : Québec. Régions du Québec (plus les régions françaises actuelles), Loi 25 pour les
  données personnelles.
- **L'esprit** : bienveillant et fun. On dit du bien de ses potes : étoiles + **qualités**
  à cocher (« drôle », « fiable », « bon conseil »…) + badges. Avis toujours signés.
- **Ce qui fait venir** : la personne notée partage sa fiche en story Insta
  (« regarde ce qu'on dit de moi ») → ses amis arrivent et laissent des avis.
- **Ce qui fait revenir** : notification « quelqu'un t'a laissé un avis », fil d'activité des
  amis, top de la semaine.

## Anti-objectifs

- Devenir un outil de harcèlement ou de démolition anonyme (cf. Peeple, Lulu).
- Des fiches sur des mineurs.
- Une appli refusée par Apple ou Google faute de modération (règles sur le contenu publié
  par les utilisateurs : filtrer, signaler, bloquer, supprimer son compte).

## Contraintes

- On garde la base : Expo SDK 58 + expo-router, Supabase (projet `appli-avis`), règles
  imposées en base (contraintes, RLS, RPC), tests Jest (dont tests de la base).
- Lire `AGENTS.md` (docs Expo versionnées, `npx expo install`, lint + tsc avant de finir).
- Les secrets restent dans `.env` (jamais affiché ni commité). Comptes de démo dans
  `.test-accounts.local`. Le compte de Louis (`loxis`) est admin.
- Toute migration de la base partagée se fait avec l'accord de Louis.
- Textes de l'interface en français, tutoiement.

## Chantiers, dans l'ordre

| # | Chantier | Contenu | Dépend de |
|---|----------|---------|-----------|
| 1 | Identité visuelle | Nom, logo, couleurs, typo, composants de base (refonte de `src/components/ui.tsx`), icône et écran de démarrage | — |
| 2 | Passage au Québec | Régions du Québec (enum en base + `src/lib/regions.ts`), Loi 25, pages légales | — |
| 3 | Refonte des écrans | Accueil, fiche, Noter, compte, admin avec le nouveau look | 1 |
| 4 | Qualités, badges, partage | Qualités à cocher sur un avis, badges de fiche, carte image à partager en story Insta | 1, 3 |
| 5 | Social | Suivre des amis, fil des amis, inviter quelqu'un, top de la semaine | 3 |
| 6 | Notifications | Notifications push (nouvel avis, réponse, récupération validée) | 5 |
| 7 | Modération renforcée | Filtre de mots, bloquer un utilisateur, limite d'avis par jour, suppression de compte | 3 |
| 8 | Publication | Vrai envoi d'e-mails (SMTP), confirmation d'e-mail réactivée, builds EAS iPhone/Android, stores | 7 |

Les chantiers 1 et 2 peuvent avancer en même temps (fichiers différents).
