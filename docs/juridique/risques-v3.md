# Relecture critique du cahier des charges v3 (pôle Juridique)

> **Document d'archive (v3) et brouillon de travail, pas un avis d'avocat.** L'état à jour est dans
> `liste-publication.md`, l'analyse des risques dans `risques-v4.md`.
>
> Relecture de `docs/produit/v3-cahier-des-charges.md` et de son contrat base/interface, le 2026-12-18.
> Pour chaque point : le risque, ce que je demande, à qui, et si c'est **bloquant** avant la publication.
> Règles vérifiées le même jour : App Review Guidelines d'Apple (16 octobre 2026), aide de la Google Play
> Console, LégisQuébec (à jour au 15 octobre 2026).

## Le risque de fond, que la v3 ne règle pas

Avisé recueille des renseignements sur une personne **auprès d'autres personnes, sans son consentement**,
et les rassemble sur une fiche consultable. Trois textes le visent directement :

- **Loi 25, art. 6** : on recueille les renseignements sur une personne « auprès de la personne
  concernée, à moins que celle-ci ne consente à la cueillette auprès de tiers ». Sans consentement,
  seulement si la loi l'autorise, ou avec un intérêt sérieux et légitime **et** si c'est dans l'intérêt de
  la personne ou nécessaire pour vérifier l'exactitude. Aucun des deux cas ne décrit Avisé.
- **Code civil, art. 37** : constituer un dossier sur quelqu'un exige « un intérêt sérieux et légitime »,
  et on ne peut, sans consentement, « les communiquer à des tiers ».
- **Apple, règle 5.1.1 (viii)** : « Apps that compile personal information from any source that is not
  directly from the user or without the user's explicit consent [...] are not permitted ».

La seule exception plausible est celle du « matériel journalistique [...] à une fin d'information légitime
du public » (Loi 25, art. 1), qui protège mal des avis sur des personnes privées. **Ce point ne se règle
ni par le code ni par les textes : il faut l'avis écrit d'un avocat avant d'ouvrir.** La v3 réduit le
risque (lecture réservée aux comptes, pas de vitrine, pas de photos, retrait possible) sans l'éliminer.

Les mesures qui suivent sont celles qui rendent la position défendable devant un tribunal, la CAI ou un
examinateur.

## Les changements demandés

