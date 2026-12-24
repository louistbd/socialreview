// Fichier généré par docs/juridique/generer-textes.mjs : modifie les sources dans docs/juridique, pas ce fichier.
import { VERSION_ESSAI } from './reglages';

// Pendant l'essai entre amis, chacun a reçu le lien de quelqu'un qu'il connaît : c'est à cette personne qu'on écrit. À l'ouverture
// au public (VERSION_ESSAI à false), les [À REMPLIR PAR LOUIS] reviennent tant que les deux variables ne sont pas remplies.
const INVITE = "la personne qui t'a envoyé le lien";
export const COURRIEL: string | null = process.env.EXPO_PUBLIC_CONTACT || null;
export const CONTACT: string = COURRIEL ?? (VERSION_ESSAI ? INVITE : '[À REMPLIR PAR LOUIS : courriel de contact]');
export const RESPONSABLE: string = process.env.EXPO_PUBLIC_RESPONSABLE || (VERSION_ESSAI ? INVITE : '[À REMPLIR PAR LOUIS : nom du responsable]');

export const CHARTE = `## L'esprit d'Avisé

Avant de signer un bail, d'acheter ou d'engager quelqu'un, vois ce qu'en disent ceux qui l'ont croisé.
Sur Avisé, on ne note pas une personne : on note **comment elle s'est comportée dans un rôle précis**.

Tu signes chaque avis avec ton pseudo. Écris seulement ce que tu dirais en face, devant témoin.

La personne dont tu parles n'a peut-être pas choisi d'être ici. Elle peut lire ton avis, y répondre, le
contester ou faire retirer sa fiche. Sois juste.

## Pendant l'essai privé

- Tu notes seulement **un autre testeur qui t'a dit oui**, ou **une personne inventée**.
- Pour une personne inventée, choisis un nom qui n'est celui de personne que tu connais, et ne mets **pas de
  @Instagram** : il pourrait appartenir à quelqu'un. Tu peux inventer ton avis. Tout le reste de la charte s'applique.
- Ne partage pas l'adresse du site. Tout peut être effacé à la fin.

## Ce qui est permis

- Raconter **ton expérience à toi**, en bien comme en mal, dans le rôle où tu as vraiment côtoyé la
  personne :
  - **Coloc** : tu as vécu avec elle ;
  - **Proprio** : tu as été son locataire, et elle ton propriétaire ou ton gestionnaire ;
  - **Vendeur(se)** : tu lui as acheté quelque chose, entre particuliers ;
  - **Acheteur(se)** : tu lui as vendu quelque chose, entre particuliers ;
  - **Prestataire** : elle a travaillé pour toi à son compte (déménagement, coiffure, cours, réparation…) ;
  - **Coéquipier(ère)** : vous étiez dans la même équipe de projet, d'études ou de sport.
- Critiquer un comportement dans ce rôle : « M'a laissé le loyer à payer deux mois », « Le vélo n'était
  pas dans l'état annoncé », « N'a jamais fait sa partie du projet ».
- Écrire un avis par rôle, dans deux rôles au plus pour une même personne.
- Modifier ou supprimer ton avis quand tu veux, depuis **Moi**.

## Ce qui est interdit

- **Sortir du rôle.** Un avis ne parle jamais de la vie privée. Ces sujets sont interdits, **même en
  bien** : le **physique**, la **vie amoureuse ou sexuelle**, la **santé** physique ou mentale, la
  **religion**, les **origines** et la **famille**.
- **Accuser quelqu'un d'un crime** (vol, agression, violence…). Si c'est grave, c'est à la police de s'en
  occuper. Utilise le signalement **Danger** (voir plus bas).
- **Insulter, se moquer ou propager la haine**, y compris sur le genre, l'orientation sexuelle ou le
  handicap.
- **Donner une info privée** : adresse, téléphone, lieu de travail précis, argent, photos ou captures
  d'écran de conversations.
- **Parler d'une personne de moins de 18 ans**, ou créer sa fiche.
- **Menacer**, même pour rire.
- **Mentir** sur les faits ou sur le rôle, ou noter quelqu'un que tu n'as jamais côtoyé dans ce rôle.
- **Truquer les notes** : faux comptes, notes échangées, campagnes pour faire monter ou couler quelqu'un.
- **Parler d'autres personnes** dans un avis.
- **Te noter toi-même.**

## Comment ça marche

- **Le rôle** (« À quel titre ? ») est obligatoire et s'affiche sur ton avis.
- **La note** va de 0,5 à 5 ★, avec jusqu'à 3 qualités propres au rôle. Chaque rôle a sa note, et il n'y a
  pas de note globale : être une bonne coloc ne dit rien d'une vendeuse.
- **Un avis à 2 ★ ou moins attend 24 h** avant d'être visible par les autres. D'ici là, il n'est visible que par toi et la
  modération, et tu peux encore le changer ou le supprimer.
- **« Utile »** : tu peux marquer l'avis de quelqu'un d'autre comme utile. Personne ne voit qui a voté.
- **Le top** se fait par rôle, partout ou dans une ville, et change à chaque avis. Comme les suggestions, il ne montre que des
  personnes qui ont récupéré leur fiche et accepté d'y apparaître. Il n'y a pas de classement des pires.

## Si une fiche parle de toi

- **Récupère-la** : tu pourras répondre aux avis, partager ton lien « Note-moi » et choisir d'apparaître
  ou non dans le top et les suggestions.
- **Conteste un avis** faux, insultant, qui sort du rôle, qui révèle une info privée ou qui vient de
  quelqu'un que tu ne connais pas. La modération le vérifie en priorité.
- **Fais-la retirer** : supprime-la toi-même une fois récupérée, ou remplis le formulaire
  **Une fiche parle de moi**, sans compte. Une fiche retirée avec son @Instagram ne peut plus être
  recréée avec ce @.

## Un vrai danger ?

Ne l'écris pas dans un avis. Signale-le avec le motif **Danger** : seule la modération le verra.

**En France**
- Urgence, partout en Europe : **112**. Urgence médicale (Samu) : **15**. Police ou gendarmerie : **17**.
- Tu ne peux pas parler : **114**, par SMS.
- Idées suicidaires, pour toi ou quelqu'un d'autre : **3114**, 24 h sur 24.
- Violences faites aux femmes : **3919**, une écoute gratuite et anonyme. Ce n'est pas un numéro d'urgence.
- Harcèlement en ligne, surtout pour les jeunes : **3018**, tous les jours de 9 h à 23 h.

**Au Canada**
- Danger immédiat : **911**.
- Idées suicidaires, pour toi ou quelqu'un d'autre : **988** (appel ou texto) ou **1 866 APPELLE**
  (1 866 277-3553).
- Violence conjugale : **SOS violence conjugale, 1 800 363-9010**, 24 h sur 24.

## Si la règle n'est pas respectée

- Tu peux signaler tout avis ou toute fiche avec **⚑ Signaler**. Un avis signalé par 3 personnes, dont le compte
  avait alors au moins 3 jours, est masqué
  automatiquement, puis la modération le relit et décide.
- Un contenu qui enfreint la charte est **supprimé**.
- Selon la gravité, son auteur reçoit un **avertissement** ou est **expulsé** : ses avis sont masqués, il
  ne peut plus rien publier, voter, signaler ni contester, et son courriel ne peut plus servir à
  s'inscrire.
- L'expulsion est **immédiate** pour une menace, une accusation de crime répétée, une info privée publiée
  exprès, un faux compte ou un contenu sur un mineur.
- Si la loi nous y oblige, on transmet des informations à la police.
- Tu peux **bloquer** un auteur : tu ne vois plus ses avis et il ne peut plus noter ta fiche. Les avis
  qu'il y a déjà publiés restent visibles pour les autres : si l'un d'eux enfreint la charte, conteste-le.`;

