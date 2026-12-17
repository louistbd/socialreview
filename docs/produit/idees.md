# Idées de fonctions — pôle Produit, 2026-12-16

Part de la vision de `docs/superpowers/specs/2026-12-16-feuille-de-route-design.md` :
avis honnêtes de 0,5 à 5 ★, signés, modération forte, danger signalé en privé, pas de photos,
top du mois réservé aux fiches récupérées.

## Ce qu'on apprend des applis comparables

| Appli | Ce qui fait venir / revenir | Ce qui l'a fait échouer | Leçon pour nous |
|-------|-----------------------------|-------------------------|-----------------|
| Yelp, Google Maps | On cherche un nom, on tombe sur les avis. Les contributeurs reviennent pour leurs niveaux et badges (Local Guides, Yelp Elite). | — | La recherche par nom amène les gens ; les badges d'auteur les font revenir. |
| Letterboxd | L'avis est un petit texte drôle qu'on aime lire ; on suit ses amis ; bilan de l'année partageable. | — | Rendre les bons avis visibles (bouton « utile »), un bilan annuel. |
| BeReal | Un rituel quotidien et une notification. | La nouveauté s'use : un seul mécanisme ne retient pas. | Plusieurs raisons de revenir, pas une. |
| tbh, Gas | Compliments entre élèves, viral école par école. | Rachetés puis fermés en moins d'un an : l'intérêt retombe. | Le compliment fait venir, pas rester. Et nos utilisateurs doivent être majeurs : pas de lancement en cégep (17 ans). |
| Sarahah | Messages anonymes. | Retirée des stores en 2018 pour harcèlement. | Avis signés : on garde. |
| Lulu | Les femmes notaient les hommes avec des hashtags drôles ; viral sur les campus. | Procès pour vie privée → accord obligatoire des hommes → notation supprimée en 2016. | Les hashtags (nos « qualités ») marchent ; noter sans accord est le point faible juridique. |
| Peeple | « Yelp des gens », énorme buzz. | Tollé avant lancement → « positif seulement, sur accord » → plus personne ne s'y intéresse. | Ni démolition, ni fadeur : il faut un vrai intérêt à se faire noter. |
| Tea | Alertes de femmes sur des hommes : 6 M de téléchargements. | Fuites de données, modération débordée → retirée par Apple en 2025. | Modération et sécurité des données sont des questions de survie. |

**Ce qui revient partout** : on vient par curiosité pour soi (« qu'est-ce qu'on dit de moi ? »)
et par partage en story ; on part quand la nouveauté s'use ; on se fait fermer pour
harcèlement, anonymat ou données mal protégées.

## Idées, classées (impact d'abord, puis effort)

| # | Idée | Ce qu'elle apporte | Risque | Effort | Reco |
|---|------|--------------------|--------|--------|------|
| 1 | **Lien « Note-moi »** : quand on a récupéré sa fiche, on partage en story un lien « Dis ce que tu penses de moi ». | La boucle virale principale, et la personne a elle-même demandé à être notée. | Faible | Petit | **Oui, en premier** |
| 2 | **Qualités à cocher** (liste fermée : drôle, fiable, bon conseil, ponctuel…), comme les hashtags de Lulu. | Avis en 5 secondes ; permet « le plus drôle de Montréal ». | Faible si la liste est fermée (pas de texte libre en hashtag) | Petit | **Oui** |
| 3 | **Délai de 24 h sur les avis à 2 ★ ou moins**, modifiables pendant ce temps. | Calme les avis écrits sous la colère ; moins de diffamation. Rare dans les autres applis. | Aucun | Petit | **Oui** |
| 4 | **« Comment tu le connais ? »** obligatoire (ami, coloc, collègue, date, client…). | Donne du contexte au lecteur ; montre à Apple qu'on note des gens qu'on connaît vraiment. | Aucun | Petit | **Oui** |
| 5 | **Bouton « utile » sur un avis.** | Fait remonter les meilleurs avis (nécessaire au top du mois) ; récompense les bons auteurs. | Faible | Petit | **Oui** |
| 6 | **Modération par IA avant publication** : repère les accusations de crime, les infos privées (adresse, santé, sexualité), ce qu'un filtre de mots rate. | Rend la « modération forte » tenable sans que Louis lise tout. | Loi 25 : le texte part chez un prestataire (souvent hors Québec), à déclarer dans la politique. Coût par avis. | Moyen | **Oui**, après le filtre de mots |
| 7 | **Carte story** « 4,5 ★ ce mois · 12 avis · drôle, fiable ». | Partage facile, sans photo de personne. | Faible (seulement sur sa propre fiche) | Moyen | Oui (déjà prévu) |
| 8 | **Palmarès** : badge « Top 10 Montréal, novembre 2026 » gardé sur la fiche. | Raison de partager et de revenir chaque mois. | Faible | Petit (avec le top) | Oui, avec le top |
| 9 | **Badges d'auteur** (« 10 avis utiles », « critique de Montréal »). | Fait revenir ceux qui écrivent. | Faible | Moyen | Plus tard |
| 10 | **Avis croisés** : si A note B et B note A, les deux avis s'affichent en même temps (comme Airbnb). | Curiosité, et moins de représailles. | Faible | Moyen | À tester |
| 11 | **« Mon cercle »** : voir la note donnée par les gens que je suis seulement. | Confiance : l'avis de mes potes compte plus. | Faible | Moyen (demande le suivi d'amis) | Plus tard |
| 12 | **Bilan de l'année** (« Ton année : 34 avis reçus, qualité n° 1 : drôle »). | Grosse vague de partages en décembre (effet Spotify Wrapped). | Faible | Moyen | Pour décembre 2027 |
| 13 | **Contester un avis** : la personne notée demande une vérification, qui passe en priorité. | Complète le droit de réponse ; nécessaire face à la diffamation. | Aucun (il réduit le risque) | Petit | Oui |
| 14 | **Masquer ma fiche** : la personne notée peut retirer sa fiche de la recherche. | Accord des personnes (Loi 25, règle Apple 5.1.2 qui a coûté cher à Tea). | Ceux qui sont mal notés partiront : ça affaiblit les « avis honnêtes ». | Petit | **À trancher par Louis** |

**À ne pas faire** : notes anonymes, photos de gens, classement des pires, hashtags négatifs
libres, lancement auprès de mineurs (cégeps).
