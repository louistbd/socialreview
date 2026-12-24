# Confidentialité et mentions légales d'Avisé (v5)

> Texte affiché tel quel sur l'écran « Confidentialité et mentions légales » (`/legal`), qui sert aussi de
> page publique de confidentialité pour l'App Store et Google Play.
> Brouillon de travail du pôle Juridique, pas un avis d'avocat : à faire relire (voir `dossier-avocat.md`).
> Essai privé (2026-12-23) : RGPD ajouté (voir `rgpd-essai.md`). Le nom du responsable et le courriel viennent des
> variables EXPO_PUBLIC_RESPONSABLE et EXPO_PUBLIC_CONTACT, jamais du dépôt, qui est public. Chaque phrase « Version
> d'essai privée : … » doit être remplacée avant l'ouverture.
>
> Base légale, lue le 2026-12-18 sur LégisQuébec (à jour au 15 octobre 2026) : Loi sur la protection des
> renseignements personnels dans le secteur privé (RLRQ, c. P-39.1), art. 3.1, 3.2, 3.5, 8, 8.2, 9.1, 17,
> 27, 28, 28.1 et 32. L'art. 12.1 (décision automatisée) est à vérifier.
>
> v5 (2026-12-22) : plus court, et corrigé d'après la base :
> - ce qui reste après une expulsion (pseudo, copie d'un an de tous les avis) ;
> - la durée des demandes de récupération et des liens proposés ;
> - le préavis par courriel, car l'appli n'a pas d'écran d'annonce ;
> - la copie de l'avis gardée avec un signalement, et le « Danger » qui survit à l'avis (migration
>   `20261222111000_v5_file_moderation.sql`), et ses durées (migration `20261222112000_v5_durees.sql`),
>   appliquées le 2026-12-22 selon Louis, non contrôlé ;
> - relecture de toute l'appli (voir `audit-loi.md`) : ce qui est gardé sur l'appareil, la mention « Nouveau
>   compte », les moyennes, les limites automatiques, et 30 jours au lieu de 7 pour une demande sans compte ;
> - v6 : copie de ses données, demande de retrait sans compte, version des textes acceptée, archive sans
>   l'identifiant du signaleur parti, comptes de 3 jours (migration `20261223100000_v6_droits_personnes.sql`) ;
> - le passage sur les avis d'avant la v4 est retiré : `docs/pilotage/retour-louis.md` dit qu'ils ont tous
>   été supprimés, et la base n'accepte plus d'avis sans rôle.
>
> Après chaque modification : `node docs/juridique/generer-textes.mjs`.

Dernière mise à jour : 23 décembre 2026, version d'essai privée.

## En bref

- Avisé publie des avis signés d'un pseudo sur la façon dont de vraies personnes, de 18 ans et plus, se sont
  comportées **dans un rôle** : coloc, proprio, vendeur(se), acheteur(se), prestataire ou coéquipier(ère).
  Jamais sur leur vie privée.
- Une fiche peut exister **sans que la personne l'ait demandé**. Elle peut la récupérer, répondre,
  contester un avis ou faire retirer sa fiche.
- Aucune vente de données, aucune publicité, aucun outil de suivi ni de statistiques.
- Les données sont hébergées aux États-Unis.

## 1. Qui est responsable

**Éditeur d'Avisé et responsable de tes données** (renseignements personnels) : [À REMPLIR PAR LOUIS : nom du responsable].

Version d'essai privée : l'adresse postale sera affichée avant l'ouverture au public.

Pour toute question, demande ou plainte sur tes renseignements personnels, écris à
**[À REMPLIR PAR LOUIS : courriel de contact]**.

## 2. Ce qu'on recueille sur toi, si tu as un compte

| Donnée | Pourquoi | Qui la voit |
|--------|----------|-------------|
| Courriel | Te connecter, te joindre au sujet de la modération ou de ces textes | Toi et l'administration |
| Mot de passe (stocké chiffré, jamais lisible) | Te connecter | Personne |
| Pseudo | Signer tes avis | Tout le monde |
| Ta déclaration « J'ai 18 ans ou plus » et ton accord à la charte et aux conditions, avec la version des textes et la date | Respecter l'âge minimum et les règles | Toi, dans la copie de tes données, et l'administration |
| La date de création de ton compte | Repérer les comptes récents | Pendant 7 jours, tes avis portent la mention « Nouveau compte » |
| Tes avis : rôle, note, texte, qualités, dates | Le service lui-même | Voir section 4 |
| Tes réponses aux avis sur ta fiche | Ton droit de réponse | Comme les avis |
| Les fiches que tu crées (nom, @Instagram, ville de la personne notée) | Le service lui-même | Voir section 4. Seule l'administration peut savoir qui a créé une fiche. |
| Tes votes « Utile » | Faire remonter les avis utiles | Seul le nombre total est affiché |
| Tes blocages | Te cacher les avis d'un auteur et l'empêcher de noter ta fiche | Toi, et l'administration au besoin |
| Tes signalements et contestations (motif, détail), avec une copie de l'avis visé tel qu'il était à ce moment | La modération | L'administration seulement. La personne signalée ne sait pas qui l'a signalée. |
| Ta demande de récupération de fiche (code, ton @Instagram) | Vérifier que la fiche est bien la tienne | Toi et l'administration |
| Les liens que tu proposes entre un nom et un @Instagram | Vérification avant de relier une fiche | L'administration seulement |
| Ton réglage « Apparaître dans le top et les suggestions » | Respecter ton choix | Ce n'est pas secret : ta présence y est publique, et un membre peut savoir si le réglage est activé |
| Le nombre de tes actions récentes (avis, signalements, votes…) | Limiter les abus | L'administration, au besoin |
| Tes retours pendant l'essai privé : ton texte, l'écran où tu étais (sans dire quelle fiche), ton type d'appareil et ton navigateur, la date | Corriger et améliorer Avisé | L'administration seulement |
| Journaux techniques de nos hébergeurs (adresse IP, date, type d'appareil) | Sécurité et bon fonctionnement | Nos hébergeurs, et l'administration au besoin |

On ne recueille **pas** ta position, tes contacts, tes photos, ton numéro de téléphone ni ton vrai nom (sauf
si tu le mets dans ton pseudo). On ne suit pas ta navigation et on n'en déduit rien sur toi.

**Sur ton appareil seulement**, l'appli garde ta connexion, la dernière ville choisie, les 5 dernières fiches que tu as ouvertes (« Vus récemment », tu peux
les effacer dans Chercher), ta dernière visite sur ta fiche, ton « Pas maintenant » au sujet du top et le fait que tu as lu la consigne de l'essai. L'avis que tu es en train d'écrire y reste
aussi, pour ne pas le perdre : il s'efface quand tu l'envoies, quand tu l'abandonnes, ou quand tu fermes l'onglet ou l'appli. Rien de cela ne sert à la
publicité. Te déconnecter efface la connexion, l'avis en cours et ces 5 fiches ; désinstaller l'appli ou effacer les données du site efface tout.

L'appli regarde aussi le fuseau horaire et la langue de ton appareil, pour te montrer une ville de départ et les numéros d'aide
de ton pays. On ne les garde pas.

**Si tu demandes le retrait d'une fiche**, avec ou sans compte, on garde ce que tu écris dans le formulaire : ton
courriel, le nom, le @Instagram ou le lien de la fiche, le motif et ton message. Seule l'administration le lit, pour
traiter ta demande et te répondre. Sans compte, une empreinte calculée à partir de ton adresse IP sert à limiter les
envois répétés. L'adresse elle-même n'est pas gardée avec ta demande.

## 3. Ce qu'on recueille sur une personne notée

Une fiche porte un **nom**, un **@Instagram**, ou les deux, et une **ville**. S'y ajoutent les avis des
membres. Chaque avis porte sur **un seul rôle** : coloc, proprio (propriétaire ou gestionnaire, noté par son
locataire), vendeur(se) ou acheteur(se) dans une vente entre particuliers, prestataire à son compte, ou
coéquipier(ère). Il contient une note, un texte et des qualités propres à ce rôle.

**Pourquoi.** Avant de signer un bail, de conclure une vente, d'engager quelqu'un ou de choisir un
coéquipier, on a intérêt à savoir comment la personne s'est comportée avec d'autres **dans ce même rôle**.
C'est la seule raison d'être d'une fiche. Avisé ne sert à noter ni la vie privée (relation amoureuse,
amitié, famille, voisinage), ni un collègue de travail, ni un locataire.

