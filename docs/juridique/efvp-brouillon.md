# Évaluation des facteurs relatifs à la vie privée (EFVP) d'Avisé : brouillon

> **Brouillon de travail, pas un avis d'avocat.** Préparé par le pôle Juridique le 2026-12-22, d'après le code
> du dépôt. Louis doit le compléter, le trancher et le signer, idéalement après l'avoir montré à l'avocat.
>
> **Ne remplis pas cette version : le dépôt est public.** Copie-la dans un document privé et complète-la là.
>
> Les [À REMPLIR PAR LOUIS] sont ce que le code ne dit pas. La colonne « preuve » renvoie au dépôt :
> le code a été lu, mais **la base en service n'a pas été contrôlée**. Le statut de chaque article de loi est à
> l'annexe A.

## Comment la terminer

1. Copier ce document hors du dépôt.
2. Remplir les crochets (surtout les sections 1, 5 et 9).
3. Relire la section 7 et dire, risque par risque, si tu acceptes ce qui reste.
4. La montrer à l'avocat avec `dossier-avocat.md`.
5. Cocher la conclusion (section 11), dater, signer, garder la version signée.
6. Reporter la date dans la politique de confidentialité, section 8.
7. La refaire si le projet change : nouveau fournisseur, nouveau rôle, photos, modération par IA, autre pays.

## 1. Le projet

| | |
|---|---|
| Nom | Avisé, appli web, Android et iOS |
| Responsable | [À REMPLIR PAR LOUIS : nom complet, titre] |
| Éditeur | [À REMPLIR PAR LOUIS : toi ou une entreprise, adresse] |
| Personnes qui ont accès à l'administration | [À REMPLIR PAR LOUIS : toi seul ? qui d'autre ?] |
| Lancement prévu | Web d'abord, à Montréal, universités et amis majeurs. Date : [À REMPLIR PAR LOUIS] |
| Nombre de membres et de fiches attendu la première année | [À REMPLIR PAR LOUIS : ton estimation] |

**Ce que fait l'appli.** Un membre de 18 ans ou plus écrit un avis signé d'un pseudo sur la façon dont une
personne s'est comportée dans un de six rôles : coloc, proprio, vendeur(se), acheteur(se), prestataire,
coéquipier(ère). La fiche peut être créée sans que la personne le sache.

**Pourquoi une EFVP.** Il y a deux raisons : c'est un nouveau système électronique qui traite des renseignements
personnels (Loi 25, art. 3.3), et ces renseignements sont hébergés hors du Québec (art. 17).

## 2. Les personnes concernées

| Groupe | A-t-il choisi d'être là ? | Point d'attention |
|--------|---------------------------|-------------------|
| Membres | Oui, avec un compte | Leur pseudo et leurs avis peuvent les identifier |
| Personnes notées, fiche récupérée | Oui, après coup | La fiche devient lisible sans compte |
| **Personnes notées, fiche non récupérée** | **Non** | **Le groupe le plus exposé : la personne peut ignorer que la fiche existe** |
| Personnes citées dans un avis | Non | Interdit par la charte, mais possible |
| Personnes mineures | Exclues | Sur simple déclaration : l'âge n'est pas vérifié |

## 3. Les renseignements

