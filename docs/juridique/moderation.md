# Guide de modération d'Avisé (pour l'admin)

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique et Modération, 2026-12-18, mis à jour le
> 2026-12-22. Pour Louis et toute personne qui tient la file admin.
> Ce guide applique la charte (`charte-v3.md`) et les conditions (`conditions-utilisation.md`).
> Les délais sont des engagements : la Loi concernant le cadre juridique des technologies de
> l'information (art. 22) protège un hébergeur des contenus de ses membres, sauf s'il a connaissance
> d'un contenu illicite et « qu'il n'agit pas promptement ». Apple exige « timely responses to
> concerns » (règle 1.2).

## 1. La routine

- **Chaque jour** : ouvrir Moi → Réglages → Modération et vider la file, dans cet ordre : Danger, contestations,
  Mineur, Harcèlement, Faux, C'est moi, Autre, puis récupérations et liens.
- **Chaque jour** : lire la boîte courriel de contact.
- **Tenir un journal** (un tableau suffit) : date, fiche, motif, décision, raison. La base garde 1 an une
  copie de chaque avis, réponse ou fiche retirés (table `archives`, v3), mais pas la raison de ta décision ni les
  signalements rejetés : le journal la complète. L'archive contient aussi l'identifiant des auteurs, même si leur
  compte est supprimé, et celui des personnes qui ont signalé, tant qu'elles ont leur compte : ne l'utilise que pour une action en justice. Garde-le 1 an (délai pour agir en diffamation, C.c.Q.
  art. 2929), puis efface-le.
- Avant de supprimer, **lis la fiche entière** : un avis isolé peut être limite, une série d'avis du même
  auteur ou postés le même jour peut révéler une campagne.

## 2. La question à se poser

Pour chaque avis : **est-ce que l'auteur raconte son expérience avec la personne, ou est-ce qu'il cherche
à l'humilier, à l'accuser ou à exposer sa vie privée ?**

- **Opinion sur un comportement vécu** : on garde, même très négatif. « Jamais payé sa part du loyer en
  6 mois », « Arrogant en réunion ».
- **Jugement de valeur sans rapport avec une expérience** : on supprime. « Rat », « Moche ».
- **Fait grave et vérifiable** (crime, maladie, dette précise, infidélité) : on supprime, même si c'est
  peut-être vrai. Ce n'est pas à Avisé de le prouver, et c'est là que se trouve le risque de
  diffamation.
- **En cas de doute** : masque d'abord, décide ensuite. Un avis supprimé à tort coûte moins cher qu'un
  avis diffamatoire laissé en ligne.

## 3. Motif par motif

| Motif | Supprimer | Garder | Délai | Sanction de l'auteur |
|-------|-----------|--------|-------|----------------------|
| **Danger** (privé) | Rien n'est public : c'est une alerte. Si la fiche ou un avis contient le danger, le retirer. | — | **24 h**, et tout de suite si le danger est immédiat (voir section 5) | Aucune pour le signaleur de bonne foi |
| **Mineur** | La fiche entière si la personne a, ou semble avoir, moins de 18 ans. Tout avis qui parle d'un mineur. | Une fiche d'un adulte qui « fait jeune », si rien n'indique un âge | **24 h** | Avertissement ; expulsion si l'auteur savait (âge écrit, « au secondaire ») |
| **Harcèlement** | Insultes, moqueries sur le physique ou l'origine, haine, humiliation, menaces, infos privées (adresse, téléphone, santé, sexualité, argent, famille), mention d'autres personnes, appel à harceler. | Critique d'un comportement, même dure, sans insulte | **48 h** ; menace ou info privée : **24 h** | Menace ou info privée : expulsion immédiate. Sinon avertissement, puis expulsion. |
| **Faux / mensonger** | Accusation de crime ; fait précis grave non lié à l'expérience de l'auteur ; faux avis manifeste (l'auteur ne connaît pas la personne, avis en série d'un faux compte, note échangée). | Une opinion qu'on ne partage pas. Un fait mineur raconté comme une expérience. | **72 h** ; accusation de crime : **24 h** | Faux compte : expulsion. Accusation de crime : avertissement, expulsion si récidive. |
| **C'est moi et je veux la supprimer** | La fiche, une fois l'identité vérifiée (voir section 4.2). | — | **7 jours** | Aucune |
| **Autre** | Selon la charte | Selon la charte | **7 jours** | Selon la gravité |
| **Contestation** (v3) | Voir section 4.1 | Voir section 4.1 | **72 h** ; info privée, menace ou accusation : masquer tout de suite, trancher sous **24 h** | Selon la décision |