- Ces renseignements viennent des membres, pas de la personne elle-même. Chaque avis est signé du pseudo
  de son auteur : tu peux donc savoir d'où il vient.
- Un avis ne parle **que du comportement dans le rôle**, jamais du physique, de la vie amoureuse ou
  sexuelle, de la santé, de la religion, des origines ni de la famille. La charte l'interdit, et la
  modération retire tout avis qui le fait.
- Une fiche n'a **aucun champ** pour une adresse, un téléphone, une photo ou une date de naissance, et la
  charte interdit de les écrire dans un avis.
- On ne crée pas de fiche sur une personne de moins de 18 ans. Celui qui crée la fiche confirme que la
  personne est majeure.
- Un nom et un @Instagram ne sont reliés après coup qu'une fois vérifiés par l'administration.

## 4. Ce qui est public et ce qui ne l'est pas

| Contenu | Sans compte | Avec un compte | Administration |
|---------|:-----------:|:--------------:|:--------------:|
| Fiche **récupérée** par la personne et ses avis | Oui | Oui | Oui |
| Fiche **non récupérée** et ses avis | **Non** | Oui, en la cherchant | Oui |
| Top, suggestions et bons avis de l'accueil | Oui, seulement des personnes qui l'ont accepté | Oui | Oui |
| Avis à 2 ★ ou moins, pendant ses 24 premières heures | Non | Seulement son auteur | Oui |
| Avis masqué après signalements | Non | Seulement son auteur | Oui |
| Pseudo de l'auteur d'un avis | Comme l'avis | Comme l'avis | Oui |
| Ton courriel, tes signalements, tes contestations, tes blocages, tes votes | Non | Non | Oui, sauf les votes un par un |

