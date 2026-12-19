# Fiches App Store et Google Play (v3)

> Pôle Juridique, 2026-12-18. Les règles citées ont été lues le même jour sur les pages officielles :
> - Apple : App Review Guidelines (« Last Updated: October 16, 2026 ») ; « Age ratings values and
>   definitions » ; « Set an app age rating » ; « App Privacy Details ».
> - Google : « User Generated Content » (answer/9876937), « Inappropriate Content » (answer/9878810),
>   « Data safety » (answer/10787469), « Account deletion » (answer/13327111 et 13316080),
>   « Content ratings » (answer/9898843), « Testing requirements » (answer/14151465).
>
> Ce que l'appli collecte a été établi en lisant `supabase/migrations/` (9 migrations, jusqu'à
> `20261218100000_nom_ou_insta.sql`), le contrat v3 de `docs/produit/v3-cahier-des-charges.md` et
> `package.json` (aucun SDK de publicité, de statistiques ni de rapports de plantage).
> **À revoir si une session ajoute un SDK** (Sentry, analytics, notifications push, etc.).
>
> Les limites de longueur (nom et sous-titre Apple 30 caractères, mots-clés 100 ; titre Google 30,
> description courte 80, longue 4 000) viennent de guides tiers, pas d'une page officielle : la console
> affiche le compteur au moment de la saisie.

## 1. Textes communs

**Nom** : Avisé
(Si le nom est pris : « Avisé · avis signés ».)

**Sous-titre Apple** (27 caractères) : Avis signés et modérés, 18+

**Description courte Google** (78 caractères) :
Des avis signés sur les gens que tu connais. Modérés, réservés aux 18 ans et +

**Mots-clés Apple** (94 caractères, 98 octets : sous la limite de 100 même si chaque accent compte double) :
avis,confiance,recommandation,réputation,coloc,collègue,entourage,qualités,top,montréal,québec

**Description longue** (identique sur les deux stores) :

> Avisé, c'est l'avis des gens qui connaissent vraiment quelqu'un.
>
> Un coloc fiable ? Une collègue de bon conseil ? Avant de faire confiance, regarde ce qu'en disent ceux
> qui l'ont côtoyé. Et quand quelqu'un t'a marqué, en bien ou en mal, dis-le honnêtement.
>
> DES AVIS QUI ENGAGENT
> • Chaque avis est signé d'un pseudo et dit comment son auteur connaît la personne : coloc, collègue,
>   famille, voisin…
> • Une note de 0,5 à 5 étoiles, jusqu'à 3 qualités à cocher, un mot si tu veux.
> • Un avis à 2 étoiles ou moins attend 24 heures avant d'être publié : le temps de se relire.
> • Le bouton « Utile » fait remonter les avis les plus éclairants.
>
> TA FICHE, TES RÈGLES
> • Quelqu'un a créé ta fiche ? Récupère-la pour répondre à chaque avis, contester un avis injuste ou la
>   supprimer.
> • Partage ton lien « Note-moi » et ta carte en story.
> • Apparais dans le top du mois de ta ville, seulement si tu l'as choisi.
>
> UNE COMMUNAUTÉ MODÉRÉE
> • Réservé aux 18 ans et plus. Aucune fiche sur une personne mineure.
> • Pas de photos, pas d'adresses, pas d'accusations : la charte est claire et chaque membre l'accepte.
> • Un filtre bloque les insultes, chaque avis et chaque fiche peuvent être signalés, et tu peux bloquer
>   un auteur.
> • Les fiches des personnes qui ne les ont pas récupérées ne sont visibles que des membres connectés, et
>   n'apparaissent dans aucun classement.
> • Aucune publicité, aucun pistage.
>
> Il n'y a pas de classement des pires. Avisé sert à mettre en avant les gens bien et à se renseigner avant
> de faire confiance.

**Texte promotionnel Apple** (facultatif) : Le top du mois de Montréal est en ligne. Récupère ta fiche
pour y entrer.

**Quoi de neuf** (première version) : Première version d'Avisé.