| # | Point du cahier | Risque | Ce que je demande | À qui | Bloquant ? |
|---|-----------------|--------|-------------------|-------|-----------|
| 1 | Top du mois : interrupteur « activé par défaut à la récupération » | Loi 25, art. 9.1 : un service technologique doit offrir « par défaut [...] le plus haut niveau de confidentialité, sans aucune intervention de la personne concernée ». Le top expose la personne en page d'accueil. | **Désactivé par défaut.** À la récupération, une question claire : « Veux-tu apparaître dans le top du mois de ta ville ? Ton nom, ta moyenne et ton meilleur avis seront visibles par tout le monde. » Oui / Pas maintenant. | Fonctions (défaut de `dans_le_top`) + Interface | **Oui, partout** |
| 2 | « J'ai lu et j'accepte la charte » | Google exige l'acceptation des « terms of use and/or user policy » avant de publier ; Apple 1.2 renvoie aux « terms of service ». La charte seule ne contient ni les sanctions détaillées ni la licence d'affichage. | Libellé : « J'ai lu et j'accepte la **charte** et les **conditions d'utilisation** », avec les deux liens. Garder la clé `charte: true` du contrat, qui vaut pour les deux. | Interface | **Oui, partout** |
| 3 | Fiche non récupérée lisible seulement connecté | Si la règle n'est que dans l'interface, la clé publique (dans le code de l'appli web) permet de tout lire par l'API. La promesse de la politique de confidentialité serait fausse. | La règle dans les politiques RLS de `fiches`, `avis`, `reponses`, `fiche_stats` et de toute vue v3, avec un test « anon ne lit pas une fiche non récupérée ». | Fonctions | **Oui, partout** |
| 4 | Délai de 24 h sur les avis à 2 ★ ou moins | Même raison : un délai seulement affiché par l'interface serait contourné par l'API. | RLS : un avis dont `visible_le > now()` n'est lisible que par son auteur et l'admin. Les stats, le top et `qualitesDe` ne le comptent qu'après le délai. Test. | Fonctions | **Oui, partout** |
| 5 | Accueil : top + bons avis récents | Le fil « derniers avis » actuel (`index.tsx`, 30 avis de toutes les fiches, sans compte) est la vitrine que la v3 retire. | Le supprimer, sans exception. `aLaUne` ne renvoie que des fiches récupérées avec `dans_le_top` activé. | Interface + Fonctions | **Oui, partout** |
| 6 | Contester un avis : « l'avis contesté reste visible en attendant » | Après une contestation qui allègue une info privée, une menace ou une accusation, Avisé a « connaissance » au sens de l'art. 22 de la loi sur les technologies de l'information et doit agir « promptement ». | Garder la règle, mais : (a) motif en **liste fermée** : faux, je ne connais pas cette personne, info privée, accusation de crime, insulte, autre ; (b) les motifs info privée, accusation et menace montent tout en haut de la file ; (c) l'admin s'engage à 72 h, 24 h pour ces trois motifs (`moderation.md`). Pas de masquage automatique, sinon une personne pourrait cacher tous ses avis négatifs. | Fonctions + Interface ; engagement : Louis | Liste fermée : non. File prioritaire : **oui** |
| 7 | « Comment tu le connais ? » avec « date » et « ex » affichés sur l'avis | Afficher « Ex » sur la fiche d'une personne nommée révèle sa vie amoureuse (renseignement sensible au sens de la Loi 25, art. 12). C'est aussi exactement le cas d'usage de Tea, retirée par Apple le 21 octobre 2025. | Garder les 10 choix en base (utiles pour la modération), mais **afficher « Relation perso »** pour `date` et `ex` sur l'avis public. | Interface (libellé d'affichage, `RELATIONS` reste tel quel) | **Oui pour iOS**, fortement recommandé ailleurs |
| 8 | Fiches créées par un nom seul (+ ville) | Homonymes et erreurs de personne : la vraie base contient déjà une fiche (personne B) reliée à un @Instagram, très probablement le compte d'un inconnu. Une erreur de personne est le cas type de diffamation. | Sous chaque fiche non récupérée : « Fiche créée par un membre. C'est toi ? Récupère-la ou demande son retrait. » Refuser un nom d'un seul mot sans @Instagram (prénom seul + ville = n'importe qui). | Interface ; Fonctions pour la règle du nom | Non |
| 9 | Retrait de fiche | Le cahier ne le mentionne pas, mais le code le permet déjà (`supprimer_ma_fiche`). La question de Louis « masquer sa fiche » a reçu la réponse provisoire « non ». | **Garder le retrait sur demande** : c'est la contrepartie qui rend défendable un outil sans accord (Loi 25, art. 28.1 ; C.c.Q. art. 35). Pour les personnes sans Instagram, le retrait par e-mail (`moderation.md`, 4.2). Le dire dans les textes, ce que font `charte-v3.md` et `mentions-legales-v3.md`. | Pilotage (décision), Interface (lien vers la démarche) | **Oui, partout** (ne pas retirer la fonction) |
| 10 | Expulsion | Les conditions promettent l'expulsion (exigence du brief et de la règle 1.2). L'admin ne peut aujourd'hui que supprimer des contenus ; supprimer l'utilisateur dans Supabase ne l'empêche pas de revenir. | Bouton « Expulser » dans l'Espace admin : supprime le compte et ses avis, inscrit l'e-mail (en minuscules) dans une liste refusée à l'inscription. | Fonctions + Interface | **Oui, partout** |
| 11 | Inscription sans confirmation d'e-mail | Le « mur » des fiches non récupérées ne vaut rien si un compte jetable s'ouvre en 10 secondes, et le top compte sur des e-mails confirmés. | Réactiver la confirmation dans Supabase. | Louis | **Oui, partout** |
| 12 | Lien « Note-moi » et carte story | La carte circule hors de l'appli. Elle ne doit montrer que ce que la personne a accepté. | La carte ne montre que la moyenne, le nombre d'avis et les qualités, jamais un texte d'avis ni un pseudo d'auteur. Le lien n'existe que pour sa propre fiche récupérée. | Interface | Non (conforme au cahier, à vérifier) |
| 13 | Bouton « Utile » | Savoir qui a voté révélerait des liens entre membres. | Les votes un par un ne sont lisibles par personne d'autre que leur auteur et l'admin (RLS). Seuls `nb_utiles` et `mon_utile` sont exposés. | Fonctions | Non (conforme au contrat, à tester) |
| 14 | Palmarès et badges | Après désactivation de l'interrupteur, les badges passés ne doivent plus être affichés ; après suppression de la fiche, le palmarès doit partir avec elle. | `palmaresDe` filtre sur `dans_le_top` ; `palmares.fiche_id` en `on delete cascade`. | Fonctions | Non |
| 15 | Suppression par la modération | Les suppressions sont définitives. En cas de poursuite (délai d'un an, C.c.Q. art. 2929), Avisé ne peut plus montrer ce qui a été publié ni ce qui a été fait. | Table d'archive lisible par l'admin seulement, purgée après 1 an. Si elle est faite, mettre à jour la section 9 de `mentions-legales-v3.md` (texte prévu entre crochets). | Fonctions | Non (le journal manuel de `moderation.md` suffit au lancement) |
| 16 | Réponses d'un avis masqué ; blocage par la propriétaire | Les réponses restent visibles quand l'avis est masqué ; les anciens avis d'un auteur bloqué restent visibles des autres sur la fiche (suite notée par le Pilotage). | Masquer les réponses avec l'avis. Pour le blocage, laisser la modération trancher (signalement). | Fonctions | Non |
| 17 | Droit de réponse sans fiche récupérée | C.c.Q. art. 40 : une personne peut « formuler par écrit des commentaires et les verser au dossier ». Sans Instagram, impossible de récupérer sa fiche, donc de répondre. | Permettre à l'admin de publier une réponse envoyée par e-mail par la personne. | Fonctions + Interface | Non |
| 18 | Recherche des fiches non récupérées | Un membre connecté peut énumérer les fiches par des recherches courtes (« a », « b »…). | Minimum 3 caractères, 20 résultats au plus (déjà le cas), rien sur une recherche vide. | Interface | Non |
| 19 | Signalement réservé aux comptes | Une personne qui veut faire retirer sa fiche doit créer un compte pour la signaler, et avec la v3 elle ne peut même pas la voir sans compte. | L'e-mail de contact est la voie sans compte : l'afficher sur la page publique de confidentialité et sur l'accueil (« Une fiche te concerne ? »). | Interface | **Oui, partout** (avec l'e-mail de contact) |
| 20 | Indexation | Fiches récupérées lisibles sans compte : sans `noindex`, elles finissent dans Google sous le nom de la personne. | `noindex` sur tout le site sauf l'accueil, comme prévu, à vérifier sur le site publié. | Interface | **Oui pour le web** |
| 21 | Qualités positives seulement | Pas de risque : un choix fermé et positif ne peut pas porter d'insulte. | Rien. Bonne décision, à garder. | — | — |
| 22 | Pas de photos, pas de classement des pires, 18+ | Ce sont les meilleures protections de la v3 face aux règles d'Apple et de Google. | Ne revenir sur aucune sans repasser par le pôle Juridique. | Pilotage | — |