- Une fiche non récupérée n'apparaît dans **aucun fil, aucun classement, aucune page publique**. On ne la
  trouve qu'en la cherchant, connecté.
- Le site demande aux moteurs de recherche de **ne pas indexer** les fiches et les avis.
- En récupérant ta fiche, tu acceptes qu'elle soit lisible sans compte : c'est ce qui permet ton lien
  « Note-moi ».
- Si tu bloques un auteur, ses avis disparaissent **pour toi seulement**.

## 5. Le top et les suggestions

- Seules y figurent les fiches **récupérées** dont la personne a **activé** « Apparaître dans le top et les
  suggestions ». Le réglage est **désactivé par défaut**.
- Le top se fait **par rôle**, partout ou dans une ville, et change à chaque avis. Il faut les avis d'au moins 2 personnes et
  4 sur 5 de moyenne. Il affiche ton nom ou ton @Instagram, ta ville, le rôle, ta
  moyenne, tes qualités les plus citées et ton meilleur avis dans ce rôle, avec le pseudo de son auteur.
- Le 1er de chaque mois, les 10 mieux notés du mois gardent un badge sur leur fiche.
- Les suggestions montrent ton nom ou ton @Instagram, ta ville et ton nombre d'avis, dans l'accueil et dans Chercher. Elles
  ne sont pas calculées d'après ce que tu fais : les dernières fiches arrivées viennent en premier.
- Tu peux le désactiver à tout moment : ta fiche sort du top et des suggestions, et tes badges passés ne sont plus
  affichés. Le palmarès est supprimé avec ta fiche.

## 6. Pourquoi on utilise ces renseignements

Seulement pour :
1. faire fonctionner Avisé : aider chacun à savoir, avant un bail, une vente, un service ou un projet
   d'équipe, comment une personne s'est comportée dans ce rôle ;
2. modérer : appliquer la charte, traiter les signalements et les contestations, prévenir la fraude ;
3. respecter la loi et répondre aux autorités quand elle l'exige ;
4. pendant l'essai privé, corriger et améliorer Avisé grâce aux retours des testeurs.

On ne vend, ne loue ni n'échange aucun renseignement. On ne les utilise à aucune autre fin sans te
demander ton accord.

**Ce qui est automatique.**
- Un filtre refuse certains mots, les numéros de téléphone et les adresses.
- Un avis signalé par 3 personnes, dont le compte avait alors au moins 3 jours, est masqué, puis une personne de la modération le relit et décide.
- Un avis masqué puis supprimé, ou retiré par la modération : si son auteur en écrit un autre sur la même fiche dans
  les 30 jours, le nouveau reste masqué jusqu'à la décision de la modération.
- Chaque compte a un nombre maximum d'actions par 24 heures.
- L'appli calcule la moyenne de chaque rôle et le classement du top à partir des avis des membres.

Si tu penses qu'une de ces mesures est une erreur, écris-nous : une personne te répond.

## 7. Sur quelle base

En créant ton compte, tu acceptes que tes renseignements servent aux fins de la section 6. Tu peux retirer
ce consentement à tout moment en **supprimant ton compte** (Moi → Réglages → Supprimer mon compte).

**Si tu es dans l'Union européenne**, le règlement européen (RGPD) demande une base pour chaque usage :

