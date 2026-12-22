# Registre des incidents de confidentialité : modèle

> **Brouillon de travail, pas un avis d'avocat.** Pôle Juridique, 2026-12-22.
>
> **Ne remplis jamais le registre dans ce dépôt : il est public.** Copie le tableau dans un fichier privé, et n'y
> écris pas les noms des personnes touchées si un nombre suffit.
>
> Textes : Loi 25 (c. P-39.1), art. 3.5 à 3.8, et Règlement sur les incidents de confidentialité (A-2.1, r. 3.1),
> art. 7 et 8. Le contenu du registre et la durée de 5 ans viennent d'extraits trouvés en recherche le 2026-12-22 :
> **à vérifier** sur [LégisQuébec](https://www.legisquebec.gouv.qc.ca/fr/document/rc/A-2.1,%20r.%203.1).

## C'est quoi, un incident ?

Un accès, une utilisation ou une communication d'un renseignement personnel que la loi ne permet pas, ou sa perte.
Chez Avisé, par exemple :
- quelqu'un lit des fiches non récupérées sans compte, ou des signalements (ils contiennent une copie de l'avis,
  parfois d'une personne qui a supprimé son compte) ;
- quelqu'un lit les demandes de retrait (courriel et message d'une personne qui n'a parfois même pas de compte) ;
- un compte admin ou Supabase est utilisé par quelqu'un d'autre ;
- une clé secrète est publiée dans le dépôt ;
- une fiche est donnée à la mauvaise personne ;
- tu réponds à une demande d'accès avec les données de quelqu'un d'autre ;
- Supabase t'annonce une fuite.

Un avis méchant n'est pas un incident : c'est de la modération. **Tout incident va dans le registre, même sans
gravité.**

## Que faire, dans l'ordre

1. **Arrêter** : changer les mots de passe et les clés, fermer l'accès. Noter l'heure.
2. **Garder les traces** : captures, journaux Supabase. Ne rien effacer. Attention, la base efface seule chaque jour :
   la copie d'un avis signalé 90 jours après le traitement, un signalement 12 mois après son traitement (ou après
   son envoi, s'il n'a jamais été traité). Note vite combien de personnes sont touchées.
3. **Compter** : quels renseignements, combien de personnes, depuis quand.
4. **Évaluer le risque de préjudice sérieux** (tableau plus bas).
5. **Si le risque est sérieux** : prévenir avec diligence la Commission d'accès à l'information et les personnes
   touchées. Appeler l'avocat. Le formulaire est sur cai.gouv.qc.ca.
6. **Écrire la ligne du registre**, dans tous les cas.
7. **Corriger la cause** et noter ce qui a changé.

## Évaluer le risque

| Question | Plutôt faible | Plutôt sérieux |
|----------|---------------|----------------|
| Les renseignements sont-ils sensibles ? | Pseudo, ville | Signalement et copie de l'avis, surtout « Danger » ; identité d'un auteur ; courriel et mot de passe |
| Que peut-on en faire ? | Rien de précis | Harcèlement, représailles, vol de compte, humiliation |
| Est-ce probable ? | Une personne de confiance l'a vu et l'a effacé | Diffusé en ligne, ou pris exprès |

Dans le doute, traite le risque comme sérieux et appelle l'avocat.

## Le registre (à copier dans un tableur privé)

| Colonne | Quoi écrire |
|---------|-------------|
| Numéro | 2027-01, 2027-02… |
| Renseignements visés | Types seulement, par exemple « courriel et pseudo ». Si tu ne sais pas, écris pourquoi. |
| Circonstances | Ce qui s'est passé, en deux ou trois phrases |
| Date ou période de l'incident | Exacte ou approximative |
| Date où tu l'as appris | |
| Nombre de personnes touchées | Exact ou approximatif |
| Risque de préjudice sérieux | Oui ou non, **et pourquoi** : sensibilité, conséquences possibles, probabilité |
| Commission prévenue le | Date, ou « sans objet » |
| Personnes prévenues le | Date ou période, ou « sans objet ». S'il y a eu un avis public, dis pourquoi. |
| Mesures prises | Pour réduire le risque, puis pour que ça ne se reproduise pas |

**Exemple inventé, à effacer :**

| Champ | Exemple |
|-------|---------|
| Numéro | EXEMPLE-01 |
| Renseignements visés | Nom et avis d'une fiche |
| Circonstances | Fiche validée pour la mauvaise personne : code lu sur un profil au nom presque identique |
| Date de l'incident, date apprise | 3 mars, 4 mars |
| Personnes touchées | 1 |
| Risque sérieux | Non : aucun renseignement caché n'a été vu, fiche reprise en 24 h |
| Commission, personnes prévenues | Sans objet ; personne prévenue le 4 mars |
| Mesures | Fiche retirée au mauvais compte ; on compare maintenant le @ lettre par lettre |

**Durée** : garde chaque ligne au moins 5 ans après la date où tu as appris l'incident (à vérifier). La Commission
peut demander à voir le registre (art. 3.8).

## Brouillon d'avis aux personnes touchées

À adapter avec l'avocat. Le contenu obligatoire est dans le règlement : **à vérifier avant l'envoi**.

> Objet : un incident a touché tes renseignements sur Avisé
>
> Bonjour,
>
> Le [date], [ce qui s'est passé, en une phrase]. Les renseignements touchés sont : [liste].
>
> Voici ce qu'on a fait : [mesures]. Voici ce qu'on te conseille : [par exemple changer ton mot de passe].
>
> Pour toute question, écris à [À REMPLIR PAR LOUIS : courriel de contact]. Tu peux aussi t'adresser à la Commission
> d'accès à l'information du Québec.
>
> [À REMPLIR PAR LOUIS : nom], responsable de la protection des renseignements personnels