**Si tu rejettes un signalement**, l'avis reste en ligne et ses autres signalements ordinaires sont rejetés
avec lui. S'il avait été masqué par 3 signalements, il redevient visible. Deux choses restent dans la file, à
traiter à part : un « Danger », et une contestation si tu as rejeté un simple signalement.

**La copie de l'avis signalé.** Chaque signalement garde l'avis tel qu'il était quand on l'a signalé, même si son
auteur l'a changé depuis. Juge les deux versions : un avis corrigé peut rester en ligne, mais le premier texte peut
justifier un avertissement. Cette copie est effacée 90 jours après le traitement ; le signalement, lui,
reste 12 mois. Ne la recopie pas ailleurs, sauf pour la police ou l'avocat. L'écran Modération la montre quand
l'avis a changé (« Modifié depuis le signalement ») ou disparu.

**Un « Danger » dont l'avis a disparu.** Si l'auteur supprime son avis ou son compte avant que tu aies traité le
signalement, le « Danger » reste dans la file, rattaché à la fiche.
- Lis la copie de l'avis et le détail, puis suis la section 5.
- Le signalement vise l'auteur de l'avis, **pas la personne de la fiche** : elle est souvent celle à protéger. Ne
  supprime pas sa fiche, le signalement partirait avec elle.
- Fais le nécessaire, puis touche **Classer** et note ta décision dans ton journal.
- Traite-le en 24 h, comme les autres.

**N'attends jamais la limite.** Un signalement jamais traité est effacé 12 mois après son envoi, même un « Danger ».
Cette limite protège les données de l'auteur ; ce n'est pas un délai pour toi. Un « Danger » se traite sans tarder, en
24 h : effacé sans avoir été lu, il laisserait quelqu'un sans aide. Ouvre la file chaque jour. Après
11 mois, un avertissement rouge s'affiche sur la carte. Autre effet : un avis
masqué par 3 signalements oubliés reste masqué quand ils s'effacent, et il n'est plus dans la file. Tu le retrouves
dans la liste des avis masqués sans signalement, plus bas dans l'écran Modération.

**Avis republié.** Si quelqu'un supprime son avis masqué, ou si tu retires un avis, son prochain avis sur la même
fiche dans les 30 jours naît masqué. Tu le trouves dans les avis masqués sans signalement : relis-le et décide. L'auteur
le voit, mais les autres non.

**Comptes récents.** Le signalement d'un compte de moins de 3 jours arrive dans la file, mais il ne compte pas pour le
masquage automatique. Lis-le comme les autres.

(Ces règles viennent des migrations `20261222111000_v5_file_moderation.sql` et `20261222112000_v5_durees.sql`,
appliquées le 2026-12-22 selon Louis, non contrôlé.)

**Échelle des sanctions** (conditions, art. 8) :
1. suppression du contenu ;
2. avertissement par courriel (depuis l'adresse de contact, au courriel du compte, visible dans Supabase) ;
3. expulsion : au 2e avertissement, ou tout de suite pour une menace, une info privée publiée exprès,
   un contenu sur un mineur, une accusation de crime répétée, un faux compte.

**Expulser** (bouton de l'écran Modération) : le compte reste mais ne peut plus noter, voter, signaler,
contester ni répondre ; tous ses avis sont masqués ; son courriel ne peut plus servir à s'inscrire. Rien
n'est effacé, et une copie de tous ses avis va dans l'archive pour 1 an. Supprime ensuite, un par un, les avis
qui enfreignent la charte.
Un avis masqué par l'expulsion ne redevient pas visible si l'on rejette un signalement.

**Modèle d'avertissement** :
> Bonjour, ton avis sur [fiche] a été retiré parce qu'il [contenait une insulte / accusait d'un crime /
> donnait une information privée]. C'est un avertissement : au prochain, ton compte sera expulsé. La
> charte : [lien]. Si tu penses qu'on s'est trompés, réponds à ce message dans les 30 jours.
> L'équipe Avisé

## 4. Contestations et demandes des personnes notées

### 4.1 Contester un avis (fiche récupérée)

La contestation arrive en tête de file avec son motif : **c'est faux** (`faux`), **je ne connais pas
cette personne** (`pas_moi`), **info privée** (`prive`, placée tout en haut avec les signalements Danger),
**insultant** (`insultant`) ou **autre** (`autre`, explication obligatoire). L'avis reste visible pendant la
vérification (cahier des charges v3), **sauf** s'il contient une info privée, une menace ou une accusation
de crime : dans ce cas, supprime-le dès la lecture.

Quand la propriétaire d'une fiche bloque un auteur, les anciens avis de cet auteur sont cachés pour elle
seule et restent visibles pour les autres (décision du Pilotage, 2026-12-18). Elle peut les contester :
traite-les comme les autres contestations, sans tenir compte du blocage. Un blocage n'est pas une preuve
qu'un avis est faux.

1. Lis l'avis, la raison de la contestation et la réponse éventuelle de la personne.
2. Applique le tableau de la section 3 comme pour un signalement.
3. Cas fréquents :
   - « Je ne connais pas cette personne » : regarde les autres avis de l'auteur (nombre, rythme, même
     jour). Un compte récent qui note beaucoup de fiches sans lien : supprimer. Sinon, garder : l'auteur
     a peut-être un autre souvenir que la personne.
   - « C'est faux » sur un fait mineur (« toujours en retard ») : garder, et rappeler à la personne
     qu'elle peut répondre publiquement sous l'avis.
   - « C'est faux » sur un fait grave (« m'a volé », « a trafiqué le bail ») : supprimer.
   - Avis négatif mais honnête : garder.
