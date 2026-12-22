-- Les données d'avant la v5 (02_donnees_v4.sql) sont bien reprises.
select t.vaut('select count(*) from public.fiches where created_by is not null', '0', 'les anciens créateurs ne sont plus dans fiches');
select t.vaut($$select count(*) from private.fiches_createurs where user_id = '00000000-0000-0000-0000-000000000001'$$, '2', 'ils sont gardés à part');
select t.vaut($$select masque from public.avis where id = '00000000-0000-0000-0000-0000000000a1'$$, 'true', 'un avis masqué avec 3 signalements en attente le reste');
select t.vaut($$select masque from public.avis where id = '00000000-0000-0000-0000-0000000000a2'$$, 'true', 'un avis masqué à la main le reste aussi');
select t.vaut($$select owner_id from public.fiches where insta = 'ancienne_fiche2'$$, '00000000-0000-0000-0000-000000000002', 'les fiches récupérées le restent');
