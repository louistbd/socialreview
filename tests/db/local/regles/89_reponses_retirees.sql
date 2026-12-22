-- Une réponse retirée par la modération reste 1 an dans l'archive ; les autres effacements n'y laissent rien.
select t.compte('auteur') as auteur, t.compte('titulaire') as tit, t.compte('temoin') as s1, t.compte('chef', true) as chef \gset
select t.fiche('prise', :'tit') as f, t.fiche('duchef', :'chef') as g \gset
select t.avis(:'f', :'auteur') as a, t.avis(:'f', :'s1') as b, t.avis(:'g', :'auteur') as c \gset
insert into public.reponses (avis_id, texte) values (:'a', repeat('é😀 mot ', 40)), (:'b', 'Autre'), (:'c', 'Du chef');
-- Comme l'appli : la citation est coupée à 180.
insert into public.signalements (fiche_id, motif, detail, reporter_id) values
  (:'f', 'autre', '[Réponse] sous l''avis de auteur : « ' || left(repeat('é😀 mot ', 40), 150) || '… » Raison : insulte', :'s1'),
  (:'f', 'autre', '[Réponse] sous l''avis de temoin : « Autre » Raison : non', :'s1'), (:'f', 'faux', 'la fiche', :'s1');

select t.membre(:'chef');
select t.passe(format('delete from public.reponses where avis_id = %L returning avis_id', :'a'), 'l''admin retire une réponse');
select t.vaut(format('select type || (contenu ->> ''texte'' = repeat(''é😀 mot '', 40)) || (contenu ->> ''owner_id'' = %L) || (retire_par = %L) from public.archives where objet_id = %L', :'tit', :'chef', :'a'), 'reponsetruetruetrue', 'elle est archivée, avec qui et par qui');
select t.vaut(format('select (signalement ->> ''detail'') like ''%%insulte'' and jsonb_array_length(contenu -> ''signalements'') = 1 from public.archives where objet_id = %L', :'a'), 'true', 'avec le signalement qui la visait, et lui seul');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a'), '1', 'l''avis reste');
delete from public.reponses where avis_id = :'c';
select t.vaut(format('select count(*) from public.archives where objet_id = %L', :'c'), '0', 'sa propre réponse : rien');

select t.membre(:'tit');
select t.vaut('select public.mes_donnees() #>> ''{archives,reponses_retirees,0,avis_id}''', :'a', 'mes données : ma réponse retirée');
select t.vaut('select public.mes_donnees()::text ~ ''insulte''', 'false', 'sans le signalement');
delete from public.reponses where avis_id = :'b';
select t.membre(:'auteur'); select t.vaut('select public.mes_donnees() #>> ''{archives,reponses_retirees}''', '[]', 'un autre n''y voit rien');
select t.base(); select t.vaut(format('select count(*) from public.archives where objet_id = %L', :'b'), '0', 'effacée par son auteur : rien');
insert into public.reponses (avis_id, texte) values (:'b', 'Autre'); delete from public.reponses where avis_id = :'b';
select t.vaut(format('select count(*) from public.archives where objet_id = %L', :'b'), '0', 'effacée hors de l''appli, sans admin connecté : rien');

-- L'avis, retiré ou supprimé avec sa réponse : pas de seconde archive
insert into public.reponses (avis_id, texte) values (:'a', 'Encore'), (:'b', 'Encore');
insert into public.signalements (avis_id, motif, reporter_id) values (:'b', 'faux', :'auteur') returning id as sig \gset
select t.membre(:'chef'); select public.traiter_signalement(:'sig', true);
select t.vaut(format('select string_agg(type, '','') from public.archives where objet_id = %L', :'b'), 'avis', 'avis retiré : une archive, pas deux');
select t.membre(:'auteur'); delete from public.avis where id = :'a';
select t.base(); select t.vaut(format('select count(*) from public.archives where objet_id = %L', :'a'), '1', 'avis supprimé par son auteur : rien de plus');

-- Départ du signaleur, départ du titulaire, 1 an
select t.membre(:'s1'); select t.passe('select public.supprimer_mon_compte()', 'le signaleur part');
select t.base(); select t.vaut(format('select count(*) from public.archives where type = ''reponse'' and (contenu::text || signalement::text) like ''%%%s%%''', :'s1'), '0', 'son identifiant a quitté l''archive');
select t.membre(:'tit'); select t.passe('select public.supprimer_mon_compte()', 'le titulaire part');
select t.base(); select t.vaut('select count(*) from public.archives where type = ''reponse''', '1', 'l''archive reste');
update public.archives set retire_le = now() - interval '13 months' where type = 'reponse';
select private.purger();
select t.vaut('select count(*) from public.archives where type = ''reponse''', '0', 'effacée après 1 an');