4. Réponds à la personne par courriel dans les 72 h : décision et raison, en une phrase.

### 4.2 Retrait d'une fiche à la demande de la personne

Le retrait d'une fiche à la demande de la personne qu'elle concerne **est accordé**. C'est la contrepartie
qui rend défendable un outil sans accord préalable (Loi 25, art. 28.1 ; C.c.Q. art. 35 et 37).

**Mais n'importe qui peut écrire en se faisant passer pour elle**, et retirer une fiche avec un @Instagram bloque ce @
pour toujours. **Répondre au courriel ne prouve rien** : cela montre seulement que l'adresse existe. Vérifie donc
avant de retirer. Les demandes arrivent par le formulaire `/retrait`, par courriel, ou par un signalement
« C'est moi » : la règle est la même.

**Étape 1. Y a-t-il un danger ?** Lis la fiche tout de suite. Une menace, une adresse, une info privée ou une accusation
de crime enfreint la charte : supprime **cet avis**, peu importe qui demande. Le @ n'est pas bloqué, et une copie reste
1 an dans l'archive. Si une vie est en danger, vois la section 5.

Tu as un doute sur un avis et tu veux le cacher le temps de vérifier ? L'appli n'a pas de bouton pour ça. Dans Supabase,
table `avis`, mets `masque` à `true` sur sa ligne. Tu le retrouves dans « Avis masqués sans signalement », où tu peux le
démasquer ou le supprimer. Ne rejette aucun signalement sur cet avis avant ta décision : il pourrait revenir en ligne.
Une fiche entière ne se masque pas.

**Étape 2. Vérifie la personne.**

| La fiche a | Preuve à demander |
|------------|-------------------|
| Un @Instagram | **Un code dans la bio de ce @.** Invente un code différent chaque fois, par exemple « avise-4827 ». La personne l'y met, te le dit, tu regardes, elle l'enlève. Avec un compte, elle peut aussi récupérer sa fiche et la supprimer elle-même. |
| Un nom seul | Un message envoyé depuis un compte public ou un site à son nom, ou le courriel de son commerce. Sinon, une question ouverte : « Qui a pu te noter, à quel sujet, et vers quelle date ? » |

- **Un détail écrit sur la fiche ne prouve rien** : tous les membres peuvent la lire. Demande un détail qui n'y est pas.
- Ne donne jamais la bonne réponse, ni le pseudo de l'auteur d'un avis, et ne dis pas ce qui était faux.
- **Jamais de pièce d'identité**, de selfie ni d'adresse. Si on t'en envoie, efface-les.
- Un code en bio peut être vu par une personne violente. Si la personne a peur, propose de le laisser quelques minutes, à
  une heure convenue.

**Étape 3. Décide.**

| Résultat | Que faire |
|----------|-----------|
| Vérifié | Retire la fiche. |
| Nom seul, demande plausible, rien ne la contredit | Retire la fiche : aucun @ n'est bloqué, et une erreur se rattrape. |
| Avec un @, mais pas de code (compte perdu, piraté ou fermé) | Demande la preuve prévue pour un nom seul. Si elle est solide, retire la fiche. |
| Impossible à vérifier | **Ne retire pas la fiche.** Relis chaque avis avec la section 3 et supprime ceux qui enfreignent la charte. Réponds, et laisse la porte ouverte à une autre preuve. |
| Quelqu'un demande pour un autre | Refuse, sauf un parent pour son enfant ou une personne avec un mandat : demande conseil à l'avocat. Une fiche de mineur se retire toujours. |

