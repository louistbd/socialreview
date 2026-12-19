# Liste de contrôle avant publication (v3, mise à jour v4)

> Pôle Juridique et Modération, 2026-12-18, mis à jour le 2026-12-19 pour la v4 (on note un rôle, pas
> une personne) : partie B (points v4), C1, C6 (questions pour l'avocat), D et E. L'analyse complète du
> risque v4 est dans `risques-v4.md`. À cocher dans l'ordre. **[B]** = bloquant avant la
> publication concernée. Les règles citées ont été lues le 2026-12-18 sur les pages officielles (Apple
> App Review Guidelines du 16 octobre 2026, aide de la Google Play Console, LégisQuébec à jour au
> 15 octobre 2026).

## A. Ce que l'appli fait déjà (vérifié dans le code de `main`, commit 0bceeca)

- [x] Âge minimum : l'inscription exige « J'ai 18 ans ou plus », et la base la refuse sans
      (`private.handle_new_user`, migration `20261217100003_majeur.sql`).
- [x] Une fiche exige la case « la personne est majeure » (`fiches.adulte check (adulte)`).
- [x] Filtre de mots interdits, appliqué par la base aux avis, aux réponses, aux noms de fiche et aux
      pseudos : insultes en français, en québécois et en anglais, et accusations de crime
      (`private.mots_interdits`, migrations `coeur_v2` et `durcissement`).
- [x] Signalement dans l'appli de chaque avis et de chaque fiche, avec 6 motifs, dont « Danger » privé
      qui affiche le 911, le 811, le 988 et SOS violence conjugale (`SignalerBouton.tsx`).
- [x] Avis masqué automatiquement dès 3 signaleurs distincts (`private.maj_masque`).
- [x] Blocage d'un auteur : ses avis disparaissent pour moi, et il ne peut plus noter ma fiche
      (`blocages`, `private.avis_controle`).
- [x] Limite de 10 nouveaux avis par 24 h et par compte, et pas d'avis sur sa propre fiche.
- [x] Suppression du compte dans l'appli (`supprimer_mon_compte`), avec ses avis et sa fiche.
- [x] Récupération de fiche par un code dans la bio Instagram, validée par l'admin.
- [x] Une personne qui a récupéré sa fiche peut répondre à chaque avis et la supprimer pour toujours
      (`supprimer_ma_fiche` bloque l'@Instagram).
- [x] Les liens entre un nom et un @Instagram passent par l'admin (`liens`, `valider_lien`).
- [x] Les signalements ne sont lisibles que par l'admin (RLS).
- [x] Écran admin : signalements, récupérations, liens, avec une confirmation avant chaque action.
- [x] Aucune photo, aucun SDK de publicité, de statistiques ou de rapports de plantage
      (`package.json`).
- [x] Lien « Mentions légales et confidentialité » sur l'écran de connexion et dans le compte.

## B. Ce qui manque dans l'appli (à transmettre au Pilotage)

Le détail et la justification de chaque point sont dans `risques-v3.md`.

- [ ] **[B tous]** Case **« J'ai lu et j'accepte la charte et les conditions d'utilisation »** à
      l'inscription, refusée par la base si elle manque (`charte: true` du contrat). Aujourd'hui, une
      simple phrase sous le formulaire. Exigé par Google : « Requires users accept the app's terms of use
      and/or user policy before users can create or upload UGC ». *(Fonctions + Interface)*
- [ ] **[B tous]** Textes v3 intégrés : `charte-v3.md` → `charte.tsx`, `mentions-legales-v3.md` →
      `legal.tsx`, nouvel écran `conditions-utilisation.md`. *(Interface)*
- [ ] **[B tous]** **E-mail de contact visible dans l'appli** (Moi et Mentions légales). Règle Apple 1.2 :
      « Published contact information so users can easily reach you ». *(Interface, avec l'e-mail de
      Louis)*
- [ ] **[B tous]** **Fiches non récupérées illisibles sans compte, appliqué par la base (RLS)**, pas
      seulement masqué par l'interface. Aujourd'hui, la politique « lecture publique » laisse tout lire
      avec la clé publique. *(Fonctions)*
- [ ] **[B tous]** **Retirer le fil « derniers avis » de l'accueil** : `index.tsx` affiche à tout le
      monde les 30 derniers avis, sur toutes les fiches. *(Interface)*
- [ ] **[B tous]** **Délai de 24 h appliqué par la base** : un avis à 2 ★ ou moins ne doit pas être lisible
      par l'API avant `visible_le`, sauf par son auteur. *(Fonctions)*
- [ ] **[B tous]** **« Apparaître dans le top » désactivé par défaut**, proposé par une question claire à
      la récupération. Loi 25, art. 9.1 : les paramètres de confidentialité doivent assurer « par défaut
      [...] le plus haut niveau de confidentialité ». Le cahier des charges prévoit l'inverse.
      *(Fonctions + Interface)*
- [ ] **[B tous]** **Expulser un compte** depuis l'écran admin : supprime le compte et ses avis, et
      empêche de se réinscrire avec le même e-mail. Aujourd'hui, l'admin ne peut que supprimer un
      contenu. Les conditions promettent l'expulsion. *(Fonctions + Interface)*
- [ ] **[B tous]** **Contestation** : la demande arrive en tête de la file admin avec son motif. Si la
      fonction n'est pas livrée, retirer la section « Contester » des textes. *(Fonctions + Interface)*
- [ ] **[B web]** `noindex` sur tout le site sauf l'accueil public. *(Interface)*
- [ ] **[B Google]** Page web publique de suppression de compte (URL exigée dans le formulaire « Sécurité
      des données »). Peut être la page de confidentialité, section « Supprimer ton compte ». *(Interface)*
- [ ] ~~**[B iOS]** Afficher « Relation perso » au lieu de « Date » et « Ex »~~ : remplacé en v4 par les
      points ci-dessous.
- [ ] **[B tous, v4]** **Rôle obligatoire, appliqué par la base** : un avis sans rôle, ou avec un rôle
      hors des 6 de la liste, est refusé ; un seul avis par auteur, par fiche et par rôle. *(Fonctions)*
- [ ] **[B tous, v4]** **Avis sans rôle invisibles pour tous sauf l'admin, appliqué par la RLS**, pas
      seulement par l'interface. *(Fonctions)*
- [ ] **[B tous, v4]** **Plus aucune trace de la vie privée dans l'appli** : pas de libellé « date »,
      « ex », « ami », « famille », « voisin », « collègue » à l'écran, dans les filtres ou dans les
      qualités. *(Interface)*
- [ ] **[B tous, v4]** Textes v4 (`charte-v3.md`, `conditions-utilisation.md`, `mentions-legales-v3.md`)
      régénérés dans `textes.ts`. *(Interface)*
- [ ] **[v4]** Ajouter au filtre des mots qui signalent un sujet interdit (physique, religion, santé,
      vie sexuelle), en avertissement plutôt qu'en refus : la liste est dans `risques-v4.md`.
      *(Fonctions)*
- [ ] **[v4]** Libellé du motif de contestation `prive` : « Info privée ou hors du rôle ». Le code ne
      change pas. *(Interface)*
- [ ] Archive des avis et fiches retirés par la modération, gardés 1 an pour l'admin seulement
      (prescription d'un an pour l'atteinte à la réputation, C.c.Q. art. 2929). *(Fonctions)*
- [ ] Liste fermée de motifs pour « Contester ». *(Fonctions + Interface)*
- [ ] Les réponses d'un avis masqué sont encore visibles : les masquer avec lui. *(Fonctions)*
- [ ] Quand la propriétaire d'une fiche bloque quelqu'un, masquer aussi ses anciens avis sur sa fiche.
      *(Fonctions)*
- [ ] Permettre à l'admin de publier une réponse au nom d'une personne qui ne peut pas récupérer sa
      fiche (sans Instagram). *(Fonctions + Interface)*
- [ ] Effacer automatiquement les signalements traités après 12 mois. *(Fonctions)*
- [ ] Recherche : au moins 3 caractères, aucun résultat sur une recherche vide. *(Interface)*
- [ ] Mention sous chaque fiche non récupérée : « Fiche créée par un membre. C'est toi ? Récupère-la ou
      demande son retrait. » *(Interface)*

## C. Ce que Louis doit faire lui-même

Dans cet ordre :

1. - [ ] **[B tous]** **Décider du sort des 2 avis et 2 fiches de test sur de vraies personnes**
       (« romane » @rorogoat et « Charles Bruneau » @charles). Recommandation : tout supprimer avant
       d'ouvrir (voir `moderation.md`, section 7). Personne d'autre ne doit le faire à ta place.
       En v4, ces deux avis n'ont pas de rôle : ils seront masqués pour tous sauf l'admin, mais ils
       restent en base tant que tu ne les supprimes pas.
2. - [ ] **[B tous]** **Créer l'e-mail de contact** (par exemple contact@ ton domaine), le relever chaque
       jour, et le donner au Pilotage pour l'intégrer.
3. - [ ] **[B tous]** **Te désigner responsable de la protection des renseignements personnels** :
       c'est d'office la personne la plus haut placée (Loi 25, art. 3.1), donc toi. Publier ton titre et
       cet e-mail sur le site.
4. - [ ] **[B tous]** **Accepter le « Data Processing Addendum » de Supabase** (supabase.com/legal/dpa) et
       en garder une copie datée : la loi exige une **entente écrite** avant de confier des données à une
       entreprise hors du Québec (art. 17, dernier alinéa).
5. - [ ] **[B tous]** **Faire l'EFVP** (évaluation des facteurs relatifs à la vie privée) **avant
       l'ouverture**, et la garder par écrit. L'art. 17 l'exige avant toute communication hors du
       Québec, et l'art. 3.3 pour tout projet de service électronique. Elle doit couvrir : la sensibilité
       des avis sur des personnes qui n'ont pas consenti, la finalité, les mesures (RLS, chiffrement, DPA),
       le régime américain. Un avocat ou un consultant en vie privée peut t'aider à la rédiger.
6. - [ ] **[B tous]** **Consulter un avocat** (droit de la vie privée et de la diffamation au Québec)
       avec ces questions précises (version v4, 2026-12-19 ; apporte `risques-v4.md`) :
       1. **Dossier (C.c.Q. art. 37).** Une fiche limitée à six rôles (coloc, proprio, vendeur·se,
          acheteur·se, prestataire, coéquipier·ère) repose-t-elle sur un « intérêt sérieux et
          légitime » ? La réponse est-elle la même pour chaque rôle ? On pense que oui pour proprio,
          prestataire, vendeur·se et acheteur·se (on s'engage avec la personne), et que c'est plus
          fragile pour coloc et surtout coéquipier·ère.
       2. **Collecte auprès de tiers (Loi 25, art. 6).** Sans consentement, la collecte auprès d'un tiers
          exige un intérêt sérieux et légitime **et** l'une des deux conditions de l'article (dans
          l'intérêt de la personne et impossible à recueillir auprès d'elle à temps, ou nécessaire à
          l'exactitude). Un avis sur un rôle entre-t-il dans l'une d'elles ? Sinon, quelle base reste-t-il ?
       3. **Exclusion de l'art. 1, 5e alinéa.** Les sections II et III de la loi (dont l'art. 6) ne
          s'appliquent pas aux renseignements « qui concernent l'exercice par la personne concernée d'une
          fonction au sein d'une entreprise ». Un propriétaire qui loue un ou deux logements de son
          duplex exploite-t-il une « entreprise » au sens de l'art. 1525 C.c.Q. ? Et un gestionnaire
          salarié, un travailleur autonome (rôle prestataire) ? Un vendeur qui vend souvent sur
          Marketplace ?
       4. **Rôle proprio.** Risques particuliers : diffamation par un locataire en conflit, avis écrit
          pendant un dossier au Tribunal administratif du logement, avis sur un gestionnaire salarié
          plutôt que sur le propriétaire. Faut-il permettre une fiche au nom d'une société de gestion ?
          Faut-il interdire de mentionner un dossier en cours au Tribunal ?
       5. **Exception journalistique (art. 1, 4e alinéa).** « Matériel journalistique [...] à une fin
          d'information légitime du public » : peut-elle couvrir des avis de membres sur un rôle ?
       6. **Avis écrits avant la v4 sans rôle.** Les garder masqués 90 jours, lisibles par l'admin
          seulement, puis les effacer : est-ce conforme (Loi 25, art. 23 : destruction une fois la fin
          accomplie) ?
       7. **Hébergeur (LCCJTI, art. 22).** Le statut protège-t-il Avisé, et quel délai d'action est
          « prompt » après un signalement ?
       8. **Conditions d'utilisation.** Les clauses de responsabilité, de modification et de tribunal
          sont-elles valides face à la Loi sur la protection du consommateur ?
       9. **Police.** Que répondre à une demande d'identité d'un auteur ?
7. - [ ] **[B tous]** **Remplir tous les [À REMPLIR PAR LOUIS : …]** de `mentions-legales-v3.md`,
       `conditions-utilisation.md` et `fiche-store.md`.
8. - [ ] **[B tous]** **Réactiver la confirmation de l'e-mail** dans Supabase (section Authentication, réglages
       du fournisseur Email, option « Confirm email »). Sans elle, n'importe qui crée un compte jetable et lit les fiches
       non récupérées, et les règles anti-triche du top ne tiennent pas.
9. - [ ] **[B tous]** **Tenir un registre des incidents de confidentialité** (un simple tableau suffit) :
       art. 3.8.
10. - [ ] **[B tous]** **T'engager sur un rythme de modération** : ouvrir la file admin chaque jour, et
        traiter un signalement « Danger » dans les 24 h. Si tu pars, désigne quelqu'un. Apple exige
        des « timely responses to concerns ».
11. - [ ] **[B web]** **Nom de domaine et hébergement du site**, avec les pages publiques : confidentialité,
        conditions, assistance, suppression de compte.
12. - [ ] **[B stores]** **Comptes de démo** : donner un mot de passe à `demo_alice` et `demo_bob`, créer
        deux ou trois **personnes fictives** avec quelques avis, faire récupérer l'une d'elles par
        `demo_bob`.
13. - [ ] **[B Android]** **Compte Google Play Console**. Si c'est un compte personnel créé après le 13
        novembre 2023 : « a closed test [...] with a minimum of 12 testers who have been opted in
        continuously for at least 14 days » avant de pouvoir publier. Recrute 12 testeurs majeurs dès
        maintenant.
14. - [ ] **[B iOS]** **Adhésion à l'Apple Developer Program** (en ton nom ou au nom d'une entreprise).
        Vérifie à l'inscription quel nom sera affiché comme vendeur.
15. - [ ] Ajouter les numéros d'aide d'autres pays avant d'ouvrir hors du Canada.

## D. Risque de refus : analyse franche

### En v4 (2026-12-19) : le résumé

| | v3 (noter une personne) | v4 (noter un rôle) |
|---|---|---|
| Apple, version complète | refus plus de 80 % | refus **45 à 60 %** |
| Apple, version « avec accord » | refus 25 à 40 % | refus **15 à 25 %** |
| Google Play | moyen | **faible à moyen** |
| Loi 25 et Code civil (web) | élevé | **moyen**, plus faible pour proprio et prestataire |

Le détail, les sources et le raisonnement sont dans `risques-v4.md`. L'analyse v3 ci-dessous reste
pour comparaison.

### Apple : risque élevé pour la version « sans accord » (analyse v3)

Trois règles visent directement le concept :

1. **5.1.1 (viii)** : « Apps that compile personal information from any source that is not directly from
   the user or without the user's explicit consent, even public databases, are not permitted on the App
   Store ». Une fiche sur une personne qui n'a rien demandé, remplie par d'autres, est exactement ça.
   C'est la règle la plus dangereuse : elle est écrite, sans nuance, et ne dépend pas de la qualité de la
   modération.
2. **1.2** : les applis de contenus des utilisateurs « used primarily for [...] objectification of real
   people (such as "hot-or-not" voting), making physical threats, or bullying do not belong on the App
   Store and may be removed without notice ». Noter des personnes réelles avec des étoiles ressemble au
   « hot-or-not » aux yeux d'un examinateur pressé.
3. **5.1.2 (i)** : « Unless otherwise permitted by law, you may not use, transmit, or share someone's
   personal data without first obtaining their permission. »

Précédent : Apple a retiré **Tea** et **TeaOnHer** de l'App Store le 21 octobre 2025, dans tous les pays,
en citant les règles 1.2, 5.1.2 et 5.6, la modération, la vie privée et un nombre excessif de plaintes
(TechCrunch, 22 octobre 2025). Tea permettait de publier des avis sur des hommes fréquentés, sans leur accord : c'est le
cas d'usage d'Avisé avec les relations « date » et « ex ».

**Estimation** : la version complète (fiches non récupérées lisibles dans l'appli iOS) a, à mon avis,
plus de 80 % de risque d'être refusée, et reste exposée à un retrait plus tard même si elle passe une
première fois. Les bonnes mesures (filtre, 24 h, signalement, blocage, lecture réservée aux comptes,
retrait de fiche) réduisent le risque lié à la règle 1.2, pas celui de la règle 5.1.1 (viii).

**Ce qui passerait** : une **version iOS « avec accord »**, où l'appli iOS n'affiche et ne laisse noter
que des **fiches récupérées**, c'est-à-dire des personnes qui ont créé un compte, prouvé leur identité et
partagé leur lien « Note-moi ». Les données viennent alors avec le consentement de la personne. Le risque
qui reste est celui de la règle 1.2 (harcèlement), que la modération couvre. Estimation : risque de refus
modéré, de l'ordre de 25 à 40 %, surtout à cause des notes de moins de 3 ★.

### Google Play : risque moyen

Les pages lues ne contiennent pas de règle équivalente au 5.1.1 (viii) d'Apple. Les règles qui
s'appliquent :
- « User Generated Content » : conditions acceptées avant de publier, définition des contenus interdits,
  signalement et blocage dans l'appli, modération « robust, effective, and ongoing ». Avisé y répond une
  fois la partie B faite.
- Exemples de violations listés par Google : « Posts, comments, or photos within an app that are
  primarily intended to harass or single out another person for abuse, malicious attack, or ridicule »,
  « Apps that continually fail to address user complaints about objectionable content ».
- « Bullying and Harassment » : « We don't allow apps that contain or facilitate threats, harassment, or
  bullying », avec l'exemple « Posting content in order to humiliate someone publicly ».
- Retrait possible plus tard : « apps that end up being used primarily for hosting objectionable UGC, or
  that develop a reputation among users of being a place where such content thrives, will also be
  removed ».

Après le retrait d'Apple, Tea et TeaOnHer étaient encore sur Google Play (TechCrunch, 22 octobre 2025).
**Estimation** : acceptation probable si la modération est visible et que les comptes de démo ne montrent
rien de limite. Le vrai risque est un retrait après des plaintes, si la modération ne suit pas.
**Délai incompressible** : 14 jours de test fermé avec 12 testeurs si le compte est personnel et récent,
puis l'examen de l'accès en production (« seven days or less, but can occasionally take longer »).

### Web : pas de gardien, le risque est juridique

Personne ne valide une appli web. Les risques sont ceux du droit québécois : Loi 25 (art. 6, 9.1, 17),
Code civil (art. 3, 35 à 37 : réputation, vie privée, dossier), Charte des droits et libertés de la
personne (art. 4 et 5, et art. 49 : réparation et dommages punitifs en cas d'atteinte illicite et
intentionnelle). Les sanctions de la Loi 25 vont jusqu'à 50 000 $ (sanction administrative, personne
physique, art. 90.12) et de 5 000 $ à 100 000 $ (amende pénale, personne physique, art. 91). Le statut
d'hébergeur (art. 22, Loi concernant le cadre juridique des technologies de l'information) protège Avisé
des contenus de ses membres **tant qu'il agit promptement** quand il apprend qu'un contenu est illicite :
la rapidité de la modération est la première protection juridique.