export const MENTIONS = `Dernière mise à jour : 23 décembre 2026, version d'essai privée.

## En bref

- Avisé publie des avis signés d'un pseudo sur la façon dont de vraies personnes, de 18 ans et plus, se sont
  comportées **dans un rôle** : coloc, proprio, vendeur(se), acheteur(se), prestataire ou coéquipier(ère).
  Jamais sur leur vie privée.
- Une fiche peut exister **sans que la personne l'ait demandé**. Elle peut la récupérer, répondre,
  contester un avis ou faire retirer sa fiche.
- Aucune vente de données, aucune publicité, aucun outil de suivi ni de statistiques.
- Les données sont hébergées aux États-Unis.

## 1. Qui est responsable

**Éditeur d'Avisé et responsable de tes données** (renseignements personnels) : ${RESPONSABLE}.

Version d'essai privée : l'adresse postale sera affichée avant l'ouverture au public.

Pour toute question, demande ou plainte sur tes renseignements personnels, écris à
**${CONTACT}**.

## 2. Ce qu'on recueille sur toi, si tu as un compte

| Donnée | Pourquoi | Qui la voit |
|--------|----------|-------------|
| Courriel | Te connecter, te joindre au sujet de la modération ou de ces textes | Toi et l'administration |
| Mot de passe (stocké chiffré, jamais lisible) | Te connecter | Personne |
| Pseudo | Signer tes avis | Tout le monde |
| Ta déclaration « J'ai 18 ans ou plus » et ton accord à la charte et aux conditions, avec la version des textes et la date | Respecter l'âge minimum et les règles | Toi, dans la copie de tes données, et l'administration |
| La date de création de ton compte | Repérer les comptes récents | Pendant 7 jours, tes avis portent la mention « Nouveau compte » |
| Tes avis : rôle, note, texte, qualités, dates | Le service lui-même | Voir section 4 |
| Tes réponses aux avis sur ta fiche | Ton droit de réponse | Comme les avis |
| Les fiches que tu crées (nom, @Instagram, ville de la personne notée) | Le service lui-même | Voir section 4. Seule l'administration peut savoir qui a créé une fiche. |
| Tes votes « Utile » | Faire remonter les avis utiles | Seul le nombre total est affiché |
| Tes blocages | Te cacher les avis d'un auteur et l'empêcher de noter ta fiche | Toi, et l'administration au besoin |
| Tes signalements et contestations (motif, détail), avec une copie de l'avis visé tel qu'il était à ce moment | La modération | L'administration seulement. La personne signalée ne sait pas qui l'a signalée. |
| Ta demande de récupération de fiche (code, ton @Instagram) | Vérifier que la fiche est bien la tienne | Toi et l'administration |
| Les liens que tu proposes entre un nom et un @Instagram | Vérification avant de relier une fiche | L'administration seulement |
| Ton réglage « Apparaître dans le top et les suggestions » | Respecter ton choix | Ce n'est pas secret : ta présence y est publique, et un membre peut savoir si le réglage est activé |
| Le nombre de tes actions récentes (avis, signalements, votes…) | Limiter les abus | L'administration, au besoin |
| Tes retours pendant l'essai privé : ton texte, l'écran où tu étais (sans dire quelle fiche), ton type d'appareil et ton navigateur, la date | Corriger et améliorer Avisé | L'administration seulement |
| Journaux techniques de nos hébergeurs (adresse IP, date, type d'appareil) | Sécurité et bon fonctionnement | Nos hébergeurs, et l'administration au besoin |

On ne recueille **pas** ta position, tes contacts, tes photos, ton numéro de téléphone ni ton vrai nom (sauf
si tu le mets dans ton pseudo). On ne suit pas ta navigation et on n'en déduit rien sur toi.

**Sur ton appareil seulement**, l'appli garde ta connexion, la dernière ville choisie, les 5 dernières fiches que tu as ouvertes (« Vus récemment », tu peux
les effacer dans Chercher), ta dernière visite sur ta fiche, ton « Pas maintenant » au sujet du top et le fait que tu as lu la consigne de l'essai. L'avis que tu es en train d'écrire y reste
aussi, pour ne pas le perdre : il s'efface quand tu l'envoies, quand tu l'abandonnes, ou quand tu fermes l'onglet ou l'appli. Rien de cela ne sert à la
publicité. Te déconnecter efface la connexion, l'avis en cours et ces 5 fiches ; désinstaller l'appli ou effacer les données du site efface tout.

L'appli regarde aussi le fuseau horaire et la langue de ton appareil, pour te montrer une ville de départ et les numéros d'aide
de ton pays. On ne les garde pas.

**Si tu demandes le retrait d'une fiche**, avec ou sans compte, on garde ce que tu écris dans le formulaire : ton
courriel, le nom, le @Instagram ou le lien de la fiche, le motif et ton message. Seule l'administration le lit, pour
traiter ta demande et te répondre. Sans compte, une empreinte calculée à partir de ton adresse IP sert à limiter les
envois répétés. L'adresse elle-même n'est pas gardée avec ta demande.

## 3. Ce qu'on recueille sur une personne notée

Une fiche porte un **nom**, un **@Instagram**, ou les deux, et une **ville**. S'y ajoutent les avis des
membres. Chaque avis porte sur **un seul rôle** : coloc, proprio (propriétaire ou gestionnaire, noté par son
locataire), vendeur(se) ou acheteur(se) dans une vente entre particuliers, prestataire à son compte, ou
coéquipier(ère). Il contient une note, un texte et des qualités propres à ce rôle.

**Pourquoi.** Avant de signer un bail, de conclure une vente, d'engager quelqu'un ou de choisir un
coéquipier, on a intérêt à savoir comment la personne s'est comportée avec d'autres **dans ce même rôle**.
C'est la seule raison d'être d'une fiche. Avisé ne sert à noter ni la vie privée (relation amoureuse,
amitié, famille, voisinage), ni un collègue de travail, ni un locataire.

- Ces renseignements viennent des membres, pas de la personne elle-même. Chaque avis est signé du pseudo
  de son auteur : tu peux donc savoir d'où il vient.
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
- En récupérant ta fiche, tu acceptes qu'elle soit lisible sans compte : c'est ce qui permet ton lien
  « Note-moi ».
- Si tu bloques un auteur, ses avis disparaissent **pour toi seulement**.

## 5. Le top et les suggestions

- Seules y figurent les fiches **récupérées** dont la personne a **activé** « Apparaître dans le top et les
  suggestions ». Le réglage est **désactivé par défaut**.
- Le top se fait **par rôle**, partout ou dans une ville, et change à chaque avis. Il faut les avis d'au moins 2 personnes et
  4 sur 5 de moyenne. Il affiche ton nom ou ton @Instagram, ta ville, le rôle, ta
  moyenne, tes qualités les plus citées et ton meilleur avis dans ce rôle, avec le pseudo de son auteur.
- Le 1er de chaque mois, les 10 mieux notés du mois gardent un badge sur leur fiche.
- Les suggestions montrent ton nom ou ton @Instagram, ta ville et ton nombre d'avis, dans l'accueil et dans Chercher. Elles
  ne sont pas calculées d'après ce que tu fais : les dernières fiches arrivées viennent en premier.
- Tu peux le désactiver à tout moment : ta fiche sort du top et des suggestions, et tes badges passés ne sont plus
  affichés. Le palmarès est supprimé avec ta fiche.

## 6. Pourquoi on utilise ces renseignements

Seulement pour :
1. faire fonctionner Avisé : aider chacun à savoir, avant un bail, une vente, un service ou un projet
   d'équipe, comment une personne s'est comportée dans ce rôle ;
2. modérer : appliquer la charte, traiter les signalements et les contestations, prévenir la fraude ;
3. respecter la loi et répondre aux autorités quand elle l'exige ;
4. pendant l'essai privé, corriger et améliorer Avisé grâce aux retours des testeurs.

On ne vend, ne loue ni n'échange aucun renseignement. On ne les utilise à aucune autre fin sans te
demander ton accord.

**Ce qui est automatique.**
- Un filtre refuse certains mots, les numéros de téléphone et les adresses.
- Un avis signalé par 3 personnes, dont le compte avait alors au moins 3 jours, est masqué, puis une personne de la modération le relit et décide.
- Un avis masqué puis supprimé, ou retiré par la modération : si son auteur en écrit un autre sur la même fiche dans
  les 30 jours, le nouveau reste masqué jusqu'à la décision de la modération.
- Chaque compte a un nombre maximum d'actions par 24 heures.
- L'appli calcule la moyenne de chaque rôle et le classement du top à partir des avis des membres.

Si tu penses qu'une de ces mesures est une erreur, écris-nous : une personne te répond.

## 7. Sur quelle base

En créant ton compte, tu acceptes que tes renseignements servent aux fins de la section 6. Tu peux retirer
ce consentement à tout moment en **supprimant ton compte** (Moi → Réglages → Supprimer mon compte).

**Si tu es dans l'Union européenne**, le règlement européen (RGPD) demande une base pour chaque usage :

| Usage | Base |
|-------|------|
| Ton compte et ce que tu publies | Le contrat : les conditions que tu acceptes |
| Une fiche et des avis sur toi, pendant l'essai privé | Ton accord, donné au testeur qui te note. Tu peux le retirer quand tu veux, et la fiche est retirée. |
| Apparaître dans le top et les suggestions | Ton accord, dans Réglages |
| Lire tes retours de testeur, modérer, limiter les abus, garder une archive après un retrait | Notre intérêt légitime : améliorer Avisé, protéger les personnes et pouvoir répondre en justice |
| Répondre à tes demandes et aux autorités | La loi |

## 8. Hébergement aux États-Unis

Les données sont hébergées par **Supabase**, sur des serveurs d'Amazon Web Services situés aux
**États-Unis**. Le site web est hébergé par **Vercel**, aux États-Unis aussi. En t'inscrivant depuis la France ou le Québec,
tu envoies donc tes données hors de ton pays.

Version d'essai privée : l'évaluation des risques pour la vie privée et la vérification de nos ententes écrites avec ces hébergeurs
ne sont pas terminées. Elles le seront avant l'ouverture au public. Si cela ne te convient pas, ne crée pas de compte. Aux États-Unis, ces renseignements peuvent être
soumis aux lois de ce pays, y compris aux demandes d'accès des autorités américaines.

## 9. Combien de temps on garde les renseignements

| Renseignement | Durée |
|---------------|-------|
| Ton compte, tes avis, tes réponses, tes votes, tes blocages | Tant que ton compte existe. Effacés dès que tu le supprimes. |
| Un avis que tu modifies ou supprimes | L'ancien texte est effacé tout de suite, sauf s'il avait été signalé (lignes suivantes). |
| Un avis, une réponse ou une fiche retirés par la modération | Retirés de l'appli tout de suite. Une copie est gardée **1 an** dans une archive que seule l'administration peut lire, au cas où il y aurait une action en justice, puis effacée automatiquement. Elle contient l'avis et sa réponse, la réponse seule, ou la fiche avec tous ses avis mais sans les réponses. Les signalements y sont aussi. |
| Les identifiants de compte dans cette archive | Ceux de l'auteur de chaque avis et du titulaire d'une fiche ou d'une réponse retirée : **1 an**, comme l'archive, **même s'ils suppriment leur compte**. Celui d'une personne qui a signalé : retiré dès qu'elle supprime son compte ; ce qu'elle a écrit reste. Un identifiant est un code interne. Une fois le compte supprimé, il ne mène plus à un pseudo ni à un courriel dans l'appli, sauf au pseudo d'un compte expulsé. |
| Tes signalements et contestations | Au plus tard **12 mois** après leur traitement, ou 12 mois après leur envoi s'ils n'ont jamais été traités. Effacés plus tôt si tu supprimes ton compte, ou si l'avis ou la fiche disparaît, sauf la copie archivée ci-dessus et le cas « Danger » ci-dessous. |
| La copie de l'avis visé par un signalement | Effacée **90 jours** après le traitement du signalement, ou avec lui s'il disparaît avant. Si l'avis est retiré par la modération, elle reste dans l'archive ci-dessus. |
| Un signalement « Danger » pas encore traité | Il reste, avec la copie de l'avis, **même si cet avis est supprimé ou si son auteur supprime son compte** : la sécurité de quelqu'un peut en dépendre. Seule l'administration le lit. Si l'auteur supprime son compte, son identifiant est retiré de la copie. Les durées des deux lignes précédentes s'appliquent, et tout est effacé plus tôt si la fiche ou le compte de la personne qui a signalé est supprimé. |
| Le nombre de tes actions récentes | Environ 2 jours, sauf la trace de la ligne suivante. |
| La trace d'un avis masqué que tu supprimes (ton compte et la fiche, sans le texte) | 30 jours, ou jusqu'à la suppression de ton compte. |
| Tes retours de testeur | **12 mois** au plus, ou jusqu'à la suppression de ton compte. |
| Une demande de retrait | **12 mois** après son traitement, ou **24 mois** après son envoi si elle n'a jamais été traitée. Elle n'est pas liée à ton compte : elle reste si tu le supprimes. |
| L'empreinte technique d'une demande sans compte | 2 jours au plus. |
| Tes demandes de récupération et les liens que tu proposes | Tant que ton compte et la fiche existent. |
| Un compte expulsé | Désactivé, avec ses avis masqués, jusqu'à ce que son titulaire le supprime. Une copie de ses avis est gardée **1 an** dans l'archive. Son courriel et son pseudo sont gardés sans limite de durée, même après la suppression du compte, pour empêcher une réinscription et garder la trace de l'expulsion. |
| Une fiche créée par un membre qui supprime son compte | Elle reste, sans les avis de ce membre. |
| L'@Instagram d'une fiche retirée | Gardé sans limite de durée, seul, pour empêcher qu'on recrée la fiche. |
| Copies de sauvegarde de l'hébergeur | Version d'essai privée : durée pas encore confirmée, affichée avant l'ouverture au public. |
| Journaux techniques | Version d'essai privée : durée pas encore confirmée, affichée avant l'ouverture au public. |

## 10. Tes droits

Que tu aies un compte ou qu'une fiche parle de toi, tu peux :
- **consulter** les renseignements qu'on a sur toi et en recevoir une copie, y compris dans un format
  informatique structuré et courant ;
- les faire **corriger** s'ils sont inexacts, incomplets ou équivoques ;
- les faire **supprimer**, ou retirer ton consentement ;
- demander qu'on **cesse de diffuser** un renseignement sur toi ;
- **t'opposer** à un usage fondé sur notre intérêt légitime, ou le faire **limiter** le temps d'une vérification ;
- savoir **d'où vient** un renseignement sur toi.

**Avec un compte**, touche « Télécharger mes données » dans Réglages : tu reçois un fichier avec ce qu'on garde sur toi. Il
ne contient pas les signalements reçus, une exclusion du top, les demandes de retrait, les journaux de connexion, la
copie des avis que tu as signalés, tes signalements gardés dans l'archive, ni ta réponse à un avis retiré depuis : demande-les-nous, on te dira ce qu'on peut te donner sans nuire à quelqu'un d'autre.

Beaucoup se fait directement dans l'appli. Pour le reste, écris à **${CONTACT}** en précisant ta demande. On peut te demander de prouver ton identité. On te répond **par écrit
dans les 30 jours**.

## 11. Une fiche parle de toi : la faire retirer ou contester un avis

**Tu as un Instagram ?**
1. Ouvre ta fiche et touche « Fiche créée par un membre ».
2. Mets le code reçu dans ta bio Instagram. L'administration vérifie et te donne la fiche.
3. Ensuite, réponds aux avis, **conteste** un avis ou **supprime ta fiche** : elle et tous ses avis sont
   effacés. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.

**Tu n'as pas d'Instagram, ou tu ne veux pas créer de compte ?**
Remplis le formulaire **Une fiche parle de moi** (\`/retrait\` sur le site), sans compte. Tu peux aussi écrire à
**${CONTACT}**, surtout pour faire publier une réponse à un avis. On vérifie que la fiche te concerne, sans te
demander de pièce d'identité officielle, et on te répond **par écrit dans les 30 jours**.
Avec un compte, tu peux aussi signaler la fiche avec le motif « C'est moi, je veux la supprimer ».

**Contester un avis** (fiche récupérée) : ouvre les options de l'avis, touche « Contester cet avis » et
choisis le motif. Un avis qui sort du rôle se conteste avec « Info privée ou hors du rôle », le motif qui
passe en tête de file. La modération vérifie en priorité, en général sous 72 heures. L'avis reste visible
pendant ce temps, sauf s'il contient une info privée, une menace ou une accusation de crime : il est alors
retiré dès que la modération le lit.

**Bloquer un auteur** : ses avis disparaissent pour toi et il ne peut plus noter ta fiche. Ceux qu'il y a
déjà publiés restent visibles pour les autres : pour les faire retirer, conteste-les.

## 12. Sécurité et incidents

Les échanges entre l'appli et nos serveurs sont chiffrés (HTTPS). La base de données applique elle-même les
règles d'accès. Si un incident de confidentialité présente un risque de préjudice sérieux, on prévient avec
diligence les personnes touchées et la Commission d'accès à l'information. Si des personnes dans l'Union européenne sont
touchées, on prévient aussi l'autorité compétente, comme la CNIL en France, en principe dans les 72 heures. Tout incident est noté dans notre
registre.

## 13. Âge minimum

Avisé est réservé aux personnes de **18 ans et plus**. On ne recueille sciemment aucun renseignement sur
une personne mineure : signale-nous tout compte ou toute fiche qui concerne un mineur, on le supprime.

## 14. Plainte

Si notre réponse ne te satisfait pas, tu peux porter plainte auprès de la **Commission d'accès à
l'information du Québec** : cai.gouv.qc.ca. En France, adresse-toi à la **CNIL** : cnil.fr. Ailleurs dans l'Union
européenne, à l'autorité de ton pays.

## 15. Changements

Si on modifie cette politique, on publie la nouvelle version ici avec sa date et on t'écrit par courriel
avant qu'elle s'applique.

## 16. Crédits

Données des villes : GeoNames (geonames.org), licence CC BY 4.0.`;