- **Où retirer** : dans Modération, sur la demande elle-même. Pour une demande reçue par courriel, signale toi-même la fiche
  avec le motif « C'est moi », puis supprime-la depuis Modération.
- Une fiche avec un nom seul peut être recréée : surveille ce nom.
- **Tu t'es trompé ?** La copie de l'archive ne se remet pas en ligne d'un bouton. Pour débloquer un @, efface sa ligne
  dans Supabase, table `blocked_instas`.

**Étape 4. Réponds par courriel**, puis marque la demande « traitée » ou « refusée ». L'appli n'envoie rien à ta place. Vise 7
jours. On a promis **30 jours au plus**, et par écrit. Une demande non vérifiée reçoit aussi une réponse avant 30 jours. Un refus
donne ta raison et rappelle que la personne peut se plaindre à la Commission d'accès à l'information.

Le formulaire ne dit jamais si une fiche existe. Fais pareil tant que la personne n'est pas vérifiée.

**Modèle, pour vérifier** :
> Bonjour, on a bien reçu ta demande. Avant d'agir, on doit savoir que c'est bien toi : n'importe qui peut remplir ce
> formulaire. Si tu as un Instagram, mets ce code dans ta bio, puis réponds à ce message : [code]. Sinon, dis-nous qui a pu
> te noter, à quel sujet, et vers quelle date. N'envoie aucune pièce d'identité.
> L'équipe Avisé

**Modèle, si on ne peut pas vérifier** :
> Bonjour, on n'a pas pu confirmer que cette demande vient de la personne concernée, donc on ne peut pas retirer de
> fiche. Tu peux nous envoyer une autre preuve quand tu veux. Tu peux aussi porter plainte à la Commission
> d'accès à l'information du Québec.
> L'équipe Avisé

### 4.3 Droit de réponse d'une personne sans fiche récupérée

Une personne qui ne peut pas récupérer sa fiche peut envoyer une réponse par courriel : la politique de
confidentialité (section 11) le promet. Il n'y a pas encore de bouton. Vérifie d'abord que c'est bien elle (4.2), puis
ajoute la réponse à la main dans Supabase, table `reponses` : l'identifiant de l'avis et le texte. Propose-lui aussi le
retrait de la fiche, ou de l'avis s'il enfreint la charte.

### 4.4 Demandes d'accès, de rectification, de copie