## E. Ordre de lancement recommandé

### En v4

1. **Web d'abord**, aux mêmes conditions que ci-dessous (A, B, C 1 à 11, avocat et EFVP compris).
2. **Android ensuite**, version complète v4.
3. **iOS : version complète v4 d'abord, « avec accord » prête en plan B.** La v4 rend la soumission
   complète défendable. Il faut quand même garder dans le code un réglage qui limite l'appli iOS aux
   fiches récupérées, pour resoumettre en quelques jours si Apple refuse au titre de la règle
   5.1.1 (viii). Le raisonnement est dans `risques-v4.md`, section 4.

### En v3 (pour mémoire)

1. **Web d'abord, dès que A, B [B tous] [B web] et C 1 à 11 sont faits.** Lancement restreint : universités
   et amis majeurs, à Montréal. Cela donne 3 à 6 semaines d'historique de modération réel, ce que les
   examinateurs voudront voir. L'avis de l'avocat et l'EFVP sont bloquants, même pour le web : l'EFVP est
   une obligation légale avant le transfert aux États-Unis, et l'avocat est la seule protection contre le
   risque principal (art. 6 et 37).
2. **Android ensuite**, avec la version complète. Le test fermé de 14 jours sert de deuxième vague de
   lancement. Soumission en production vers la 4e semaine.
3. **iOS en dernier, en version « avec accord »** (fiches récupérées seulement), vers la 6e semaine, avec
   l'historique de modération du web et d'Android. Ne pas soumettre la version complète sur iOS : la
   règle 5.1.1 (viii) la vise mot pour mot, et chaque refus retarde la suite.

**Ma recommandation** : web, puis Android, puis iOS « avec accord ». La version complète reste sur le web
et Android. Si Louis veut absolument la version complète sur iOS, il doit d'abord obtenir l'avis écrit de
l'avocat, puis soumettre en expliquant le retrait de fiche et la lecture réservée aux comptes, en sachant
que le refus est le résultat le plus probable.
