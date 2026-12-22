-- Inscription, suppression de compte, contraintes et filtres.
select t.vaut(format('select private.texte_interdit(%1$L) or private.info_privee(%1$L)', x), attendu, 'filtre : ' || x) from (values
  ('Le loyer arrivait en retard', 'false'), ('Il sortait les ordures', 'false'), ('Il y a 1 place de parking', 'false'),
  ('Le 12 côté cour est calme', 'false'), ('2 places libres, 1 place.', 'false'),
  ('C''est une ordure', 'true'), ('so retarded', 'true'), ('Il vit au 12 place de la Gare', 'true'),
  ('Au 8 côte du Palais', 'true'), ('12, rue des Lilas', 'true')) f(x, attendu);
select t.refuse(format('insert into auth.users (email, raw_user_meta_data) values (%L, %L)', e, m), msg, quoi) from (values
  ('a@example.com', '{"pseudo": "abc", "charte": true}', 'majeur_requis', 'inscription : 18 ans'),
  ('a@example.com', '{"pseudo": "abc", "majeur": true}', 'charte_requise', 'inscription : charte'),
  ('a@example.com', '{"pseudo": "gros_connard", "majeur": true, "charte": true}', 'texte_interdit', 'inscription : pseudo insultant'),
  ('a@example.com', '{"pseudo": "<b>", "majeur": true, "charte": true}', '%pseudo_check%', 'inscription : pseudo mal formé')) x(e, m, msg, quoi);
insert into auth.users (email, raw_user_meta_data) values ('b@example.com', '{"pseudo": "rusee", "majeur": true, "charte": true, "is_admin": true}');
select t.vaut($$select is_admin from public.profiles where pseudo = 'rusee'$$, 'false', 'les données d''inscription ne donnent pas le rôle admin');

select t.compte('auteur') as auteur, t.compte('partant') as partant, t.compte('chef', true) as chef \gset
select t.fiche('la_sienne', :'partant') as f, t.fiche('autre') as f2 \gset
select t.avis(:'f2', :'partant') as a, t.avis(:'f', :'auteur') as a2 \gset
select t.membre(:'auteur');
select t.refuse(format('select public.noter_v4(%L, null, null, null, true, %s, %L, %L, %s)', :'f2', n, txt, r, q), msg, quoi) from (values
  ('4', 'Appelle le 514 555 0199', 'coloc', '''{}''', 'info_privee', 'pas de téléphone'),
  ('4', 'Il vit au 12 rue des Lilas', 'coloc', '''{}''', 'info_privee', 'pas d''adresse'),
  ('4', 'Quel connard', 'coloc', '''{}''', 'texte_interdit', 'pas d''insulte'),
  ('4', repeat('x', 1001), 'coloc', '''{}''', '%texte_check%', 'pas de texte trop long'),
  ('5.5', 'ok', 'coloc', '''{}''', '%note_demi_check%', 'pas de note hors échelle'),
  ('4', 'ok', 'ex', '''{}''', 'role_invalide', 'pas de rôle hors liste'),
  ('4', 'ok', null, '''{}''', 'role_requis', 'un rôle est obligatoire'),
  ('4', 'ok', 'coloc', '''{ponctuel}''', 'qualite_hors_role', 'pas de qualité hors du rôle')) x(n, txt, r, q, msg, quoi);
select t.refuse('select public.noter_v4(null, ''Test'', ''jeune'', null, false, 4, null, ''coloc'', ''{}'')', '%adulte_check%', 'pas de fiche sans confirmation de majorité');
select t.noter(null, :'f2'), t.noter(null, :'f2', 4, 'equipe');
select t.refuse(format('select t.noter(null, %L, 4, ''vendeur'')', :'f2'), 'trop_de_roles', 'deux rôles au plus par personne notée');
select t.passe(format('select t.noter(null, %L, 5, ''equipe'')', :'f2'), 'modifier un de ses deux avis reste possible');

-- Un membre qui a signalé son propre avis, voté et bloqué peut partir proprement.
select t.membre(:'partant');
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'autre', :'partant');
select public.utile(:'a2', true);
select t.passe('select public.supprimer_mon_compte()', 'supprimer son compte');
select t.base();
select t.vaut(format('select (select count(*) from auth.users where id = %1$L) + (select count(*) from public.profiles where id = %1$L)
  + (select count(*) from public.avis where author_id = %1$L) + (select count(*) from public.signalements where reporter_id = %1$L)
  + (select count(*) from public.utiles where user_id = %1$L) + (select count(*) from public.fiches where owner_id = %1$L)
  + (select count(*) from private.actions where user_id = %1$L)', :'partant'), '0', 'il ne reste rien de la personne');
select t.vaut($$select count(*) from public.blocked_instas where insta = 'la_sienne'$$, '1', 'sa fiche ne sera pas recréée');
