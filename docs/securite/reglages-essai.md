# Régler Supabase pour l'essai entre amis

Pour environ 10 amis, sur le site web. Compte 10 minutes. Les noms des boutons peuvent changer un peu.
Tout se passe sur supabase.com, dans ton projet.

## À savoir d'abord : les courriels

**Sans réglage de plus, tes amis ne recevront aucun courriel d'Avisé.** Le service intégré de Supabase n'écrit qu'aux
membres de ton équipe Supabase, et 2 fois par heure pour tout le projet.

| | Sans service d'envoi | Avec un service d'envoi (« custom SMTP ») |
|---|---|---|
| Inscription | Marche si « Confirm email » est **éteint** | Marche, allumé ou éteint |
| « Mot de passe oublié » | **Ne marche pas** : c'est toi qui fais un lien (plus bas) | Marche, 30 courriels par heure au départ |

**Mon conseil pour 10 amis : pas de service d'envoi**, et tu fais un lien à la main si quelqu'un oublie son mot de passe.
Il en faudra un avant d'ouvrir à plus de monde. N'invite pas tes amis dans ton équipe Supabase pour contourner la limite :
ils auraient accès au projet.

## Avant d'envoyer l'adresse

1. **Authentication, URL Configuration**
   - « Site URL » : l'adresse du site, par exemple `https://ton-site.vercel.app`.
   - « Redirect URLs », « Add URL » : la même adresse suivie de `/**`, par exemple `https://ton-site.vercel.app/**`.
2. **Authentication, Sign In / Providers**
   - « Allow new users to sign up » : **allumé** pour l'instant.
   - Dans « Email » : « Confirm email » **éteint**.
   - Dans « Email » : « Minimum password length » à **8**.
   - Enregistre avec « Save ».
3. **Authentication, Rate Limits** : regarde la ligne des inscriptions et connexions (« sign-ups and sign-ins »).
   30 par 5 minutes suffit, même si vous êtes 10 sur le même Wi-Fi. Si c'est moins, mets 30.

« Confirm email » éteint veut dire que personne ne vérifie les adresses. Dis à tes amis de bien écrire la leur : c'est
elle qui sert à se connecter.

## Quand tes amis sont inscrits

1. **Authentication, Users** : compte les comptes. Tu dois reconnaître tout le monde.
2. **Authentication, Sign In / Providers** : éteins « Allow new users to sign up », puis « Save ».
   Les comptes qui existent peuvent toujours se connecter. Personne d'autre ne peut entrer.
3. Un retardataire ? Rallume, attends qu'il s'inscrive, éteins. N'utilise pas « Add user » dans Supabase : la base refuse un
   compte créé sans pseudo, sans la case des 18 ans et sans l'accord avec la charte.

## Un ami a oublié son mot de passe

Tu lui fais un lien, il choisit son nouveau mot de passe, et **tu ne le connais jamais**.

1. Une seule fois : dans Supabase, **Project Settings, API Keys**, copie la clé secrète (`sb_secret_…`). Dans le dossier du
   projet, ouvre `.env` et ajoute la ligne `SUPABASE_SECRET_KEY=` suivie de la clé. **Cette clé ouvre toute la base** : jamais dans
   Vercel, dans un message ou sur GitHub.
2. Dans le dossier du projet, ouvre un terminal et tape, avec le courriel de l'ami et l'adresse du site :
   `node scripts/lien-mot-de-passe.js ami@exemple.com https://ton-site.vercel.app`
3. Envoie-lui le lien **par courriel**, à l'adresse de son compte. Pas par WhatsApp ni Messenger : leur aperçu peut ouvrir le
   lien à sa place, et il ne sert qu'une fois.
4. S'il lit « Ce lien ne marche plus », refais-en un.

Vérifie que c'est bien ton ami qui demande : le lien donne accès au compte. Ne l'ouvre pas toi-même.

## Le projet peut s'endormir

Un projet gratuit peu utilisé pendant 7 jours est **mis en pause**. Le site affiche alors « Impossible de joindre Avisé ».

- Regarder le tableau de bord ne compte pas comme une activité. Ouvrir le site et s'en servir, oui.
- Pour le réveiller : ouvre le projet dans Supabase, puis « Resume project ». Les données et les réglages reviennent.
- Tu as 1 an pour le faire. Au-delà, il ne reste qu'une sauvegarde à télécharger.
- La formule gratuite ne fait pas de sauvegarde automatique.

## Avant d'ouvrir au public : le top

Pendant l'essai, 2 avis suffisent pour entrer dans le top, et un compte créé le jour même compte. Entre amis invités, ça va. En
public, une seule personne avec deux faux comptes ferait monter n'importe qui. Avant d'ouvrir : remettre 5 avis et des comptes de
7 jours dans `top_du_mois` (`supabase/migrations/20261225100000_v8_top_direct.sql`).

## Vérifie à la fin

- [ ] Sur ton téléphone, en navigation privée : crée un compte d'essai avec une autre adresse que la tienne. Tu entres tout de suite.
- [ ] Un mot de passe de 7 caractères est refusé.
- [ ] Fais un lien pour ce compte avec la commande ci-dessus, et change son mot de passe.
- [ ] Dans Moi, supprime ce compte d'essai.
- [ ] Une fois les inscriptions éteintes : créer un compte échoue, et te connecter avec le tien marche.

## Ce qui est sûr, et ce qui ne l'est pas

- **Écrit dans la documentation de Supabase, lue le 23 décembre 2026 par des extraits de recherche** : les limites du courriel
  intégré, l'effet de « Allow new users to sign up », la pause après 7 jours, le lien fabriqué sans envoi de courriel.
- **À regarder dans ton tableau de bord** : la limite de 30 inscriptions et connexions par 5 minutes. C'est la valeur de départ
  dans l'outil de Supabase ; je n'ai pas pu la confirmer pour ton projet.
- **Pas essayé sur ton vrai projet** : la commande qui fait le lien. Elle a passé ses essais avec un faux Supabase. D'où la
  vérification avec un compte d'essai avant d'inviter tes amis.

Sources : [courriels](https://supabase.com/docs/guides/auth/auth-smtp),
[inscriptions](https://supabase.com/docs/guides/auth/general-configuration),
[adresses de redirection](https://supabase.com/docs/guides/auth/redirect-urls),
[limites](https://supabase.com/docs/guides/local-development/cli/config),
[pause](https://supabase.com/docs/guides/platform/free-project-pausing).