| Usage | Base |
|-------|------|
| Ton compte et ce que tu publies | Le contrat : les conditions que tu acceptes |
| Une fiche et des avis sur toi, pendant l'essai privé | Ton accord, donné au testeur qui te note. Tu peux le retirer quand tu veux, et la fiche est retirée. |
| Apparaître dans le top et les suggestions | Ton accord, dans Réglages |
| Lire tes retours de testeur, modérer, limiter les abus, garder une archive après un retrait | Notre intérêt légitime : améliorer Avisé, protéger les personnes et pouvoir répondre en justice |
| Répondre à tes demandes et aux autorités | La loi |

## 8. Hébergement aux États-Unis

Les données sont hébergées par **Supabase**, sur des serveurs d'Amazon Web Services situés aux
**États-Unis**. Le site web est hébergé par **Vercel**, aux États-Unis aussi. En t'inscrivant depuis la France ou le Québec,
tu envoies donc tes données hors de ton pays.

Version d'essai privée : l'évaluation des risques pour la vie privée et la vérification de nos ententes écrites avec ces hébergeurs
ne sont pas terminées. Elles le seront avant l'ouverture au public. Si cela ne te convient pas, ne crée pas de compte. Aux États-Unis, ces renseignements peuvent être
soumis aux lois de ce pays, y compris aux demandes d'accès des autorités américaines.

## 9. Combien de temps on garde les renseignements

| Renseignement | Durée |
|---------------|-------|
| Ton compte, tes avis, tes réponses, tes votes, tes blocages | Tant que ton compte existe. Effacés dès que tu le supprimes. |
| Un avis que tu modifies ou supprimes | L'ancien texte est effacé tout de suite, sauf s'il avait été signalé (lignes suivantes). |
| Un avis, une réponse ou une fiche retirés par la modération | Retirés de l'appli tout de suite. Une copie est gardée **1 an** dans une archive que seule l'administration peut lire, au cas où il y aurait une action en justice, puis effacée automatiquement. Elle contient l'avis et sa réponse, la réponse seule, ou la fiche avec tous ses avis mais sans les réponses. Les signalements y sont aussi. |
| Les identifiants de compte dans cette archive | Ceux de l'auteur de chaque avis et du titulaire d'une fiche ou d'une réponse retirée : **1 an**, comme l'archive, **même s'ils suppriment leur compte**. Celui d'une personne qui a signalé : retiré dès qu'elle supprime son compte ; ce qu'elle a écrit reste. Un identifiant est un code interne. Une fois le compte supprimé, il ne mène plus à un pseudo ni à un courriel dans l'appli, sauf au pseudo d'un compte expulsé. |
| Tes signalements et contestations | Au plus tard **12 mois** après leur traitement, ou 12 mois après leur envoi s'ils n'ont jamais été traités. Effacés plus tôt si tu supprimes ton compte, ou si l'avis ou la fiche disparaît, sauf la copie archivée ci-dessus et le cas « Danger » ci-dessous. |
| La copie de l'avis visé par un signalement | Effacée **90 jours** après le traitement du signalement, ou avec lui s'il disparaît avant. Si l'avis est retiré par la modération, elle reste dans l'archive ci-dessus. |
| Un signalement « Danger » pas encore traité | Il reste, avec la copie de l'avis, **même si cet avis est supprimé ou si son auteur supprime son compte** : la sécurité de quelqu'un peut en dépendre. Seule l'administration le lit. Si l'auteur supprime son compte, son identifiant est retiré de la copie. Les durées des deux lignes précédentes s'appliquent, et tout est effacé plus tôt si la fiche ou le compte de la personne qui a signalé est supprimé. |
| Le nombre de tes actions récentes | Environ 2 jours, sauf la trace de la ligne suivante. |
| La trace d'un avis masqué que tu supprimes (ton compte et la fiche, sans le texte) | 30 jours, ou jusqu'à la suppression de ton compte. |
| Tes retours de testeur | **12 mois** au plus, ou jusqu'à la suppression de ton compte. |
| Une demande de retrait | **12 mois** après son traitement, ou **24 mois** après son envoi si elle n'a jamais été traitée. Elle n'est pas liée à ton compte : elle reste si tu le supprimes. |
| L'empreinte technique d'une demande sans compte | 2 jours au plus. |
| Tes demandes de récupération et les liens que tu proposes | Tant que ton compte et la fiche existent. |
| Un compte expulsé | Désactivé, avec ses avis masqués, jusqu'à ce que son titulaire le supprime. Une copie de ses avis est gardée **1 an** dans l'archive. Son courriel et son pseudo sont gardés sans limite de durée, même après la suppression du compte, pour empêcher une réinscription et garder la trace de l'expulsion. |
| Une fiche créée par un membre qui supprime son compte | Elle reste, sans les avis de ce membre. |
| L'@Instagram d'une fiche retirée | Gardé sans limite de durée, seul, pour empêcher qu'on recrée la fiche. |
| Copies de sauvegarde de l'hébergeur | Version d'essai privée : durée pas encore confirmée, affichée avant l'ouverture au public. |
| Journaux techniques | Version d'essai privée : durée pas encore confirmée, affichée avant l'ouverture au public. |