| Renseignement | Source | Sensibilité proposée | Preuve |
|---------------|--------|----------------------|--------|
| Courriel, mot de passe (haché par Supabase) | Membre | Moyenne | `connexion.tsx` |
| Pseudo | Membre | Faible à moyenne | table `profiles` |
| Déclaration 18 ans et accord à la charte | Membre | Faible | `private.handle_new_user` |
| Nom, @Instagram et ville d'une personne notée | **Un tiers** | Moyenne | table `fiches` |
| Rôle, note, texte, qualités | **Un tiers** | **Moyenne à élevée** : le texte est libre et touche à la réputation | table `avis` |
| Signalements et contestations, avec une copie de l'avis visé | Membre | **Élevée** : peut décrire un danger, de la violence, un litige | table `signalements`, `20261222111000_v5_file_moderation.sql` |
| Demande de récupération (code, @Instagram) | Membre | Moyenne : relie un compte à une identité | table `claims` |
| Lien proposé entre un nom et un @Instagram | Un tiers | Moyenne | table `liens` |
| Blocages, votes « Utile » | Membre | Moyenne : révèle des relations | tables `blocages`, `utiles` |
| Archive des retraits (avis, réponses, fiches), comptes expulsés, courriels bannis | Administration | **Élevée** | tables `archives`, `expulsions`, `emails_bannis` |
| Qui a créé une fiche ; nombre d'actions récentes | Automatique | Moyenne | `20261222100000_v5_droits.sql`, `20261222100002_v5_limites.sql` |
| Demande de retrait : courriel, nom ou @ ou lien, motif, message | Toute personne, sans compte | **Élevée** : le message peut décrire un danger ou une info privée | table `demandes_retrait`, `20261223100000_v6_droits_personnes.sql` |
| Empreinte de l'adresse IP d'une demande sans compte (sel changé chaque jour) | Automatique | Faible à moyenne | `private.retraits_envois`, même migration |
| Version et date des textes acceptés | Automatique | Faible | `private.accords`, même migration |
| Avis en cours d'écriture (effacé à l'envoi, à l'abandon ou à la fermeture), connexion, dernière ville choisie, dernière visite de sa fiche | Automatique | Faible : gardé sur l'appareil seulement | `src/lib/stockage.ts`, `visites.ts` |
| Adresse IP, date, appareil | Automatique | Moyenne | Journaux des hébergeurs |

**Pas recueilli** : photo, position, contacts, téléphone, date de naissance, statistiques d'usage. Il n'y a aucun
SDK de publicité ou de suivi dans `package.json`.

## 4. Le parcours des renseignements

1. **Collecte** : formulaire de l'appli, vers Supabase, par HTTPS.
2. **Conservation** : base Supabase, sur Amazon Web Services aux États-Unis, région [À REMPLIR PAR LOUIS : à lire
   dans le tableau de bord, a priori us-east-2].
3. **Diffusion** : aux membres connectés, et à tout le monde pour une fiche récupérée.
4. **Vérification d'une fiche** : l'administration ouvre le profil Instagram public pour y lire un code.
5. **Destruction** : à la demande, ou par la purge automatique (section 8).

| Fournisseur | Rôle | Lieu | Entente écrite |
|-------------|------|------|----------------|
| Supabase | Base, comptes, courriels de connexion | États-Unis | [À REMPLIR PAR LOUIS : DPA accepté le…] |
| Vercel (à confirmer : le dépôt contient `vercel.json`) | Site web ; voit les adresses IP | [À REMPLIR PAR LOUIS] | [À REMPLIR PAR LOUIS] |
| Envoi des courriels, si ce n'est pas Supabase | Courriels | [À REMPLIR PAR LOUIS] | [À REMPLIR PAR LOUIS] |
| Boîte de contact | Demandes des personnes notées | [À REMPLIR PAR LOUIS : fournisseur] | [À REMPLIR PAR LOUIS] |

## 5. Nécessité et proportion

**But.** Savoir, avant un bail, un achat, un service ou un projet commun, comment la personne s'est comportée avec
d'autres dans ce même rôle.

| Question | Réponse proposée |
|----------|------------------|
| Pourquoi un nom ou un @Instagram ? | Sans l'un des deux, on ne sait pas de qui on parle. L'un des deux suffit. |
| Pourquoi la ville ? | Elle évite de confondre deux personnes du même nom. |
| Pourquoi un texte libre ? | Il explique la note. C'est aussi la plus grande source de risque. Il est facultatif et limité à 1000 caractères. |
| Pourquoi ne pas demander l'accord de la personne avant ? | [À REMPLIR PAR LOUIS : ta réponse, en une ou deux phrases. C'est la première question que posera l'avocat.] |
| Peut-on faire avec moins ? | Déjà retirés : photos, vie privée, note globale, classement des pires, fil public. Autre option, prête dans le code : n'afficher que les fiches récupérées (`src/lib/reglages.ts`, iOS seulement aujourd'hui). |

