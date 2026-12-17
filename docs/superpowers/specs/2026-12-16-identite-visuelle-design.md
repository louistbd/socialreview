# Identité visuelle (pôle Design, chantier 1)

Décidée le 2026-12-16 par le pôle Design. Louis avait délégué : « prends les décisions, surprends-moi ».

## Nom : Avisé

- « Avisé » veut dire « bien informé, prudent », et le mot contient « avis ». L'idée : savoir à qui on a affaire avant de le rencontrer.
- Une recherche rapide n'a trouvé aucune appli connue ni grande marque de ce nom (App Store, Google Play, web).
- Alternatives gardées pour Louis :
  - **Cote** (« avoir la cote », très québécois ; seul homonyme trouvé, un resto londonien, Côte Brasserie) ;
  - **Noté** (clair, mais on risque de le confondre avec des applis de prise de notes).
- Écartés : Vouch (refusé par Louis), Verdict (déjà beaucoup d'applis de ce nom).

## Look : « Nuit blanche » sobre, façon Uber et Instagram

- Noir et blanc, beaucoup d'espace. La **seule couleur est le jaune or des étoiles** (`#FFB800` en clair, `#FFC400` en sombre).
- Mode sombre et clair, selon le réglage du téléphone, **lu une fois au lancement** : changer de mode demande de relancer l'appli. Il faudra passer à `useColorScheme()` au chantier 3.
- Boutons pleins : noirs en mode clair, blancs en mode sombre. Les boutons secondaires et les champs ont un fond gris, sans bordure.
- Police : **Instrument Sans** (400, 500, 600, 700), via `@expo-google-fonts/instrument-sans`, chargée dans `_layout.tsx` avec `useFonts`. L'écran de démarrage reste affiché pendant le chargement.
- Icône et écran de démarrage : une étoile or sur fond noir.

## Pour le chantier 3 (refonte des écrans)

- Palette `C` : mêmes clés qu'avant, plus `surAccent` (texte sur un bouton plein) et `etoileVide`.
- Polices `F` : `F.normal`, `F.moyen`, `F.demi`, `F.gras`. Avec une police chargée, `fontWeight` ne choisit pas la graisse sur Android : il faut mettre `fontFamily: F.gras` et non `fontWeight: '700'`.
- Les textes des écrans gardent la police système tant qu'ils n'utilisent pas `F`.
- `noter.tsx:106` écrit `'#fff'` en dur sur `C.accent`. En mode sombre, le texte devient invisible (blanc sur blanc) : il faut le remplacer par `C.surAccent`.
- `<Etoiles>` : affichage au dixième près (4,6 remplit 60 % de la 5e étoile). La saisie par demi-étoile s'active avec la prop `demi`. Elle reste désactivée tant que la base n'accepte que des notes entières (`note smallint`).