**URL de la politique de confidentialité** : [À REMPLIR PAR LOUIS : URL de la page web publique tirée
de `mentions-legales-v3.md`]
**URL d'assistance** : [À REMPLIR PAR LOUIS : URL d'une page avec l'e-mail de contact]
**E-mail de contact** : [À REMPLIR PAR LOUIS : e-mail de contact]

## 2. Catégorie

| Store | Principale | Secondaire |
|-------|------------|------------|
| App Store | Réseaux sociaux | Style de vie |
| Google Play | Social | (aucune) |

« Réseaux sociaux » décrit honnêtement une appli de contenus publiés par les membres. La classer en
« Style de vie » pour échapper à l'attention serait contre-productif : la règle 1.2 s'applique de toute
façon, et une catégorie trompeuse affaiblit la crédibilité de la soumission.

## 3. Classification par âge

### App Store (questionnaire d'App Store Connect, notes iOS 26 et plus)

| Rubrique | Question | Réponse | Pourquoi |
|----------|----------|---------|----------|
| In-App Controls | Parental Controls | Non | — |
| | Age Assurance | Non | Une case « J'ai 18 ans ou plus » est une déclaration, pas une vérification. Répondre Oui serait inexact. |
| Capabilities | Unrestricted Web Access | Non | Seuls les liens vers Instagram, ouverts hors de l'appli. |
| | User-Generated Content | **Oui** | Avis, réponses, fiches. |
| | Social Media | **Oui** | Bouton « Utile », top du mois et bons avis de l'accueil diffusent des contenus de membres. |
| | Social Media Disabled for Users Under 13 | Non | L'appli refuse les moins de 18 ans, mais n'appelle pas la « Declared Age Range API ». |
| | Messaging and Chat | **Oui** | La définition d'Apple inclut « public posting » : avis et réponses publics. |
| | Shared Location | Non | La ville d'une fiche est saisie à la main, pas de géolocalisation. |
| | Advertising | Non | — |
| Mature Themes | Profanity or Crude Humor | **Infrequent** | Filtré, mais des membres écrivent librement. |
| | Horror/Fear Themes | None | — |
| | Alcohol, Tobacco, or Drug Use or References | None | — |
| | Dating and Relationships | Non | L'appli ne met pas les gens en relation. (Voir `risques-v3.md`, point 7, sur les étiquettes « date » et « ex ».) |
| Medical or Wellness | Medical or Treatment Information | None | — |
| | Health or Wellness Topics | None | — |
| Sexuality or Nudity | Mature or Suggestive Themes | **Infrequent** | La définition inclut « real-world crimes, psychological trauma or abuse » : un avis peut l'évoquer malgré la charte. |
| | Sexual Content or Nudity | None | — |
| | Graphic Sexual Content and Nudity | None | — |
| Violence | Toutes | None | — |
| Chance-Based Activities | Gambling, Simulated Gambling, Loot Boxes | None | — |
| | Contests | **Infrequent** | Le top du mois classe des personnes. |

Note calculée attendue : **13+** (Social Media). Ensuite, dans « Age Categories and Override », choisir
**Override to Higher Age Rating → 18+**. Apple l'impose : « If your app has a EULA with minimum age
requirements that exceed the rating that Apple calculated, you must override to a rating that adheres to
the requirements. » Nos conditions exigent 18 ans.

### Google Play (questionnaire IARC et « Public cible et contenu »)

Le détail des questions IARC ne s'affiche que dans la Play Console ; la page d'aide ne les liste pas.
Réponses à donner, dans l'esprit des réponses Apple :
- Catégorie de l'appli : réseaux sociaux / communication, pas un jeu.
- Violence, sexualité, langage grossier, substances, jeux d'argent : non, sauf « langage grossier
  possible dans le contenu des utilisateurs », à signaler si la question est posée.
- Interaction entre utilisateurs : **oui** (les utilisateurs publient des contenus visibles des autres).
- Partage d'informations personnelles de l'utilisateur avec des tiers : **non**.
- Achats numériques : non.
- Section **Public cible et contenu** : cocher seulement **18 ans et plus**. L'appli n'attire pas les
  enfants.