**L'intérêt sérieux et légitime, rôle par rôle** (Code civil, art. 37 ; Loi 25, art. 4 à 6, à valider par l'avocat) :

| Rôle | Intérêt | Solidité, à notre avis |
|------|---------|------------------------|
| Proprio | On s'engage pour un bail et un milieu de vie | La plus forte |
| Prestataire | On paie un service, la personne exerce une activité économique | Forte |
| Vendeur(se), acheteur(se) | On échange de l'argent avec un inconnu | Moyenne |
| Coloc | On partage un logement et un loyer, mais avec un simple particulier | Moyenne à fragile |
| Coéquipier(ère) | On partage un travail, sans argent en jeu le plus souvent | La plus fragile |

## 6. Ce qui protège déjà les personnes

| Principe | Mesure | Preuve dans le dépôt |
|----------|--------|----------------------|
| Accès limité | Sans compte, seules les fiches récupérées se lisent. La règle est dans la base. | `20261218110000_v3.sql`, `20261219110000_v4_relecture.sql` |
| Confidentialité par défaut (art. 9.1) | Top désactivé par défaut | `20261218130000_v3_juridique.sql` |
| Collecte limitée | Rôle obligatoire, liste fermée de six | `20261219100000_v4_roles.sql` |
| Contenu | Filtre d'insultes, d'accusations de crime, de téléphones et d'adresses ; avertissement sur les sujets interdits | `20261217100002_coeur_v2.sql`, `20261218160000_v3_relecture.sql`, `src/lib/sujets.ts` |
| Temps de recul | Avis à 2 ★ ou moins caché 24 h | `20261218110000_v3.sql` |
| Contrôle par la personne notée | Récupérer, répondre, contester, retirer | `src/app/fiche/[id].tsx` |
| Voie sans compte | Formulaire `/retrait`, et courriel de contact | `20261223100000_v6_droits_personnes.sql` ; **le courriel n'existe pas encore** |
| Transparence | Charte, conditions, politique, page de suppression | `src/lib/textes.ts` |
| Destruction | Purge quotidienne | `20261218140000_v3_moderation.sql` |
| Moteurs de recherche | `noindex` sur tout le site | `vercel.json` |

## 7. Les risques

Gravité et probabilité vont de 1 (faible) à 3 (élevée). Ce sont **nos propositions** : corrige-les si tu n'es pas d'accord.

