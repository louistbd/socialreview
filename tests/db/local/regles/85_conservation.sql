-- Durées de conservation : 12 mois pour les signalements traités, 1 an pour l'archive.
select t.compte('auteur') as auteur, t.compte('sig1') as s1, t.compte('chef', true) as chef \gset
select t.fiche('cible') as f \gset
select t.avis(:'f', :'auteur') as a \gset
insert into public.signalements (avis_id, motif, detail, reporter_id, statut, traite_le, created_at) values
  (:'a', 'faux', 'vieux', :'s1', 'rejete', now() - interval '13 months', now() - interval '14 months'),
  (:'a', 'faux', 'sans date', :'s1', 'rejete', null, now() - interval '13 months'),
  (:'a', 'faux', 'récent', :'s1', 'rejete', now() - interval '11 months', now() - interval '14 months'),
  (:'a', 'mineur', 'attente', :'s1', 'en_attente', null, now() - interval '11 months'),
  (:'a', 'mineur', 'oublié', :'s1', 'en_attente', null, now() - interval '13 months'),
  (:'a', 'danger', 'danger oublié', :'s1', 'en_attente', null, now() - interval '13 months');
insert into public.archives (type, objet_id, contenu, retire_le) values
  ('avis', gen_random_uuid(), '{"x": "vieille"}', now() - interval '13 months'), ('avis', gen_random_uuid(), '{"x": "récente"}', now() - interval '11 months');
insert into private.actions (user_id, action, fait_le) values (:'s1', 'avis', now() - interval '3 days'), (:'s1', 'avis', now());
select private.purger();
select t.vaut('select string_agg(detail, '','' order by detail) from public.signalements where detail is not null and avis_id = ''' || :'a' || '''', 'attente,récent', 'signalements effacés 12 mois après leur traitement, ou après leur envoi s''ils n''ont jamais été traités');
select t.vaut($$select string_agg(contenu ->> 'x', ',') from public.archives where contenu ? 'x'$$, 'récente', 'l''archive est effacée après 1 an');
select t.vaut(format('select count(*) from private.actions where user_id = %L and action = ''avis''', :'s1'), '1', 'le compteur d''actions est effacé après 2 jours');
select t.vaut($$select command from cron.job where jobname = 'purger-moderation' and schedule = '15 5 * * *'$$, 'select private.purger()', 'la purge est planifiée chaque jour');

-- Retrait par l'admin : la trace part à l'archive
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'danger', :'s1') returning id as sig \gset
select t.membre(:'chef');
select public.traiter_signalement(:'sig', true);
select t.vaut(format('select contenu ->> ''note'' from public.archives where objet_id = %L', :'a'), '4.0', 'un avis retiré est archivé');
