# Taille et temps d'ouverture du web (2026-12-22)

Mesuré sur l'export (`expo export -p web`), compressé en gzip, avec un navigateur au format téléphone ralenti (processeur ÷ 4) et une 4G lente
(1,6 Mb/s, 150 ms). Médiane de 3 essais, en local : c'est une comparaison, pas le temps exact de Vercel.

| Accueil | 1re visite | Retour |
|---|---|---|
| Aujourd'hui | 4,3 s | 1,2 s |
| Fichiers gardés en cache pour de bon | pareil | **0,7 s** |
| Sans attendre les polices, et sans la graisse 700 | **3,5 s** | 1,0 s |

Sur une connexion rapide, l'accueil s'affiche en 0,5 s. La première visite télécharge environ 590 Ko :
- 430 Ko de code commun (1,6 Mo une fois ouvert), surtout expo-router (449 Ko), react-native-web (276 Ko), react-dom (203 Ko) et Supabase
  (environ 230 Ko) ; le code d'Avisé pèse peu ;
- 145 Ko de polices, 4 graisses d'environ 36 Ko.

## Gains simples, dans l'ordre (les trois sont faits ; effet du n° 3 à confirmer sur le site en ligne)

1. **Ne plus attendre les polices sur le web** (Design, `src/app/_layout.tsx`) : `if (!pret && !erreur && Platform.OS !== 'web') return null;`.
   Gain mesuré avec le point 2 : 0,8 s. Contrepartie : le texte change de police une fois, à la première visite.
2. **Retirer la graisse 700** (Design, `ui.tsx`) : `F.gras` ne sert nulle part. 36 Ko de moins.
3. **Garder les fichiers en cache** (Pilotage, `vercel.json`) : leur nom change à chaque version, donc sans risque. Gain mesuré : 0,5 s par retour,
   en supposant que Vercel revérifie chaque fichier aujourd'hui (son réglage habituel, à confirmer sur le site en ligne). À ajouter dans `headers` :

   ```json
   { "source": "/(_expo/static|assets)/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
   ```

Pas conseillé maintenant : remplacer la bibliothèque Supabase ou expo-router. Le gain serait réel, mais le travail et le risque aussi.

## La base avec beaucoup de monde (Pilotage, 2026-12-22)

PostgreSQL local jetable, toutes les migrations v5, données inventées : 20 000 comptes, 50 000 fiches, 100 000 avis, dont une fiche à
1 500 avis. Temps de calcul de chaque lecture de l'appli, avec les droits d'un visiteur puis d'un membre : fiche moins de 50 ms, recherche
moins de 50 ms, top moins de 120 ms, accueil moins de 250 ms, moyennes de la recherche moins de 450 ms, modération moins de 650 ms.
Rien à corriger à cette taille. Pas mesuré : la vraie base (petite machine partagée), le réseau, beaucoup de visites en même temps.

## Appareils et réseau lent (2026-12-23)

Export compressé comme chez Vercel, gabarit Pixel 7, médiane de 3 essais, en local. « Toucher » : le texte et les boutons sont là.

| Réseau, processeur | Logo | Toucher | « Noter » ouvert |
|---|---|---|---|
| 3G lente (400 kb/s), ÷ 4 | 0,9 s | 11,2 s | 12,7 s |
| 3G (1,6 Mb/s), ÷ 4 | 0,4 s | 4,1 s | 5,0 s |
| 4G (9 Mb/s), ÷ 4 | 0,2 s | 2,0 s | 2,8 s |
| Wifi | 0,1 s | 0,6 s | 1,5 s |

Après 12 s sans rien, la page dit de vérifier la connexion. iPhone SE (320 et 375 px), iPhone 15, Galaxy A55, Pixel 7, iPad debout et couché,
1366 × 768 et 2560 × 1440 : aucun débordement, aucun bouton trop petit. Ce sont des gabarits dans Chromium, pas les vrais appareils.