| # | Risque | G | P | Déjà en place | Ce qui reste à faire | Ta décision |
|---|--------|:-:|:-:|---------------|----------------------|-------------|
| 1 | Une personne ignore qu'elle a une fiche et ne peut donc pas se défendre | 3 | 3 | Fiche lisible seulement par les membres, hors de tout fil ; retrait sur demande | Demander à l'avocat si et comment il faut l'informer | [À REMPLIR] |
| 2 | Avis faux, diffamatoire ou écrit par vengeance | 3 | 2 | Signature, filtre, 24 h, 2 rôles au plus, contestation, masquage à 3 signalements | Tenir la file chaque jour | [À REMPLIR] |
| 3 | Renseignement sensible dans le texte (santé, vie intime, origine) | 3 | 2 | Charte, avertissement avant publication, retrait prioritaire | Rien ne bloque l'envoi : la modération doit suivre | [À REMPLIR] |
| 4 | Erreur sur la personne (même nom, mauvais @) | 3 | 2 | Ville demandée, lien nom-@ vérifié à la main | Vérifier avec soin ; retirer dans le doute | [À REMPLIR] |
| 5 | Fuite de la base ou compte admin volé | 3 | 1 | Règles d'accès dans la base, secrets hors du dépôt | Double authentification sur Supabase, GitHub, Vercel et la boîte de contact ; voir le pôle Sécurité | [À REMPLIR] |
| 6 | Un auteur est reconnu et subit des représailles | 3 | 2 | Pseudo ; signalements visibles de l'administration seulement | Conseiller un pseudo sans son vrai nom ; expulser en cas de menace | [À REMPLIR] |
| 7 | Copie automatique des fiches par un membre | 2 | 2 | Compte exigé, recherche à 3 caractères dans l'appli, interdit par les conditions | Confirmer les courriels ; limiter le débit côté base (pôle Sécurité) | [À REMPLIR] |
| 8 | Fiche ou compte d'une personne mineure | 3 | 2 | Deux déclarations, motif « Personne mineure » | Traiter en 24 h ; pas de lancement dans les cégeps | [À REMPLIR] |
| 9 | Accès par les autorités américaines | 2 | 1 | Peu de données d'identité, dit dans la politique | Section 9 ci-dessous | [À REMPLIR] |
| 10 | Trois personnes s'entendent pour masquer un avis honnête | 2 | 2 | La modération relit et rétablit | Relire vite ; art. 12.1 à vérifier avec l'avocat | [À REMPLIR] |
| 11 | Données gardées sans fin : courriel et pseudo d'un compte expulsé, @ d'une fiche retirée | 2 | 2 | Accès réservé à l'administration, dit dans la politique | Demander à l'avocat si « sans limite » est acceptable | [À REMPLIR] |
| 12 | Le texte d'un auteur qui a supprimé son avis ou son compte reste dans un signalement « Danger » | 2 | 2 | Seulement si le « Danger » n'est pas encore traité ; lisible par l'administration seule ; dit dans la politique | Appliquer les durées décidées (`20261222112000_v5_durees.sql`, voir plus bas) | [À REMPLIR] |
| 13 | L'archive garde 1 an l'identifiant des auteurs, même après la suppression de leur compte | 2 | 1 | Administration seulement ; effacement automatique ; dit dans la politique et sur « Supprimer ton compte » | Demander à l'avocat si c'est justifié (voir plus bas) | [À REMPLIR] |
| 14 | Une demande par courriel reste sans réponse | 3 | 2 | Délais écrits : 30 jours, par écrit | Créer la boîte, la lire chaque jour, prévoir un remplaçant | [À REMPLIR] |

### Le risque 12 en détail : effacement ou sécurité ?