Google rappelle : « Misrepresentation of your app's content may result in removal or suspension. »
Refaire le questionnaire à chaque nouvelle fonction qui change une réponse.

## 4. Étiquettes de confidentialité Apple (« App Privacy »)

Réponse générale : **Oui, l'appli collecte des données.** Aucune donnée n'est utilisée pour le suivi
(« Data Used to Track You » : aucune). Aucune donnée n'est partagée avec un tiers à des fins
publicitaires.

| Type de donnée (Apple) | Ce que c'est chez Avisé | Lié à l'identité | Suivi | Finalité |
|------------------------|-------------------------|:----------------:|:-----:|----------|
| Contact Info → Email Address | E-mail du compte | Oui | Non | App Functionality |
| Contact Info → Other User Contact Info | L'@Instagram du membre, donné pour récupérer sa fiche | Oui | Non | App Functionality |
| User Content → Other User Content | Avis, réponses, fiches créées, signalements, contestations | Oui | Non | App Functionality |
| Identifiers → User ID | Identifiant du compte et pseudo | Oui | Non | App Functionality |
| Usage Data → Product Interaction | Votes « Utile », blocages, réglage du top | Oui | Non | App Functionality |

**À ne pas déclarer**, avec la raison :
- Search History : la recherche est envoyée au serveur pour répondre, mais n'est pas enregistrée.
- Location : aucune géolocalisation. **Si l'Interface enregistre la ville de l'utilisateur sur le
  serveur** (ville par défaut de l'accueil), ajouter Location → Coarse Location, App Functionality.
- Diagnostics, Purchases, Contacts, Photos, Health, Financial Info : rien de tout ça.
- Name : on ne demande pas le vrai nom du membre. Les noms des personnes notées sont du contenu publié
  par les membres, déjà déclaré dans « Other User Content ».
- Les journaux techniques de Supabase (adresse IP) servent seulement à faire fonctionner et sécuriser
  le service et ne sont pas exploités par Avisé. Si on se met à les exploiter (par exemple pour repérer
  des faux comptes par adresse IP), il faudra les déclarer, sous « Other Data Types » faute de catégorie
  plus proche, et l'écrire dans la politique de confidentialité.

## 5. Formulaire « Sécurité des données » de Google Play

**Collecte et partage**
- L'appli collecte-t-elle des données utilisateur ? **Oui.**
- Partage-t-elle des données avec des tiers ? **Non.** Supabase agit pour notre compte comme prestataire,
  ce que Google ne compte pas comme un partage.

| Catégorie Google | Type | Collecté | Partagé | Facultatif | Finalités |
|------------------|------|:--------:|:-------:|:----------:|-----------|
| Informations personnelles | Adresse e-mail | Oui | Non | Non (obligatoire) | Fonctionnement de l'appli, gestion du compte |
| Informations personnelles | ID utilisateur | Oui | Non | Non | Fonctionnement, gestion du compte, prévention de la fraude et sécurité |
| Informations personnelles | Autres infos (@Instagram pour récupérer sa fiche) | Oui | Non | Oui | Fonctionnement |
| Activité dans l'appli | Autre contenu généré par l'utilisateur | Oui | Non | Oui | Fonctionnement, prévention de la fraude et sécurité (modération) |
| Activité dans l'appli | Interactions avec l'appli (votes « Utile », blocages) | Oui | Non | Oui | Fonctionnement |

Non déclarés : historique des recherches (traitement éphémère, non enregistré), position, contacts,
photos, messages privés (il n'y en a pas), informations financières, santé, identifiants d'appareil.

**Pratiques de sécurité**
- Les données sont-elles chiffrées en transit ? **Oui** (HTTPS).
- Les utilisateurs peuvent-ils demander la suppression de leurs données ? **Oui**.
- **Lien web de suppression du compte** (obligatoire) : [À REMPLIR PAR LOUIS : URL de la page web qui
  explique comment supprimer son compte : dans l'appli (Moi → Supprimer mon compte), sur le site web, ou
  par e-mail]. La page doit citer le nom « Avisé » et dire ce qui est effacé et ce qui est gardé (voir la
  section 9 de `mentions-legales-v3.md`).
- Engagement envers la politique Familles : non applicable (18+).

## 6. Notes pour les examinateurs d'Apple (« App Review Information »)

Écrites en anglais : c'est la langue de travail de la plupart des examinateurs. À coller dans le champ
« Notes » d'App Store Connect, une fois les crochets remplis.

```
WHAT AVISÉ IS
Avisé lets adults (18+) leave signed reviews (0.5–5 stars, optional short text) about people they know
personally: roommates, coworkers, classmates, neighbours. Every review shows the author's username and
how they know the person ("Roommate · 3 days ago"). The app is in French and launches in Québec, Canada.

HOW WE PREVENT ABUSE (Guideline 1.2)
- Terms of use and community guidelines must be accepted at sign-up (checkbox, enforced server-side),
  together with an 18+ declaration.
- Filtering: a server-side word filter rejects insults, slurs and criminal accusations in reviews,
  replies, profile names and usernames before they are posted.
- Cooling-off: reviews of 2 stars or less stay invisible to others for 24 hours; the author can still
  edit or delete them.
- Reporting: every review and every profile has a "Signaler" (Report) button with reasons: harassment,
  false, minor, "this is me", danger, other. A review reported by 3 different users is hidden
  automatically until a moderator decides. "Danger" reports are private and show emergency numbers.
- Blocking: any user can block a review author; the author's reviews disappear for them and the author
  can no longer review their profile. A profile owner can also contest any review on their profile
  (reasons: false, I don't know this person, private information, insulting, other).
- Moderation: reports are reviewed by our moderator [daily / within 24 h for danger reports]. Abusive
  content is removed and abusive users are expelled (account disabled, all their reviews hidden,
  e-mail banned from signing up again).
- Contact: [contact e-mail], shown in the app (Me → Legal) and on our support page.

PEOPLE WHO ARE REVIEWED (Guideline 5.1)
- No photos, addresses, phone numbers or birthdates are ever collected about reviewed people.
- Profiles that the person has not claimed are visible only to signed-in members who search for them.
  They never appear in any feed, ranking or public page, and are not indexed by search engines.
- A person can claim their profile (verification code in their Instagram bio, checked by a moderator),
  reply to every review, request a review check, opt in or out of the monthly top, or delete the profile
  permanently. People without Instagram or without an account can ask for removal by e-mail.
- The monthly top only lists people who claimed their profile and opted in. There is no "worst" ranking.
- No ads, no analytics, no tracking.

ACCOUNT DELETION
Me (Moi) → "Supprimer mon compte" deletes the account, its reviews and its claimed profile.

DEMO ACCOUNTS (all content on them is fictional)
- Member: [demo e-mail] / [password]. Can search, review, report, block, mark reviews as useful.
- Profile owner: [demo e-mail 2] / [password]. Owns the fictional profile "[name]"; can reply, contest
  a review, toggle the monthly top, share the "Note-moi" link, delete the profile.
Suggested path: sign in as Member → Chercher → "[fictional name]" → Noter → leave a 2-star review (note
the 24-hour notice) → open another review → Signaler.
```

À préparer avant la soumission (voir `liste-publication.md`) :
- deux comptes de démo avec des **personnes fictives seulement** : les comptes `demo_alice` et
  `demo_bob` existent déjà dans la base, il faut leur donner un mot de passe et du contenu fictif ;
- aucun contenu sur de vraies personnes visible depuis ces comptes au moment de l'examen.

## 7. Notes pour Google Play (« Accès à l'application »)

Dans **Contenu de l'application → Accès à l'application**, indiquer que des fonctions sont réservées
aux membres connectés et donner les mêmes deux comptes de démo, avec les mêmes instructions en français
ou en anglais.