export const CONDITIONS = `Dernière mise à jour : 23 décembre 2026, version d'essai privée.

## 1. Qui on est

Avisé est édité par ${RESPONSABLE}. Contact : ${CONTACT}.

Version d'essai privée : l'adresse postale sera affichée avant l'ouverture au public.

## 2. Ce que tu acceptes

En cochant la case de l'inscription et en créant ton compte, tu acceptes ces conditions et la **charte de
la communauté**, qui en fait partie. La **politique de confidentialité** explique ce qu'on fait de tes
renseignements. Si tu n'es pas d'accord, ne crée pas de compte.

## 3. Âge et compte

- Tu dois avoir **18 ans ou plus**. Si tu mens sur ton âge, ton compte est fermé.
- Un compte par personne. Garde ton mot de passe secret : tu es responsable de ce qui est publié avec ton
  compte.
- Ton pseudo ne doit contenir aucune insulte ni usurper l'identité de quelqu'un. Les pseudos qui font croire
  à l'équipe d'Avisé sont refusés.

## 4. Ce qu'Avisé permet

- Lire les fiches et les avis, selon les règles de visibilité de la politique de confidentialité.
- Créer la fiche d'une personne majeure que tu as côtoyée toi-même dans l'un de ces **rôles**, et donner
  un avis signé de ton pseudo :
  - **coloc** : tu as vécu avec elle ;
  - **proprio** : elle a été ton propriétaire ou ton gestionnaire, et toi son locataire ;
  - **vendeur(se)** ou **acheteur(se)** : vous avez fait une vente entre particuliers ;
  - **prestataire** : elle t'a rendu un service à son compte ;
  - **coéquipier(ère)** : vous étiez dans la même équipe de projet, d'études ou de sport.
- Donner un seul avis par rôle, dans deux rôles au plus pour une même personne.
- Récupérer ta propre fiche, répondre aux avis, en contester un, apparaître ou non dans le top et les
  suggestions, supprimer ta fiche.
- Signaler un contenu, bloquer un auteur, supprimer ton compte.

Avisé ne sert pas à noter quelqu'un dans sa vie privée (relation amoureuse, amitié, famille, voisinage),
ni comme collègue de travail, ni comme locataire.

## 5. Ce que tu publies

- Tu es **seul responsable** de tes avis, réponses, fiches, signalements et contestations.
- Tu garantis que ton avis raconte **ton expérience personnelle et sincère**, que tu as vraiment côtoyé la
  personne dans le rôle indiqué, et que tu ne parles que de son comportement dans ce rôle.
- Tu ne publies rien qui enfreint la charte ou la loi : diffamation, atteinte à la vie privée,
  harcèlement, menaces, haine, contenu sur un mineur.
- Tu restes propriétaire de ce que tu écris. Tu nous permets de l'afficher, de le reproduire et de le
  diffuser gratuitement dans Avisé, sur ses pages web et dans les cartes « Note-moi » partagées par la
  personne notée, tant qu'il est en ligne.
- Un avis à 2 ★ ou moins n'est visible des autres qu'après 24 heures.

## 6. Tolérance zéro pour les abus

Avisé ne tolère **aucun contenu abusif** ni **aucun utilisateur abusif**. Sont notamment interdits :
- tout propos qui sort du rôle choisi, en particulier sur le **physique**, la **vie amoureuse ou
  sexuelle**, la **santé**, la **religion**, les **origines** ou la **famille**, même en bien ;
- les accusations de crime, les insultes, les moqueries, les propos haineux ou discriminatoires ;
- les renseignements privés : adresse, téléphone, finances, images ;
- les menaces, l'incitation à la violence ou au harcèlement, y compris hors de l'appli ;
- toute fiche ou tout avis sur une personne de moins de 18 ans ;
- les faux avis, les faux comptes, les notes truquées ou échangées ;
- l'usurpation d'identité ;
- toute forme d'exploitation ou d'abus sexuel d'enfants. On retire le contenu, on expulse l'auteur et on le
  signale aux autorités ;
- les robots, l'extraction automatique des fiches ou des avis, la copie d'Avisé ailleurs.

## 7. Modération

- Un filtre refuse certains mots, les numéros de téléphone et les adresses avant la publication. Il ne voit
  pas tout.
- Tout membre peut signaler un contenu avec **⚑ Signaler**. Un avis signalé par trois personnes, dont le compte
  avait alors au moins 3 jours, est masqué
  automatiquement jusqu'à ce que la modération le relise et décide.
- Si ton avis a été masqué puis supprimé, ou retiré par la modération, un nouvel avis sur la même fiche dans
  les 30 jours attend la décision de la modération.
- La modération examine les signalements et les contestations, en priorité ceux qui touchent à la sécurité
  de quelqu'un, et supprime ce qui enfreint ces conditions ou la charte.
- On ne vérifie pas chaque avis avant sa publication, et on ne garantit pas qu'il est vrai. Un avis est
  l'opinion de son auteur, pas celle d'Avisé.

## 8. Sanctions et expulsion

Selon la gravité, et sans préavis quand c'est grave :
1. le contenu est supprimé ;
2. tu reçois un avertissement par courriel ;
3. ton compte est **expulsé** : tes avis sont masqués, tu ne peux plus publier, voter, signaler, contester
   ni répondre, et ton courriel ne peut plus servir à t'inscrire. Tu peux toujours supprimer ton compte.

L'expulsion est immédiate pour une menace, un renseignement privé publié exprès, une accusation de crime
répétée, un contenu sur un mineur ou un faux compte. Elle l'est aussi au deuxième avertissement.

Si tu penses qu'on s'est trompé, écris à ${CONTACT} dans les 30 jours : une
personne réexamine la décision.

## 9. Personnes notées

Une personne peut avoir une fiche sans l'avoir demandé. Elle peut :
- la **récupérer**, répondre aux avis et en **contester** un ;
- choisir d'apparaître ou non dans le **top** et les **suggestions** (désactivé par défaut) ;
- la **faire retirer**, elle-même une fois récupérée, ou sans compte avec le formulaire **Une fiche parle de
  moi**. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.

Les démarches sont dans la politique de confidentialité, section 11.

## 10. Autorités

On peut communiquer des renseignements à la police ou à un tribunal quand la loi l'exige ou le permet,
notamment si la vie ou la sécurité de quelqu'un est en danger.

## 11. Disponibilité

Avisé est gratuit et fourni tel quel. On peut modifier, suspendre ou arrêter tout ou partie du service. Si
on ferme Avisé, on te prévient au moins 30 jours avant et on efface les données selon la politique de
confidentialité.

## 12. Responsabilité

Avisé héberge les contenus de ses membres. On agit promptement pour rendre inaccessible un contenu
illicite dès qu'on en a connaissance. Dans la mesure permise par la loi, Avisé n'est pas responsable des
contenus publiés par les membres ni des décisions que tu prends après les avoir lus. Rien dans ces
conditions ne limite les droits que te donne la loi.

## 13. Fin de ton compte

Tu peux supprimer ton compte à tout moment : Moi → Réglages → Supprimer mon compte. On peut y mettre fin selon les
articles 3 et 8.

## 14. Propriété

Le nom Avisé, le logo et l'appli appartiennent à ${RESPONSABLE}. Données des
villes : GeoNames, licence CC BY 4.0.

## 15. Modifications

Si on modifie ces conditions, on t'écrit par courriel au moins 30 jours avant. Le message donne chaque article
modifié, son ancienne version et la date où le changement s'applique. Si tu le refuses, tu peux supprimer ton
compte sans frais avant cette date.

## 16. Loi applicable

Ces conditions sont régies par les lois du Québec et du Canada qui s'y appliquent. Si tu vis ailleurs, par exemple
en France, tu gardes la protection que la loi de ton pays t'accorde.

Version d'essai privée : aucun tribunal n'est désigné. La loi décide lequel est compétent.

## 17. L'essai privé

Pendant l'essai, Avisé est réservé aux adultes invités.
- Tu notes seulement un autre testeur qui t'a dit oui, ou une personne inventée. Pour une personne inventée, tu peux
  inventer ton avis : la garantie d'une expérience vécue (articles 4 et 5) ne s'applique pas.
- Tu ne partages pas l'adresse du site.
- L'essai peut s'arrêter et tout peut être effacé à la fin. On te prévient avant, mais le délai de 30 jours de
  l'article 11 ne s'applique pas.`;

