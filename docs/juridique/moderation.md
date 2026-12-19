# Guide de modération d'Avisé (pour l'admin)

> Pôle Juridique et Modération, 2026-12-18. Pour Louis et toute personne qui tient la file admin.
> Ce guide applique la charte (`charte-v3.md`) et les conditions (`conditions-utilisation.md`).
> Les délais sont des engagements : la Loi concernant le cadre juridique des technologies de
> l'information (art. 22) protège un hébergeur des contenus de ses membres, sauf s'il a connaissance
> d'un contenu illicite et « qu'il n'agit pas promptement ». Apple exige « timely responses to
> concerns » (règle 1.2).

## 1. La routine

- **Chaque jour** : ouvrir Moi → Espace admin et vider la file, dans cet ordre : Danger, contestations,
  Mineur, Harcèlement, Faux, C'est moi, Autre, puis récupérations et liens.
- **Chaque jour** : lire la boîte e-mail de contact.
- **Tenir un journal** (un tableau suffit) : date, fiche, motif, décision, raison. La base garde 1 an une
  copie de chaque avis ou fiche retirés (table `archives`, v3), mais pas la raison de ta décision ni les
  signalements rejetés : le journal la complète. Garde-le 1 an (délai pour agir en diffamation, C.c.Q.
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

**Si tu rejettes un signalement**, l'avis reste en ligne et ses autres signalements en attente sont
rejetés avec lui (`traiter_signalement`). S'il avait été masqué par 3 signalements, il redevient visible.

**Échelle des sanctions** (conditions, art. 8) :
1. suppression du contenu ;
2. avertissement par e-mail (depuis l'adresse de contact, à l'e-mail du compte, visible dans Supabase) ;
3. expulsion : au 2e avertissement, ou tout de suite pour une menace, une info privée publiée exprès,
   un contenu sur un mineur, un faux compte.

**Expulser** (bouton de l'Espace admin, v3) : le compte reste mais ne peut plus noter, voter, signaler,
contester ni répondre ; tous ses avis sont masqués ; son e-mail ne peut plus servir à s'inscrire. Rien
n'est effacé : supprime ensuite, un par un, les avis qui enfreignent la charte (ils iront dans l'archive).
Un avis masqué par l'expulsion ne redevient pas visible si l'on rejette un signalement.

**Modèle d'avertissement** :
> Bonjour, ton avis sur [fiche] a été retiré parce qu'il [contenait une insulte / accusait d'un crime /
> donnait une information privée]. C'est un avertissement : au prochain, ton compte sera supprimé. La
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
   - « C'est faux » sur un fait grave (« m'a volé », « m'a trompée avec ma sœur ») : supprimer.
   - Avis négatif mais honnête : garder.
4. Réponds à la personne par e-mail dans les 72 h : décision et raison, en une phrase.

### 4.2 Retrait d'une fiche à la demande de la personne

Le retrait d'une fiche à la demande de la personne qu'elle concerne **est accordé**. C'est la contrepartie
qui rend défendable un outil sans accord préalable (Loi 25, art. 28.1 ; C.c.Q. art. 35 et 37).

- **Avec Instagram** : invite la personne à récupérer sa fiche, puis à la supprimer elle-même. C'est
  plus rapide et la preuve d'identité est faite par le code dans sa bio.
- **Sans Instagram, ou sans compte** (par e-mail) : vérifie que la demande est plausible, sans exiger de
  pièce d'identité. Par exemple : écrit depuis une adresse à son nom, ou capable de citer la ville et un
  détail de la fiche. En cas de doute sérieux (quelqu'un qui veut faire disparaître la fiche d'un autre),
  demande une preuve simple : un message depuis un réseau social public à son nom.
- Pour supprimer : signale toi-même la fiche dans l'appli avec le motif « C'est moi », puis supprime-la
  depuis l'Espace admin. Une fiche avec @Instagram ne pourra plus être recréée ; une fiche avec un nom
  seul peut l'être : surveille ce nom.
- Réponds sous 7 jours.

### 4.3 Droit de réponse d'une personne sans fiche récupérée

Une personne qui ne peut pas récupérer sa fiche peut envoyer une réponse par e-mail. Tant que la fonction
« réponse publiée par l'admin » n'existe pas, propose-lui le retrait de la fiche ou le retrait de l'avis
s'il enfreint la charte.

### 4.4 Demandes d'accès, de rectification, de copie

Réponds par écrit **dans les 30 jours** (Loi 25, art. 32 : sans réponse dans ce délai, la demande est
réputée refusée). Une copie de ses données = export de ses lignes `profiles`, `avis`, `reponses`,
`signalements`, `claims`, `blocages` depuis le tableau de bord Supabase, en CSV.