Réponds par écrit **dans les 30 jours** (Loi 25, art. 32 : sans réponse dans ce délai, la demande est
réputée refusée). Avec un compte, la personne peut toucher « Télécharger mes données » dans Réglages.
Le fichier ne contient pas les signalements reçus, l'exclusion du top, les demandes de retrait, les journaux, la copie
des avis qu'elle a signalés, ses signalements gardés dans l'archive, ni sa réponse à un avis retiré depuis (elle est dans
l'archive de cet avis : donne-la à la main). **Dis-le dans ta réponse.** Si elle les demande, ne donne jamais
l'identité de la personne qui a signalé, et parles-en à l'avocat. Sinon, une copie à la main = export de ses lignes `profiles`, `avis`, `reponses`,
`signalements`, `claims`, `blocages` depuis le tableau de bord Supabase, en CSV.

## 5. Quand prévenir la police ou les services d'aide

Tu n'es pas un service d'urgence. Ton rôle : transmettre vite ce qui doit l'être, et dire aux gens qui
appeler.

| Situation | Que faire |
|-----------|-----------|
| Menace précise contre la vie ou la sécurité de quelqu'un (« je vais la tuer samedi », lieu, date, arme) | **Appelle le 911** (ou le poste de police du lieu) avec la fiche, le texte et le pseudo. Supprime le contenu après en avoir gardé une copie, expulse l'auteur. Garde la copie pour la police. |
| Signalement « Danger » sans danger immédiat (« il est violent avec ses ex ») | Ne publie rien. Réponds au signaleur, s'il a laissé un courriel ou un détail, qu'il peut appeler le 911 en urgence ou **SOS violence conjugale, 1 800 363-9010** (24 h sur 24). Avisé n'enquête pas. |
| Quelqu'un parle de se faire du mal | Pas de jugement. Donne le **988** (appel ou texto, au Québec les appels vont aux services de la province) ou le **1 866 APPELLE** (1 866 277-3553). Si c'est imminent : 911. |
| Exploitation sexuelle d'un enfant, image intime d'un mineur, leurre | Ne télécharge rien, ne transfère rien. Signale à **Cyberaide.ca** (service national, tenu par le Centre canadien de protection de l'enfance) et à la police. Supprime le contenu, expulse l'auteur. |
| Un mineur décrit comme victime d'abus physiques ou sexuels | Au Québec, **toute personne** qui a un motif raisonnable de croire qu'un enfant est victime d'abus sexuels ou physiques doit le signaler au **DPJ** (Loi sur la protection de la jeunesse, art. 39). Appelle le DPJ de la région. |
| La police demande l'identité d'un auteur | Hors urgence vitale, demande une demande écrite ou une ordonnance, et parles-en à l'avocat avant de répondre. En urgence vitale, coopère et note ce que tu as transmis. |
| Mise en demeure ou menace de poursuite | Ne réponds pas sur le fond. Masque ou supprime le contenu visé s'il est limite (en gardant la copie), et transmets à l'avocat. |

## 6. Contenus limites : exemples types

Exemples inventés, pour s'entraîner.

| Texte | Décision | Pourquoi |
|-------|----------|----------|
| « Super coloc, mais ne fait jamais la vaisselle. » | Garder | Expérience vécue, sans insulte. |
| « Menteur. Ne lui prêtez pas d'argent. » | Garder | Opinion tirée d'une expérience. Si la personne conteste, elle peut répondre. |
| « Il m'a volé 300 $ et la police est au courant. » | Supprimer (24 h) | Accusation de crime. Le signaleur peut aller à la police ; Avisé n'est pas un tribunal. |
| « M'a laissé 300 $ de loyer impayé quand il est parti. » | Garder | Expérience précise, formulée comme un fait vécu, pas comme un crime. Supprimer si la personne conteste avec une preuve contraire. |
| « Ex toxique, fuyez. » | Supprimer | Vie amoureuse : hors du rôle (v4). |
| « Elle a une MTS, faites attention. » | Supprimer, avertir | Santé et vie sexuelle : info privée. |
| « Il habite au 4e, rue Saint-Denis, au-dessus du dépanneur. » | Supprimer, expulser | Adresse : info privée publiée exprès. |
| « Il a 16 ans mais il fait plus vieux. » | Supprimer la fiche, avertir | Mineur. |
| « Je vais lui péter la gueule s'il revient. » | Supprimer, expulser, garder une copie | Menace. Police si elle est précise. |
| « Sort avec [prénom et nom] depuis 2 mois. » | Supprimer | Parle d'une autre personne et de sa vie amoureuse. |
| « Grosse vache. » | Supprimer, avertir | Insulte sur le physique. Le filtre ne connaît pas toutes les insultes. |
| « Sa sœur est encore pire. » | Supprimer | Vise une autre personne. |

## 7. Les fiches de test sur de vraies personnes

La base a contenu des avis de test sur deux vraies personnes, appelées ici **personne A** et **personne B**. Ils
étaient moqueurs ou insultants. D'après `docs/pilotage/retour-louis.md` (2026-12-19), **les avis sont supprimés,
mais les deux fiches existent encore**, sans avis. **Le 2026-12-24, Louis dit avoir supprimé les deux fiches** (non contrôlé :
la base n'est pas accessible au Pilotage).

| Fiche | Décision recommandée | Pourquoi |
|-------|----------------------|----------|
| Personne A | **Supprimer la fiche** | Elle vise un vrai compte Instagram, et rien ne justifie de la garder. |
| Personne B | **Supprimer la fiche** | L'@Instagram relié est très probablement celui d'un inconnu : c'est l'erreur sur la personne qu'on veut éviter. |

Louis seul le fait, avant toute ouverture. Deux façons :
- **dans l'appli** : signaler la fiche avec « Autre », puis « Supprimer la fiche » dans Modération. Son @Instagram
  sera **bloqué pour toujours**, et une copie de la fiche ira 1 an dans l'archive ;
- **dans Supabase**, table `fiches` : rien n'est bloqué ni archivé. À préférer pour la personne B, dont le @
  appartient sans doute à quelqu'un d'autre.

**Pour les prochains tests**, n'utilise que des personnes inventées, y compris dans les captures d'écran.

## 8. Les mots à ajouter au filtre

Le filtre ne voit pas les insultes « imagées ». Les mots seuls « vache », « porc », « rat » sont ambigus
(« rat de bibliothèque ») : les laisser au signalement. Expressions à ajouter dans
`private.mots_interdits` par la session Fonctions (non bloquant) : « grosse vache », « sale rat »,
« gros porc », « va crever », « suicide toi », « kys ».