## Ce que l'Interface doit intégrer (récapitulatif)

1. Les trois textes : `charte-v3.md` → écran Charte, `mentions-legales-v3.md` → écran Confidentialité et page
   web publique, `conditions-utilisation.md` → nouvel écran Conditions et page web publique.
2. La case unique « J'ai lu et j'accepte la charte et les conditions d'utilisation », avec les deux liens,
   en plus de « J'ai 18 ans ou plus ».
3. L'e-mail de contact dans Moi, dans les mentions légales et sur l'accueil public (« Une fiche te
   concerne ? Écris-nous »).
4. La question explicite du top à la récupération, réponse par défaut « Pas maintenant ».
5. « Relation perso » à la place de « Date » et « Ex » sur les avis affichés.
6. Plus de fil « derniers avis » ; `noindex` partout sauf l'accueil.
7. Le bouton « Expulser » dans l'Espace admin, avec confirmation.
8. La mention sous les fiches non récupérées (point 8), non bloquante.

## Mise à jour du 2e tour (2026-12-18, soir)

Lu dans `claude/fonctions-v3-e8e3cc` (jusqu'à c20d286) :
- Points 1, 2, 3, 4, 5, 7, 10, 15 et 16 (réponses masquées) : faits en base. Le point 6 aussi (motifs de
  contestation `faux`, `pas_moi`, `prive`, `insultant`, `autre`, et `prive` en tête de file).
- **Expulsion** : le compte est désactivé et ses avis masqués, pas supprimés ; l'e-mail est banni. Les
  textes juridiques ont été corrigés en ce sens.
- **Blocage par la propriétaire** : le Pilotage a tranché que les anciens avis restent visibles pour les
  autres. La migration `20261218140000_v3_moderation.sql` fait l'inverse (`private.doit_masquer` masque
  pour tout le monde les avis d'un auteur bloqué par la propriétaire). À corriger par Fonctions avant la
  fusion. Les textes juridiques suivent la décision du Pilotage.

La relecture des écrans de l'Interface est dans `relecture-interface.md`.