export const SUPPRIMER_COMPTE = `Dans l'appli Avisé ou sur le site, ouvre **Moi**, puis **Réglages** (en haut à droite), touche
**Supprimer mon compte**, et confirme.

Tu veux garder une copie ? Touche d'abord **Télécharger mes données**, au même endroit.

## Ce qui est effacé tout de suite

- ton compte, ton pseudo et ton courriel ;
- tes avis, tes réponses, tes votes « Utile », tes blocages, tes signalements, tes contestations, tes
  demandes de récupération et tes retours de testeur ;
- ta fiche, si tu l'avais récupérée, avec tous ses avis. Une fiche retirée avec son @Instagram ne peut plus
  être recréée avec ce @.

## Ce qui reste

- les fiches que tu as créées sur d'autres personnes, sans tes avis ;
- l'@Instagram de ta fiche retirée, seul, pour empêcher qu'on la recrée ;
- si la modération avait retiré ta fiche, un de tes avis, une de tes réponses, ou une fiche où tu avais écrit, une copie pendant
  1 an, **avec l'identifiant de ton compte** ;
- si tu avais signalé un contenu que la modération a retiré, une copie de ce que tu as écrit pendant 1 an,
  **sans** l'identifiant de ton compte ;
- si tu avais demandé le retrait d'une fiche, cette demande avec le courriel que tu y as mis, 12 mois après son
  traitement, ou 24 mois après son envoi si elle n'a jamais été traitée ;
- si un de tes avis avait été signalé pour un **danger** et que la modération ne l'a pas encore traité, ce
  signalement et une copie de l'avis, sans ton identifiant. La copie est effacée 90 jours après le traitement, le
  signalement après 12 mois. S'il n'est jamais traité, tout est effacé 12 mois après son envoi. Seule
  l'administration peut les lire ;
- si ton compte avait été expulsé, une copie de tes avis pendant 1 an, et ton courriel et ton pseudo sans
  limite de durée, pour empêcher une réinscription et garder la trace de l'expulsion ;
- les copies de sauvegarde de notre hébergeur, pendant un temps limité (voir la politique de
  confidentialité, section 9).

Les copies de 1 an sont dans une archive que seule l'administration peut lire, au cas où il y aurait une action en
justice. L'identifiant est un code interne : une fois ton compte supprimé, il ne mène plus à ton pseudo ni à ton
courriel dans l'appli, sauf à ton pseudo si ton compte avait été expulsé.

## Tu n'as plus accès à l'appli ?

Écris à ${CONTACT} depuis l'adresse de ton compte, en demandant la
suppression. On la fait et on te le confirme par courriel dans les 30 jours.`;
