-- Comptes, identifiants d'auteurs, usurpation.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('discret') as discret, t.compte('chef', true) as chef \gset
select t.fiche('prise', :'proprio') as prise \gset
select t.avis(:'prise', :'auteur') as avis \gset
select t.membre(:'discret');
select t.noter('nouvelle', null, 1.5) as nouvelle \gset

select t.membre(:'auteur');
select t.vaut(format('select count(*) from public.fiches where id = %L', :'nouvelle'), '1', 'une fiche neuve est visible des membres');
select t.vaut(format('select created_by from public.fiches where id = %L', :'nouvelle'), null, 'on ne sait pas qui a créé une fiche');
select t.vaut(format('select count(*) from public.fiches where created_by = %L', :'discret'), '0', 'on ne retrouve pas les fiches créées par quelqu''un');
select t.passe($$select * from public.fiches limit 1$$, 'lire toutes les colonnes d''une fiche marche toujours');
select t.refuse('select * from private.fiches_createurs', 'permission denied%', 'la table des créateurs est fermée');
select t.base();
select t.vaut(format('select user_id from private.fiches_createurs where fiche_id = %L', :'nouvelle'), :'discret', 'la base garde qui a créé la fiche');

select t.visiteur();
select t.vaut($$select string_agg(pseudo, ',' order by pseudo) from public.profiles where pseudo in ('auteur', 'proprio', 'discret', 'chef')$$, 'auteur', 'sans compte : seulement les auteurs d''avis visibles');
select t.refuse('select is_admin from public.profiles', 'permission denied%', 'sans compte : on ne sait pas qui est admin');
select t.refuse('select created_at from public.profiles', 'permission denied%', 'sans compte : ni la date des comptes');
select t.vaut(format('select compte_recent(a) from public.avis a where id = %L', :'avis'), 'false', 'sans compte : « Nouveau compte » marche toujours');
select t.vaut(format('select p.pseudo from public.avis a join public.profiles p on p.id = a.author_id where a.id = %L', :'avis'), 'auteur', 'sans compte : l''avis reste signé');
select t.refuse('select * from public.claims', 'permission denied%', 'sans compte : pas de demandes de récupération');
select t.refuse('select * from auth.users', 'permission denied%', 'sans compte : pas les e-mails');

select t.membre(:'auteur');
select t.refuse('select email from auth.users', 'permission denied%', 'un membre ne lit pas les e-mails');
select t.refuse(format('update public.profiles set is_admin = true where id = %L', :'auteur'), 'permission denied%', 'on ne se rend pas admin');
select t.refuse(format('insert into public.profiles (id, pseudo, is_admin) values (%L, ''autre'', true)', gen_random_uuid()), 'permission denied%', 'on ne crée pas de profil');
select t.refuse(format('update public.avis set note = 5 where id = %L', :'avis'), 'permission denied%', 'on ne modifie pas un avis hors des fonctions');
select t.refuse(format('insert into public.avis (fiche_id, author_id, note, role) values (%L, %L, 5, ''coloc'')', :'nouvelle', :'discret'), 'permission denied%', 'on n''écrit pas d''avis au nom d''un autre');
select t.refuse(format('update public.fiches set owner_id = %L', :'auteur'), 'permission denied%', 'on ne s''attribue pas une fiche');
select t.refuse(format('insert into public.signalements (avis_id, motif, reporter_id) values (%L, ''faux'', %L)', :'avis', :'discret'), '%row-level security%', 'on ne signale pas au nom d''un autre');
select t.refuse(format('insert into public.blocages (bloqueur_id, bloque_id) values (%L, %L)', :'discret', :'proprio'), '%row-level security%', 'on ne bloque pas au nom d''un autre');
select t.refuse(format('insert into public.reponses (avis_id, texte) values (%L, ''x'')', :'avis'), '%row-level security%', 'seule la personne notée répond');
select t.membre(:'discret');
select t.vaut(format('with d as (delete from public.avis where id = %L returning 1) select count(*) from d', :'avis'), '0', 'on ne supprime pas l''avis d''un autre');
select t.vaut(format('with d as (delete from public.fiches where id = %L returning 1) select count(*) from d', :'prise'), '0', 'on ne supprime pas une fiche');
select t.refuse(format('select public.supprimer_ma_fiche(%L)', :'prise'), 'interdit', 'ni celle d''un autre par la fonction');
select t.refuse(format('select public.regler_top(%L, true)', :'prise'), 'interdit', 'on ne règle pas le top d''un autre');
select t.membre(:'proprio');
select t.passe(format('insert into public.reponses (avis_id, texte) values (%L, ''Merci'') on conflict (avis_id) do update set avis_id = excluded.avis_id, texte = excluded.texte', :'avis'), 'la personne notée répond');
select t.passe(format('insert into public.reponses (avis_id, texte) values (%L, ''Merci !'') on conflict (avis_id) do update set avis_id = excluded.avis_id, texte = excluded.texte', :'avis'), 'et corrige sa réponse');
select t.refuse(format('select t.noter(null, %L, 5)', :'prise'), 'auto_avis', 'on ne se note pas soi-même');