**Notre avis : défendable, avec les durées ci-dessous.** À faire confirmer par l'avocat.
- **Pour** : le but est précis (protéger quelqu'un), seul un « Danger » non traité est visé, l'accès est réservé à
  l'administration, et la personne en est informée. À notre compréhension, l'art. 23 demande de détruire un
  renseignement quand son but est atteint : tant que le danger n'a pas été examiné, il ne l'est pas.
- **Contre** : sans limite, un « Danger » jamais traité resterait pour toujours. Et une fois le danger examiné, garder 12 mois le texte
  de quelqu'un qui est parti est difficile à justifier.
- **Utilisée pour ce but** : l'écran Modération montre la copie quand l'avis a changé ou disparu.
- **Décidé le 2026-12-22** (migration `20261222112000_v5_durees.sql`, appliquée le 2026-12-22 selon Louis, non contrôlé) : la copie de l'avis est effacée
  90 jours après le traitement, et la ligne du signalement après 12 mois ; un signalement jamais traité est effacé
  12 mois après son envoi ; l'identifiant de l'auteur est retiré de la copie quand son compte est supprimé. Ces durées
  sont notre choix, aucune loi ne les fixe à notre connaissance.
- **Risque qui reste** : un « Danger » oublié serait effacé sans avoir été lu. Le guide de modération demande de le
  traiter en 24 h ; l'écran Modération avertit après 11 mois, mais seulement si on l'ouvre.

### Le risque 13 en détail : les identifiants dans l'archive

**Choix du Pilotage, 2026-12-22** : les garder 1 an, pour une éventuelle action en justice. **Notre avis : défendable**, à
faire confirmer par l'avocat.
- **Pour** : la durée correspond au délai d'un an pour agir en diffamation (C.c.Q. art. 2929, à vérifier). L'accès est
  réservé à l'administration, l'effacement est automatique et la personne est prévenue.
- **Contre, pour l'auteur** : une fois le compte supprimé, l'identifiant ne mène plus à un courriel. Il sert surtout à
  relier plusieurs avis d'un même auteur. Son utilité en justice est donc réelle, mais limitée.
- **Contre, pour la personne qui a signalé** : c'est le point le plus faible. Le motif et le détail du signalement
  suffisent en général à expliquer un retrait, et cette personne a souvent besoin de protection.
- **Aussi visés** : les auteurs d'avis corrects, quand toute la fiche est retirée.
- **Corrigé dans la v6** (`20261223100000_v6_droits_personnes.sql`) : l'identifiant de la personne qui a signalé est retiré de
  l'archive dès qu'elle supprime son compte. Ce qu'elle a écrit reste.

## 8. Conservation et destruction

| Renseignement | Durée | Automatique ? |
|---------------|-------|:-------------:|
| Compte et avis | Jusqu'à la suppression du compte | Oui, à la demande |
| Retraits de la modération et avis d'un compte expulsé, avec l'identifiant des auteurs et du titulaire de la fiche | 1 an, même si leur compte est supprimé | Oui, chaque jour |
| Signalements traités | 12 mois après le traitement | Oui, chaque jour |
| Copie de l'avis signalé | 90 jours après le traitement (1 an dans l'archive si l'avis est retiré) | Oui, chaque jour |
| Signalements jamais traités, « Danger » compris | 12 mois après l'envoi | Oui, chaque jour |
| Nombre d'actions récentes | Environ 2 jours | Oui, chaque jour |
| Trace d'un avis masqué que son auteur supprime (compte et fiche) | 30 jours, ou jusqu'à la suppression du compte | Oui, chaque jour |
| Demandes de retrait | 12 mois après le traitement, 24 mois après l'envoi si jamais traitées | Oui, chaque jour |
| Empreinte de l'adresse IP d'une demande | 2 jours au plus | Oui, chaque jour |
| Demandes de récupération et liens proposés | Tant que le compte et la fiche existent | Avec eux |
| Courriel banni, pseudo d'un compte expulsé, @ d'une fiche retirée | Sans limite | **Non** |
| Journal de modération tenu à la main | 1 an (`moderation.md`) | **Non, à faire toi-même** |
| Registre des incidents | 5 ans au moins (à vérifier, annexe A) | **Non** |
| Sauvegardes et journaux de Supabase | [À REMPLIR PAR LOUIS : selon ton forfait] | Par Supabase |

## 9. Communication hors du Québec (art. 17)

L'article demande de tenir compte de quatre points, puis de conclure que la protection est adéquate.

| Point | Analyse proposée |
|-------|------------------|
| Sensibilité | Moyenne à élevée : réputation de personnes qui n'ont pas consenti, signalements parfois graves |
| But | Héberger l'appli. Le fournisseur ne s'en sert pas pour lui-même : [À REMPLIR PAR LOUIS : confirmer dans le DPA] |
| Mesures, y compris par contrat | HTTPS, règles d'accès dans la base, DPA. Chiffrement au repos, sous-traitants, avis en cas d'incident : [À REMPLIR PAR LOUIS : relever les clauses du DPA] |
| Régime juridique du lieu | États-Unis, [À REMPLIR PAR LOUIS : État de la région]. À faire évaluer par l'avocat : nous n'avons pas analysé le droit américain. |

**Solution de rechange à examiner** : Supabase propose-t-il une région au Canada ? [À REMPLIR PAR LOUIS : à
vérifier dans le tableau de bord, avec l'effort de migration]. Une région canadienne hors du Québec resterait « hors
du Québec », mais réglerait la question du droit américain en partie seulement, car le fournisseur serait le même.

**Entente écrite** : [À REMPLIR PAR LOUIS : DPA de Supabase accepté le…, copie rangée où].

## 10. Droits des personnes

| Droit | Comment | Délai annoncé |
|-------|---------|---------------|
| Accès et copie | « Télécharger mes données » dans Réglages ; le reste par courriel (`moderation.md`, 4.4) | 30 jours |
| Correction | Ses avis dans l'appli ; le reste par courriel | 30 jours |
| Retrait d'une fiche | Dans l'appli une fois récupérée, ou par le formulaire `/retrait`, sans compte | 30 jours au plus, 7 visés |
| Retrait du consentement | Supprimer son compte | Immédiat |
| Contestation d'un avis | Dans l'appli | 72 h en général |
| Plainte | Courriel, puis Commission d'accès à l'information | 30 jours |

## 11. Conclusion

À cocher par Louis, après l'avis de l'avocat :

- [ ] Les renseignements recevraient une protection adéquate. L'appli peut ouvrir.
- [ ] L'appli peut ouvrir **à ces conditions** : [À REMPLIR PAR LOUIS].
- [ ] L'appli n'ouvre pas dans cet état.

**Notre recommandation aujourd'hui : ne pas ouvrir encore.** Il manque l'avis de l'avocat sur le risque 1, le DPA,
le courriel de contact et la confirmation des courriels à l'inscription.

Signé par : [À REMPLIR PAR LOUIS : nom, titre]. Date : [À REMPLIR PAR LOUIS].
Prochaine révision : [À REMPLIR PAR LOUIS : par exemple avant l'ouverture sur Android].

## Annexe A. Statut des textes cités

Le 2026-12-22, LégisQuébec et le site de la Commission étaient inaccessibles depuis notre environnement.

| Texte | Statut |
|-------|--------|
| Loi 25 (c. P-39.1), art. 1, 3.1, 3.2, 3.3, 3.5, 3.8, 6, 8, 8.2, 9.1, 12, 14, 17, 23, 27, 28, 28.1, 32, 90.12, 91 | Cités par les documents du 18 et du 19 décembre, qui disent les avoir lus sur LégisQuébec (à jour au 15 octobre 2026). Pas relus depuis. |
| Loi 25, art. 17 : les quatre points | Confirmés le 22 décembre par un extrait du guide de la Commission trouvé en recherche |
| Loi 25, art. 12.1 (décision automatisée) | Vu en extrait de recherche seulement : **à vérifier** |
| Loi 25, art. 4, 5, 3.4, 3.6 et 3.7 | **À vérifier** |
| Règlement sur les incidents de confidentialité (A-2.1, r. 3.1), art. 7 et 8 | Vus en extrait de recherche seulement : **à vérifier** |
| Code civil, art. 35 à 37, 40, 1525, 2929 ; Loi sur le cadre juridique des technologies de l'information, art. 22 | Cités par les documents du 18 et du 19 décembre. Pas relus depuis. |

Où vérifier : [Loi 25](https://www.legisquebec.gouv.qc.ca/fr/document/lc/P-39.1),
[règlement sur les incidents](https://www.legisquebec.gouv.qc.ca/fr/document/rc/A-2.1,%20r.%203.1),
[guide EFVP de la Commission](https://www.cai.gouv.qc.ca/uploads/pdfs/CAI_GU_EFVP.pdf). Ce guide mentionne aussi un
modèle de rapport : compare-le à ce brouillon avant de signer.
