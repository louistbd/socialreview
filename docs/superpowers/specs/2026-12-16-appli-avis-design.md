# Appli d'avis sur les gens — conception

Date : 2026-12-16 · Statut : validé par Louis

## Intention

Un petit réseau social où l'on met une note sur 5 et un avis à quelqu'un qu'on connaît
(« mon pote, je l'adore »). On désigne la personne par son nom ou son @Insta et sa région.
Disponible partout, surtout sur téléphone.

## Objectifs

- Créer une fiche sur n'importe qui (nom ou @Insta + région) et la noter, en moins d'une minute.
- Lire les avis d'une personne et sa note moyenne.
- La personne concernée peut récupérer sa fiche, répondre aux avis ou supprimer sa fiche.
- Une seule base de code : iPhone, Android et web.

## Non-objectifs (pour l'instant)

Notifications, photos, messages privés, abonnements entre utilisateurs, pays autres que la France.

## Anti-objectifs (échec même si « ça marche »)

- L'appli sert à harceler ou à humilier quelqu'un sans qu'il puisse se défendre.
- On peut retrouver où habite quelqu'un (jamais d'adresse, seulement la région).
- Des mineurs sont notés.
- Apple ou Google refusent l'appli faute de modération.

## Règles (décidées avec Louis)

1. **Fiches ouvertes (option B)** : n'importe quel utilisateur connecté crée une fiche sur n'importe qui.
2. **Avis signés** : chaque avis affiche le pseudo de son auteur.
3. **Compte obligatoire pour écrire** (e-mail + pseudo). Lire est possible sans compte.
4. **Un avis par auteur et par fiche**, modifiable et supprimable par son auteur.
5. **Une fiche par @Insta** (unique, insensible à la casse, sans le `@`). Les fiches « nom seul »
   peuvent avoir des homonymes, distingués par la région.
6. **Région** : liste fermée des 13 régions métropolitaines + 5 régions d'outre-mer.
7. **Récupérer sa fiche** : la personne prouve qu'elle possède le compte Insta, puis peut
   répondre aux avis (une réponse par avis) et supprimer sa fiche (et donc tous ses avis).
8. **Signalement ⚑** sur chaque fiche et chaque avis, avec un motif. Les signalements arrivent
   sur une page admin où Louis supprime ou rejette.
9. **Pas de mineurs** : case obligatoire « cette personne a 18 ans ou plus » à la création ;
   « mineur » est un motif de signalement, et l'admin supprime.

## Écrans

- **Accueil** : barre de recherche (nom ou @), fil des derniers avis, bouton « + Noter ».
- **Fiche** : nom/@, région, note moyenne + nombre d'avis, bouton « Noter », liste des avis
  (auteur, étoiles, date, texte, ⚑, réponse éventuelle de la personne).
- **Noter** : chercher une fiche existante ou en créer une, puis étoiles (1–5) + texte facultatif.
- **Connexion / inscription**.
- **Mon compte** : mes avis, ma fiche récupérée (s'il y en a une), demander à récupérer une fiche.
- **Admin** (visible pour Louis seulement) : signalements en attente, demandes de récupération.

## Approches considérées

1. **Expo (React Native) + Supabase — retenue.** Un code pour iPhone, Android et web ; test
   immédiat sur téléphone via Expo Go ; Supabase fournit comptes, base Postgres et règles
   d'accès (RLS). Publication sur les stores plus tard (Apple 99 $/an, Google 25 $ une fois).
2. Site web installable (PWA) : plus rapide et gratuit, mais moins « vraie appli » sur iPhone.
   Écartée ; l'approche 1 produit aussi la version web.
3. Flutter + Firebase : équivalent à 1, sans avantage ici. Écartée.

## Choix laissés au développeur (décidés par Claude, corrigeables)

- **Vérification Insta** : pas d'API Instagram utilisable pour ça. La personne reçoit un code
  à 6 caractères, le met dans sa bio Insta, puis l'admin vérifie à la main depuis la page admin
  et valide. Une fiche « nom seul » ne se récupère pas : la personne la signale (motif
  « c'est moi, je veux la supprimer ») et l'admin tranche.
- **Fiche supprimée par sa propriétaire** : l'@Insta est mis sur liste bloquée, la fiche ne peut
  plus être recréée (sinon la suppression ne sert à rien). Seule elle peut le débloquer.
- **Qui supprime une fiche** : sa propriétaire (après récupération) ou l'admin. Pas son créateur.
- **Créer une fiche = la noter** : on ne crée pas de fiche vide, la création passe par « Noter ».
- **Pas d'auto-avis** : la propriétaire d'une fiche ne peut pas se noter elle-même.
- **Sécurité dans la base** : toutes les règles (qui écrit quoi, un avis par fiche, unicité de
  l'@Insta, admin) sont imposées par contraintes Postgres et RLS, pas seulement dans l'appli.
- **Admin** : un booléen `is_admin` sur le profil, mis à la main dans Supabase pour Louis.
- **Note moyenne** : calculée par une vue SQL, pas stockée.
- **Limites** : avis ≤ 1000 caractères, pseudo unique 3–20 caractères.
- **Navigation** : expo-router.
- **Pages légales** : mentions légales + politique de confidentialité minimales avant toute
  publication sur les stores (obligatoire RGPD et stores).
