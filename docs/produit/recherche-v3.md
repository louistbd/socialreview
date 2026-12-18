# Recherche v3 : ce qui fait une appli qui marche (Pilotage, 2026-12-18)

Ce document résume une recherche web : Apple HIG, Android, la doc Expo v58, NN/g, GOV.UK, Baymard,
et les applis Letterboxd, Strava, Duolingo, Yelp, Google Maps, Airbnb, BeReal, Tea, Partiful et Locket.
[Fait] = vérifié avec une source ; [Avis] = recommandation.

## Décisions du Pilotage, qui priment sur le cahier des charges

1. **Les 4 onglets sont Accueil · Top · Chercher · Moi.** « Noter » n'est **pas** un onglet.
   - [Fait, Apple HIG Tab bars] : « Use a tab bar to support navigation, not to provide actions ».
   - [Fait] Instagram a retiré son bouton Créer de la barre en 2025.
   - Noter, c'est un grand bouton ambre sur l'accueil et sur chaque fiche, plus un « + » dans la barre
     d'outils (`Stack.Toolbar`). Il ouvre le parcours en feuille ou en plein écran.
2. **Le parcours Noter tient en 3 étapes.**
   1. **Qui** : une seule recherche « Nom ou @ ». On touche une fiche existante, sinon on crée la fiche.
   2. **La note** : de grandes étoiles de 40 à 48 pt, un libellé qui change, un retour haptique à chaque demi-étoile.
   3. **Le contexte** : « Comment tu le connais ? », les qualités, un mot si tu veux, l'aperçu et la publication.
3. **Des champs sans placeholder.**
   - [Fait, NN/g] Les placeholders gênent la saisie ; le label se met au-dessus.
   - Le champ « Instagram » a le préfixe « @ » gris et pas de logo.
   - La ville vaut **Montréal par défaut**, sous forme de puce ; toucher la puce ouvre une feuille de recherche.
4. **Le top du mois** :
   - top 10 par ville : le n°1 en grande carte, un podium pour les places 2 et 3, puis une liste ;
   - **ni photo, ni rang des pires** : on ne peut pas trier par note croissante ;
   - [Fait, App Review 1.2] Apple exclut les applis d'« objectification of real people (such as 'hot-or-not' voting) » ;
   - l'inscription au top est volontaire (opt-in) ;
   - il faut au moins 5 avis de 5 auteurs distincts dans le mois ;
   - un compte à rebours annonce la révélation du 1er du mois ;
   - un badge daté reste sur la fiche, sur le modèle Strava.
5. **La confiance** :
   - une ligne discrète sous la note : « Avis modérés · Droit de réponse ». Elle ouvre une feuille « Comment ça marche » ;
   - « Signaler » se trouve dans le menu « ··· », jamais en bouton rouge ;
   - un macaron « Fiche récupérée » ;
   - aucune pièce d'identité n'est jamais stockée (leçon de Tea).
6. **La fiche** reprend le modèle Letterboxd : un histogramme des notes, une page dense avec des filets
   plutôt que de grosses cartes arrondies, et de grands titres.
7. **Le logo**, piste recommandée par la recherche : **l'accent-étoile**.
   - Le logo-mot « avisé » en minuscules, dont l'accent du « é » est une petite étoile ambre à 4 branches.
   - L'icône est un grand « é » sur fond #0E0E10.
   - Le favicon est l'étoile seule.
   - Le pôle Identité garde le dernier mot, mais doit la comparer à ses propres pistes.
8. **La voix des textes** : tutoiement, phrases courtes, de la chaleur, jamais de moquerie envers la personne notée.
   - Exemple d'état vide : « Personne n'a encore parlé de @x. Tu la connais ? »

## Règles chiffrées [Fait]

- **Cibles tactiles** : 44×44 pt sur iOS, 48×48 dp sur Android.
- **Texte** : 17 pt par défaut sur iOS. Contraste de 4,5:1, ou 3:1 au-delà de 18 pt ou en gras.
- **Onglets** :
  - de 3 à 5 destinations, 5 au plus sur Android ;
  - un label d'un mot ;
  - la barre reste visible, sauf sous une modale ;
  - les badges ne servent qu'à une information critique.
