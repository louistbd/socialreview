# Pour Louis à son retour

Ce que le pilotage a décidé pendant ton absence, ce que tu dois remplir, et les questions que
toi seul peux trancher. Tenu à jour par le pôle Pilotage.

## Décisions prises pour toi

- **Vision** : piste 2 du pôle Produit, à savoir des avis honnêtes en bien comme en mal, de 0,5 à 5 étoiles, une modération
  forte et des alertes de danger privées. Plus des villes, un top du mois, pas de photos, le monde en commençant par le Québec.
- **Top du mois** : seulement les fiches récupérées par leur propriétaire, et pas de classement des pires.
- **Avis masqué** automatiquement dès 3 signalements en attente.
- **Confirmation** avant chaque action admin.
- **18 ans minimum pour s'inscrire**, vérifié en base (décision du pôle Juridique).
- **Relecture** : les pages de texte seul sont relues par le Pilotage ; le code et la base passent par le pôle Qualité.
- **Base** : migrations seulement additives (rien n'est supprimé sans toi).
- **Idées du pôle Produit retenues pour les prochains chantiers** (voir `docs/produit/idees.md`) :
  - un lien « Note-moi » à partager en story ;
  - des qualités à cocher ;
  - « Comment tu le connais ? » obligatoire ;
  - un délai de 24 h sur les avis à 2 ★ ou moins ;
  - un bouton « utile » ;
  - contester un avis ;
  - le top du mois avec son palmarès (voir `docs/produit/top-du-mois.md`).
- **Nom de l'appli : Avisé** (choisi par le pôle Design). Les deux autres pistes étaient Cote (« avoir la cote ») et Noté.
- **Look** : noir et blanc, étoiles jaune or, police Instrument Sans, mode sombre et clair selon le téléphone.
- **Provisoire, à confirmer** :
  - la récupération d'une fiche met dans le top par défaut, avec un interrupteur pour en sortir ;
  - le lancement se fait dans les universités et chez les amis majeurs, pas dans les cégeps (17 ans).

## Bloqué, en attente de ton feu vert

- **Chantier Cœur v2** (branche `claude/coeur-v2-911c25`) : le code est écrit, mais les 3 migrations de base ne sont
  pas appliquées. L'outil de sécurité refuse qu'un agent les pousse seul, parce qu'elles suppriment puis recréent une vue,
  une contrainte et une règle d'accès. Le Pilotage les a relues : chaque élément supprimé est recréé juste après
  (avec ses droits), et aucune donnée n'est effacée. Les notes entières restent valables.
  Ensuite : importer les villes (GeoNames), lancer les tests de base, vérifier dans le navigateur, faire relire par le
  pôle Qualité, puis fusionner (il y aura des conflits avec les fusions Qualité et Design à résoudre).

## À remplir ou faire faire (pôle Juridique)

1. Les [crochets] de la page légale : nom et titre du responsable, e-mail de contact, date de l'EFVP, durée de
   conservation après suppression du compte, nom et adresse de l'éditeur.
2. **Évaluation des facteurs relatifs à la vie privée (EFVP)** à faire vraiment : la Loi 25 l'exige avant
   d'envoyer des données hors du Québec (Supabase aux États-Unis).
3. **Faire relire par un avocat** : publier des avis, même négatifs, sur des gens qui n'ont rien
   accepté (Loi 25, Code civil art. 35-37, diffamation).
4. Numéros d'aide hors du Canada (aujourd'hui : 911 et 988).
5. **Vérifier l'écran Admin** avec ton compte (1 minute) : chaque bouton demande maintenant une
   confirmation. Aucun pôle n'a pu le tester, il fallait un compte admin.

## Questions pour toi

1. **Masquer sa fiche** : une personne notée peut-elle retirer sa fiche de la recherche ?
   C'est plus sûr pour la Loi 25 et Apple, mais les personnes mal notées partiront.
   En attendant, provisoirement : non, avec le droit de contester un avis.
2. **Modération par IA avant publication** : es-tu d'accord pour payer un coût par avis et
   envoyer le texte à un prestataire hors Québec, à déclarer dans la politique de confidentialité ?
