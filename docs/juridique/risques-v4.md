# Risques v4 : noter un rôle plutôt qu'une personne

> Pôle Juridique et Modération, 2026-12-19. Analyse de la décision de `docs/produit/v4-roles.md`.
> Sources vérifiées le 2026-12-18 ou le 2026-12-19, sur les pages officielles quand il y en a :
> - Apple : App Review Guidelines (« Last Updated: October 16, 2026 »), lues dans le navigateur ;
> - LégisQuébec (lois à jour au 15 octobre 2026) : Code civil (C.c.Q.), Charte des droits et libertés
>   de la personne (c. C-12), Loi sur la protection des renseignements personnels dans le secteur privé
>   (« Loi 25 », c. P-39.1) ;
> - presse et fiches App Store, citées à chaque fois.
>
> **Brouillon de travail, pas un avis d'avocat** : ce sont des estimations. L'avocat reste obligatoire
> (`dossier-avocat.md`). Les demandes de la section 7 sont faites, sauf la 6 (comptes de démo) et la 9, devenue
> sans objet : les avis sans rôle ont été supprimés (voir `liste-publication.md`).

## 1. En bref

| Risque | v3 (noter une personne) | v4 (noter un rôle) | Ce qui change |
|--------|-------------------------|--------------------|---------------|
| Apple, version complète (fiches non récupérées dans l'appli iOS) | refus **plus de 80 %** | refus **45 à 60 %** | 1.2 et 1.1.1 presque réglés ; 5.1.1 (viii) toujours là, mais défendable |
| Apple, version « avec accord » (fiches récupérées seulement) | refus 25 à 40 % | refus **15 à 25 %** | Plus de « date » ni d'« ex » ; l'objet est clair |
| Apple, retrait après publication | élevé (cas Tea) | **moyen** | Plus de rôle amoureux, donc plus de ressemblance avec Tea |
| Google Play | moyen | **faible à moyen** | Le risque restant est le harcèlement, si la modération ne suit pas |
| Loi 25, art. 6 (collecte auprès de tiers) | élevé | **moyen** ; **faible à moyen** pour proprio et prestataire | Intérêt légitime net ; exclusion de l'art. 1, 5e al. possible pour les rôles d'affaires |
| C.c.Q. art. 35 à 37 (vie privée, dossier) | élevé | **moyen** | La finalité de chaque fiche s'énonce en une phrase |
| Diffamation (C.c.Q. art. 1457, Charte art. 4) | élevé | **moyen** | Les avis portent sur des faits vérifiables (loyer payé, objet conforme) plutôt que sur une personnalité |

**Ce qui bloque encore**, quel que soit le rôle : l'avis écrit de l'avocat, l'EFVP, l'entente écrite avec
Supabase, l'e-mail de contact, et la règle 5.1.1 (viii) d'Apple, qui reste écrite sans exception.

## 2. Apple

### 2.1 Les règles, mot pour mot

- **1.1.1** : « Defamatory, discriminatory, or mean-spirited content, including references or commentary
  about religion, race, sexual orientation, gender, national/ethnic origin, or other targeted groups,
  particularly if the app is likely to humiliate, intimidate, or harm a targeted individual or group. »
- **1.2** : les applis de contenus des membres « used primarily for [...] objectification of real people
  (such as "hot-or-not" voting), making physical threats, or bullying do not belong on the App Store ».
- **5.1.1 (viii)** : « Apps that compile personal information from any source that is not directly from
  the user or without the user's explicit consent, even public databases, are not permitted on the App
  Store or alternative distribution. »
- **5.1.2 (i)** : « Unless otherwise permitted by law, you may not use, transmit, or share someone's
  personal data without first obtaining their permission. »

### 2.2 Règle par règle, v3 contre v4

**1.1.1 et 1.2 (objectification, harcèlement).** C'était la première impression d'un examinateur devant la
v3 : des étoiles sur des gens, avec les relations « date » et « ex ». En v4, il n'y a plus de note
globale d'une personne, plus aucun rôle amoureux, et la charte interdit en toutes lettres le physique, la
vie amoureuse ou sexuelle, la santé, la religion, les origines et la famille. Ce sont précisément les
sujets que vise la règle 1.1.1. Un examinateur voit des évaluations de transactions : bail, vente,
service. **Risque faible**, à condition que les comptes de démo le montrent.

**5.1.1 (viii) (compiler des renseignements).** C'est toujours la règle la plus dangereuse. Une fiche
reste un ensemble de renseignements sur une personne qui ne les a pas fournis et n'y a pas consenti. Ce
qui change, c'est la défense possible :
- chaque avis vient directement d'un membre, sur une transaction ou une cohabitation **à laquelle il a
  pris part**. Avisé ne tire rien d'une base de données ni d'une autre source ;
- les applis d'évaluation dans un rôle existent sur l'App Store (section 3) : la règle n'est donc pas
  appliquée à la lettre à toute évaluation d'une personne réelle ;
- mais ces applis évaluent surtout des personnes dans un rôle **professionnel ou commercial**
  (professeurs, propriétaires souvent constitués en société). Les rôles coloc, acheteur(se) et
  coéquipier(ère) visent de purs particuliers : c'est là qu'un examinateur peut encore bloquer.

**5.1.2 (i) (utiliser les données d'autrui).** La règle réserve le cas « otherwise permitted by law ».
Si l'avocat confirme que la Loi 25 permet ces avis (section 5), on peut le dire en réponse à un refus.
Sans cet avis écrit, on ne peut rien affirmer.

### 2.3 Estimations

- **Version complète v4 : refus 45 à 60 %** à la première soumission. Le concept passe le premier coup
  d'œil, mais la question « la personne notée a-t-elle consenti ? » a toujours la même réponse. Ce
  chiffre baisse si on soumet avec un historique de modération réel (web et Android) et des comptes de
  démo qui montrent surtout les rôles proprio, vendeur(se) et prestataire.
- **Version « avec accord » v4 : refus 15 à 25 %.** Le seul risque restant est 1.2, couvert par la
  modération.
- **Retrait après publication : moyen.** Tea a été retirée en octobre 2025 pour 1.2, 5.1.2 et 5.6,
  après des plaintes (TechCrunch, 22 octobre 2025). La v4 n'a plus son cas d'usage : il n'y a plus d'avis
  sur des hommes fréquentés. Le risque qui reste, c'est une vague de plaintes sur des colocs.

## 3. Précédents (recherche du 2026-12-19)

| Précédent | Ce qui est vérifié | Ce que ça dit pour Avisé |
|-----------|--------------------|--------------------------|
| **Openigloo** (New York) | En ligne sur l'App Store américain le 2026-12-19 : 4,6 ★, 3,5 k notes, classée **13+**, catégorie **Lifestyle**. La fiche promet de « Research Landlords », de voir « aggregated ratings across all their properties », et d'écrire des « anonymous rental reviews » (fiche App Store, id1521697583). | **Le meilleur précédent pour `proprio`** : Apple accepte depuis des années une appli d'avis de locataires sur des propriétaires nommés, qui compile en plus des données publiques. Différence : Openigloo note surtout des immeubles et des sociétés, Avisé des personnes. |
| **Rate The Landlord** (Ontario) | Site web (ratethelandlord.org) lancé par deux Ontariens, en 2023 selon un article de PayProp du 11 mai 2023 (date non vue dans l'article de CTV), plus de 1 000 avis la première semaine, notes de 1 à 5 sur la santé et la sécurité, le respect, la vie privée, les réparations ; seuls le nom du propriétaire et la région du code postal sont publiés (CTV News Toronto). | Même demande au Canada, mais sur le web et non sur les stores. La règle « nom et zone seulement » ressemble à celle d'Avisé (nom ou @, ville). |
| **Rate My Professors** | Le modèle choisi par Louis. Aucune appli officielle trouvée sur l'App Store le 2026-12-19, mais plusieurs applis tierces d'évaluation de professeurs y sont publiées (« Rate My Prof Combo », « Professory », « Professor Index »). | Apple tolère l'évaluation nominative d'une personne **dans un rôle**. Un prof est noté dans une fonction publique ou salariée, ce qui est plus facile à défendre que le rôle de coloc. |
| **Peeple** (2015-2016) | Annoncée en 2015 comme un « Yelp for people », avec des notes dans trois catégories : professionnelle, personnelle, amoureuse. Selon UPI, Apple l'a **refusée deux fois** et a demandé des changements, avant sa sortie le 7 mars 2016 dans une version adoucie (UPI, 4 mars 2016 ; Fortune, 7 mars 2016 ; TechCrunch, 8 mars 2016). | Apple bloque une appli qui note des personnes en général et la vie amoureuse. La v4 retire ces deux points. |
| **Lulu** (2013-2016) | Les femmes y notaient des hommes fréquentés. Après le rachat par Badoo en février 2016, la fonction de notation des hommes a été retirée (Wikipédia, résumé de presse non vérifié à la source). | Noter la vie amoureuse ne tient pas. La v4 l'exclut. |
| **Tea et TeaOnHer** | Retirées de l'App Store le 21 octobre 2025, citant 1.2, 5.1.2 et 5.6 (TechCrunch, 22 octobre 2025). Encore sur Google Play à cette date. | Le scénario à éviter : des avis sur la vie amoureuse, puis des plaintes. |
| **Liste Noire** (locataires) | Site qui invitait les propriétaires à inscrire leurs locataires « à problèmes ». Condamné par le RCLALQ en 2021 : « can be used as a means to discriminate against low-income tenants ». La CDPDJ a rappelé que la collecte sur les futurs locataires doit respecter le droit à l'égalité de la Charte (MTL Blog, 15 septembre 2021). | Confirme le choix de **ne pas** avoir de rôle « locataire ». |

## 4. Faut-il encore une version iOS « avec accord » ?

**Oui, mais comme plan B prêt à activer, plus comme plan A.**

- En v3, la version complète avait si peu de chances que soumettre autre chose que « avec accord » était
  du temps perdu. En v4, la version complète a une chance réelle, de l'ordre d'une sur deux.
- Un refus coûte quelques jours et n'empêche pas de resoumettre. Un retrait après publication coûte
  beaucoup plus cher : les utilisateurs iOS perdent l'appli, et l'historique joue contre Avisé. Il vaut
  mieux être refusé à l'entrée que retiré plus tard.
- **Recommandation** :
  1. soumettre la version complète v4 sur iOS, après le web et Android, avec l'historique de modération ;
  2. garder dans le code un réglage qui limite l'appli iOS aux fiches récupérées (lecture et notation),
     pour resoumettre en quelques jours si le refus cite 5.1.1 (viii) ou 5.1.2 ;
  3. ne pas plaider deux fois la même version : un deuxième refus sur la même règle, c'est le plan B.

## 5. Loi 25 et Code civil

### 5.1 Loi 25, art. 6 : collecte auprès de tiers

L'art. 6 exige de recueillir les renseignements **auprès de la personne concernée**, sauf si elle
consent, si la loi l'autorise, ou si l'on a « un intérêt sérieux et légitime » **et** que l'une de deux
conditions est remplie : la collecte se fait « dans l'intérêt de la personne concernée » et ne peut se
faire auprès d'elle « en temps opportun », ou elle est « nécessaire pour s'assurer de l'exactitude des
renseignements ».

- **v3** : l'intérêt sérieux et légitime était difficile à énoncer pour un avis sur un ami ou un ex.
- **v4** : il s'énonce en une phrase pour chaque rôle (savoir à qui on confie son loyer, son argent ou
  son projet). Il reste à remplir l'une des deux conditions, ce qui n'est pas évident : c'est la
  question 5 pour l'avocat. **Risque moyen**.

**Exclusion de l'art. 1, 5e alinéa.** Les sections II et III de la loi, donc l'art. 6, « ne s'appliquent
pas [...] aux renseignements personnels qui concernent l'exercice par la personne concernée d'une
fonction au sein d'une entreprise ». L'art. 1525 C.c.Q. définit l'exploitation d'une entreprise comme
« l'exercice [...] d'une activité économique organisée, qu'elle soit ou non à caractère commercial,
consistant dans [...] l'administration [de biens] ou dans la prestation de services ».
- **prestataire** (travailleur autonome) : très probablement une entreprise. **Risque faible à moyen.**
- **proprio** : un gestionnaire, une société ou un propriétaire de plusieurs logements, probablement ; un
  particulier qui loue un logement de son duplex, discutable. Question 6 pour l'avocat.
- **vendeur(se), acheteur(se)** occasionnels, **coloc**, **coéquipier(ère)** : pas d'entreprise.
  L'art. 6 s'applique pleinement.

L'Interface et la base doivent donc tenir les rôles **séparés** : c'est ce qui permettra, si l'avocat le
conseille, de traiter un rôle autrement (par exemple réserver coloc et coéquipier(ère) à la version « avec
accord »).

### 5.2 C.c.Q. art. 35 à 37 : vie privée et dossier

L'art. 37 permet de constituer un dossier sur autrui seulement pour « un intérêt sérieux et légitime ».
La v4 donne une finalité claire et limitée à chaque fiche, qui est écrite dans la politique de
confidentialité (section 3, « Pourquoi »). Les sujets interdits de la charte recouvrent en grande partie
les renseignements « sensibles » de la Loi 25 (art. 12 : médicaux, biométriques ou « autrement intime »).
**Risque moyen**, au lieu d'élevé.

### 5.3 Diffamation

Un avis sur un rôle porte sur des faits (« le dépôt n'a jamais été rendu », « l'objet n'était pas
conforme ») plutôt que sur une personnalité. C'est plus facile à modérer, et un auteur de bonne foi est
mieux protégé. Mais un fait faux est plus dommageable qu'une opinion. Les règles existantes restent la
protection : signature, 24 h, contestation, archive de 1 an (prescription d'un an, C.c.Q. art. 2929),
action prompte de l'hébergeur (LCCJTI art. 22).

## 6. Le rôle `proprio` au regard du droit du logement au Québec

**Conclusion : le rôle est défendable et utile. Le choix d'exclure le rôle `locataire` est juste.**

### 6.1 Les qualités correspondent aux obligations légales du locateur

| Qualité v4 | Article du C.c.Q. (vérifié sur LégisQuébec) |
|------------|---------------------------------------------|
| répare vite | 1854 : délivrer le bien « en bon état de réparation de toute espèce » et l'entretenir pendant le bail ; 1910 : logement « en bon état d'habitabilité » |
| respecte le bail | 1854 : « jouissance paisible pendant toute la durée du bail » |
| respecte l'intimité | 1931 : préavis de 24 heures avant de vérifier le logement, d'y faire des travaux ou de le faire visiter, sauf urgence |
| prix juste | 1896 : avis du loyer le plus bas des 12 derniers mois, remis au nouveau locataire |
| répond vite, honnête | pas d'article précis : opinion fondée sur l'expérience |

Un avis qui dit « n'a jamais réparé le chauffage » parle donc d'une obligation légale. C'est le meilleur
argument d'intérêt légitime de toute l'appli.

### 6.2 Pourquoi pas de rôle `locataire`

- **C.c.Q. art. 1899** : le locateur ne peut refuser un bail à une personne parce qu'elle a des enfants
  ou parce qu'elle « a exercé un droit » prévu par le chapitre du louage ou la loi sur le Tribunal
  administratif du logement ; dommages-intérêts punitifs possibles.
- **Charte, art. 10 et 12** : pas de discrimination fondée notamment sur la « condition sociale », l'âge,
  l'origine ou le handicap, y compris pour refuser de conclure « un acte juridique ayant pour objet des
  biens ou des services ordinairement offerts au public », ce qui inclut un bail.
- Un rôle locataire servirait de liste noire, ce que le RCLALQ a dénoncé en 2021 pour le site Liste Noire
  (section 3).

### 6.3 Ce qu'il faut surveiller en modération

- **Adresse du logement** : interdite par la charte. Elle identifierait aussi le locataire auteur.
  À retirer en priorité.
- **Dossier en cours au Tribunal administratif du logement** : un avis écrit pendant un litige risque
  d'être une arme dans ce litige. Demander à l'avocat s'il faut l'interdire (question 13). En attendant,
  le traiter comme un avis normal : les faits, pas la procédure.
- **Représailles** : l'art. 1902 interdit au locateur de harceler un locataire « de manière à
  restreindre son droit à la jouissance paisible des lieux ou à obtenir qu'il quitte le logement ». Un
  proprio qui répond à un avis par des menaces sur Avisé : retirer la réponse, expulser, et indiquer au
  locataire qu'il peut s'adresser au Tribunal administratif du logement.
- **Gestionnaire salarié** : l'avis vise souvent la société, pas la personne. Si la fiche porte le nom
  d'un employé, juger seulement sa conduite dans sa fonction.

## 7. Ce que la v4 doit encore régler (à transmettre au Pilotage)

| # | Demande | Pôle | Bloquant |
|---|---------|------|----------|
| 1 | Rôle obligatoire et liste fermée appliqués par la base ; un avis par auteur, par fiche et par rôle | Fonctions | **Oui, tous** |
| 2 | Avis sans rôle invisibles pour tous sauf l'admin, par la RLS | Fonctions | **Oui, tous** |
| 3 | Aucun libellé de la vie privée à l'écran (date, ex, ami, famille, voisin, collègue) | Interface | **Oui, tous** |
| 4 | Textes v4 régénérés dans `textes.ts` | Interface | **Oui, tous** |
| 5 | Réglage « fiches récupérées seulement » pour iOS, prêt à activer | Fonctions + Interface | **Oui, iOS** (plan B) |
| 6 | Comptes de démo avec des fiches fictives dans les rôles proprio, vendeur(se) et prestataire | Louis | **Oui, stores** |
| 7 | Libellé du motif `prive` : « Info privée ou hors du rôle » | Interface | Non |
| 8 | Avertissement (pas refus) quand l'avis contient un mot d'un sujet interdit, en **mots entiers** seulement (sinon « beau » attrape « beaucoup »). Liste de départ : physique (moche, gros(se), laid(e), sexy, beau, belle) ; santé (malade, dépression, bipolaire, cancer, enceinte) ; religion (musulman(e), juif(ve), chrétien(ne), voile, kippa) ; origines (arabe, noir(e), immigré(e)) ; vie amoureuse (couché, baise, mon ex, son ex, copain, copine). Le message : « Ton avis semble parler d'un sujet interdit : il doit parler seulement du rôle. » | Fonctions | Non |
| 9 | Effacer les avis sans rôle 90 jours après la mise en ligne de la v4, si l'avocat est d'accord | Fonctions | Non |
| 10 | Le top par rôle et par ville garde les règles actuelles : opt-in, fiches récupérées, désactivé par défaut | Fonctions | Déjà prévu |