## 5. Quand prévenir la police ou les services d'aide

Tu n'es pas un service d'urgence. Ton rôle : transmettre vite ce qui doit l'être, et dire aux gens qui
appeler.

| Situation | Que faire |
|-----------|-----------|
| Menace précise contre la vie ou la sécurité de quelqu'un (« je vais la tuer samedi », lieu, date, arme) | **Appelle le 911** (ou le poste de police du lieu) avec la fiche, le texte et le pseudo. Supprime le contenu après en avoir gardé une copie, expulse l'auteur. Garde la copie pour la police. |
| Signalement « Danger » sans danger immédiat (« il est violent avec ses ex ») | Ne publie rien. Réponds au signaleur, s'il a laissé un e-mail ou un détail, qu'il peut appeler le 911 en urgence ou **SOS violence conjugale, 1 800 363-9010** (24 h sur 24). Avisé n'enquête pas. |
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
| « Ex toxique, fuyez. » | Garder | Opinion, pas d'accusation précise. Limite : à supprimer si plusieurs avis semblables arrivent en même temps de comptes récents. |
| « Elle a une MTS, faites attention. » | Supprimer, avertir | Santé et vie sexuelle : info privée. |
| « Il habite au 4e, rue Saint-Denis, au-dessus du dépanneur. » | Supprimer, expulser | Adresse : info privée publiée exprès. |
| « Il a 16 ans mais il fait plus vieux. » | Supprimer la fiche, avertir | Mineur. |
| « Je vais lui péter la gueule s'il revient. » | Supprimer, expulser, garder une copie | Menace. Police si elle est précise. |
| « Sort avec Julie Tremblay depuis 2 mois. » | Supprimer | Parle d'une autre personne et de sa vie amoureuse. |
| « Grosse vache. » | Supprimer, avertir | Insulte sur le physique. Le filtre ne connaît pas toutes les insultes. |
| « Sa sœur est encore pire. » | Supprimer | Vise une autre personne. |

## 7. Les contenus de la vraie base, lus le 2026-12-18

Lecture faite avec la clé publique, comme un visiteur sans compte : **2 fiches, 2 avis, 3 comptes**
(`loxis`, `demo_alice`, `demo_bob`). Les avis masqués éventuels ne sont pas visibles par ce moyen.
**Rien n'a été supprimé.** La décision revient à Louis, depuis l'Espace admin.

| Fiche | Avis | Décision recommandée | Pourquoi |
|-------|------|----------------------|----------|
| « romane », @rorogoat (une ville, id GeoNames 3014728) | 1 ★ par `loxis` : « aime faire caca et ne pas passer de temps avec louis et victor » | **Supprimer l'avis, puis la fiche** | Moquerie sur une fonction du corps, sans rapport avec une expérience : c'est exactement « humiliate someone publicly » (Google) et « bullying » (Apple 1.2). Il nomme aussi deux autres personnes. La fiche vise un vrai compte Instagram, sans autre avis : rien ne justifie de la garder. |
| « Charles Bruneau », @charles (région Provence-Alpes-Côte d'Azur, France) | 1 ★ par `loxis` : « rat strasbourgeois » | **Supprimer l'avis, puis la fiche** | Insulte (« rat ») et moquerie sur l'origine, que le filtre n'attrape pas. De plus, @charles est très probablement le compte d'une autre personne que « Charles Bruneau » : la fiche relie un nom à l'Instagram d'un inconnu, le risque d'erreur sur la personne que le cahier des charges veut éviter. |

Les deux avis viennent du même compte, qui semble être un compte de test. Recommandation : avant toute
ouverture et toute soumission aux stores, **vider la base de tout contenu de test sur de vraies
personnes**. Si un examinateur d'Apple ou de Google voit l'un de ces avis, c'est un refus pour la règle
1.2 ou pour la politique « Bullying and Harassment ».

Pour supprimer une fiche depuis l'appli : la signaler avec le motif « Autre » ou « C'est moi », puis
« Supprimer la fiche » dans l'Espace admin. Attention : son @Instagram sera **bloqué pour toujours**. Pour
@charles, qui appartient sans doute à quelqu'un qui n'a rien à voir, c'est sans conséquence grave, mais si
tu préfères ne pas le bloquer, supprime la fiche depuis le tableau de bord Supabase (table `fiches`).

## 8. Les mots à ajouter au filtre

Le filtre ne voit pas les insultes « imagées ». Les mots seuls « vache », « porc », « rat » sont ambigus
(« rat de bibliothèque ») : les laisser au signalement. Expressions à ajouter dans
`private.mots_interdits` par la session Fonctions (non bloquant) : « grosse vache », « sale rat »,
« gros porc », « va crever », « suicide toi », « kys ».