## 10. Tes droits

Que tu aies un compte ou qu'une fiche parle de toi, tu peux :
- **consulter** les renseignements qu'on a sur toi et en recevoir une copie, y compris dans un format
  informatique structuré et courant ;
- les faire **corriger** s'ils sont inexacts, incomplets ou équivoques ;
- les faire **supprimer**, ou retirer ton consentement ;
- demander qu'on **cesse de diffuser** un renseignement sur toi ;
- **t'opposer** à un usage fondé sur notre intérêt légitime, ou le faire **limiter** le temps d'une vérification ;
- savoir **d'où vient** un renseignement sur toi.

**Avec un compte**, touche « Télécharger mes données » dans Réglages : tu reçois un fichier avec ce qu'on garde sur toi. Il
ne contient pas les signalements reçus, une exclusion du top, les demandes de retrait, les journaux de connexion, la
copie des avis que tu as signalés, tes signalements gardés dans l'archive, ni ta réponse à un avis retiré depuis : demande-les-nous, on te dira ce qu'on peut te donner sans nuire à quelqu'un d'autre.

Beaucoup se fait directement dans l'appli. Pour le reste, écris à **[À REMPLIR PAR LOUIS : courriel de
contact]** en précisant ta demande. On peut te demander de prouver ton identité. On te répond **par écrit
dans les 30 jours**.

## 11. Une fiche parle de toi : la faire retirer ou contester un avis

**Tu as un Instagram ?**
1. Ouvre ta fiche et touche « Fiche créée par un membre ».
2. Mets le code reçu dans ta bio Instagram. L'administration vérifie et te donne la fiche.
3. Ensuite, réponds aux avis, **conteste** un avis ou **supprime ta fiche** : elle et tous ses avis sont
   effacés. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.

**Tu n'as pas d'Instagram, ou tu ne veux pas créer de compte ?**
Remplis le formulaire **Une fiche parle de moi** (`/retrait` sur le site), sans compte. Tu peux aussi écrire à
**[À REMPLIR PAR LOUIS : courriel de contact]**, surtout pour faire publier une réponse à un avis. On vérifie que la fiche te concerne, sans te
demander de pièce d'identité officielle, et on te répond **par écrit dans les 30 jours**.
Avec un compte, tu peux aussi signaler la fiche avec le motif « C'est moi, je veux la supprimer ».

**Contester un avis** (fiche récupérée) : ouvre les options de l'avis, touche « Contester cet avis » et
choisis le motif. Un avis qui sort du rôle se conteste avec « Info privée ou hors du rôle », le motif qui
passe en tête de file. La modération vérifie en priorité, en général sous 72 heures. L'avis reste visible
pendant ce temps, sauf s'il contient une info privée, une menace ou une accusation de crime : il est alors
retiré dès que la modération le lit.

**Bloquer un auteur** : ses avis disparaissent pour toi et il ne peut plus noter ta fiche. Ceux qu'il y a
déjà publiés restent visibles pour les autres : pour les faire retirer, conteste-les.

## 12. Sécurité et incidents

Les échanges entre l'appli et nos serveurs sont chiffrés (HTTPS). La base de données applique elle-même les
règles d'accès. Si un incident de confidentialité présente un risque de préjudice sérieux, on prévient avec
diligence les personnes touchées et la Commission d'accès à l'information. Si des personnes dans l'Union européenne sont
touchées, on prévient aussi l'autorité compétente, comme la CNIL en France, en principe dans les 72 heures. Tout incident est noté dans notre
registre.

## 13. Âge minimum

Avisé est réservé aux personnes de **18 ans et plus**. On ne recueille sciemment aucun renseignement sur
une personne mineure : signale-nous tout compte ou toute fiche qui concerne un mineur, on le supprime.

## 14. Plainte

Si notre réponse ne te satisfait pas, tu peux porter plainte auprès de la **Commission d'accès à
l'information du Québec** : cai.gouv.qc.ca. En France, adresse-toi à la **CNIL** : cnil.fr. Ailleurs dans l'Union
européenne, à l'autorité de ton pays.

## 15. Changements

Si on modifie cette politique, on publie la nouvelle version ici avec sa date et on t'écrit par courriel
avant qu'elle s'applique.

## 16. Crédits

Données des villes : GeoNames (geonames.org), licence CC BY 4.0.