- **Durée des transitions** : de 150 à 250 ms [Avis].

## Expo SDK 58, vérifié dans la doc

- **Onglets natifs** :
  - `import { NativeTabs } from 'expo-router/native-tabs'` (stable en 58) ;
  - `NativeTabs.Trigger name`, `.Icon sf= md=`, `.Label`, `.Badge`, `NativeTabs.BottomAccessory` ;
  - `minimizeBehavior="onScrollDown"`, `role="search"`, `tintColor` ;
  - **le rendu web est basique** : faire un `_layout.web.tsx` avec les `Tabs` JS d'expo-router ou les onglets de `expo-router/ui`.
- **Barre d'outils** : `Stack.Toolbar` et `Stack.Toolbar.Button` (icône, `onPress`), stable en 58. L'en-tête est en Liquid Glass par défaut sur iOS 26.
- **Retours haptiques** :
  - `expo-haptics`, à installer : `impactAsync(ImpactFeedbackStyle.Light)`, `notificationAsync(NotificationFeedbackType.Success)`, `selectionAsync()` ;
  - sur Android : `performAndroidHapticsAsync` ;
  - sur le web, ils passent par l'API Vibration, qui ne fait rien sur iOS Safari.
- **Feuilles (sheets)** :
  - `presentation: 'formSheet'`, `sheetAllowedDetents` ([0.5, 1] ou 'fitToContents'), `sheetGrabberVisible`, `sheetCornerRadius` ;
  - **sur le web, une formSheet s'affiche comme une page normale** : utiliser `transparentModal` avec un fond et une boîte dessinés soi-même (`webModalStyle` n'existe plus).
- **Flou** :
  - `expo-blur`, à installer : `BlurView`. Sur Android, il faut `BlurTargetView` et `blurMethod='dimezisBlurViewSdk31Plus'` ;
  - `expo-glass-effect`, déjà installé : iOS 26 seulement, avec `isGlassEffectAPIAvailable()`.
- **Écran de démarrage** : `SplashScreen.preventAutoHideAsync()` puis `SplashScreen.hide()` ; ne marche pas sur le web.
- **Icônes d'appli** :
  - `expo.icon` : un PNG de 1024 px, sans transparence ;
  - `ios.icon` : un objet `{ light, dark, tinted }` ;
  - `android.adaptiveIcon` : `foregroundImage`, `backgroundColor`, `monochromeImage`.
- **Carte story** :
  - `react-native-view-shot` avec `captureRef(ref, { format: 'png', result: 'tmpfile', width, height })`. Les dimensions sont en points, à diviser par `PixelRatio.get()` ;
  - puis `expo-sharing` avec `shareAsync(uri, { mimeType: 'image/png' })` ;
  - sur le web, proposer un téléchargement ou `navigator.share` avec un `File`.
- **Rafraîchir** : `RefreshControl` sur `FlatList` et `ScrollView`.

## Ce qu'on copie, ce qu'on évite

| Appli | Ce qu'on copie | Ce qu'on évite |
|-------|----------------|----------------|
| Letterboxd | L'histogramme des notes, la page dense, « populaire cette semaine » | — |
| Strava | Récompenser la constance (Local Legend), le titre daté, la carte story soignée | — |
| Duolingo | Une voix écrite en règles | La zone de relégation, qui humilie quand il s'agit de vraies personnes |
| Yelp et Google | Les avis douteux restent visibles mais ne comptent pas dans la moyenne, la modération dite en clair | — |
| Airbnb | Un droit de réponse publié sans course aux représailles | — |
| BeReal | Le rendez-vous rythmé (le 1er du mois) | Bloquer la lecture derrière une contribution, qui pousserait aux faux avis |
| Tea | — | Les pièces d'identité, la recherche par photo, les « drapeaux » qui jugent la personne |
| Partiful et Locket | Du caractère dans les textes, plus tard un widget | — |
