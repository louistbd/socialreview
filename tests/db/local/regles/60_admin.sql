-- Actions et tables réservées à l'admin.
select t.compte('membre') as membre, t.compte('victime') as victime, t.compte('chef', true) as chef \gset
select t.fiche('prise', :'victime') as f \gset
select t.membre(:'membre');
select t.refuse(x, 'interdit', 'réservé à l''admin : ' || x) from unnest(array[
  'select public.expulser(gen_random_uuid())', 'select public.purger()', 'select public.figer_palmares()',
  'select public.a_surveiller()', 'select public.exclure_du_top(gen_random_uuid(), true)',
  'select public.traiter_signalement(gen_random_uuid(), true)', 'select public.valider_claim(gen_random_uuid(), true)',
  'select public.valider_lien(gen_random_uuid(), true)']) x;
select t.base();
insert into public.archives (type, objet_id, contenu) values ('avis', gen_random_uuid(), '{}');
insert into public.expulsions (user_id) values (gen_random_uuid());
select t.membre(:'membre');
select t.vaut('select count(*) from public.archives', '0', 'un membre ne lit pas l''archive');
select t.vaut('select count(*) from public.expulsions', '0', 'ni les expulsions');
select t.refuse('select * from public.emails_bannis', 'permission denied%', 'ni les e-mails bannis');
select t.refuse('select * from public.blocked_instas', 'permission denied%', 'ni les @ bloqués');
select t.refuse('select * from public.utiles', 'permission denied%', 'ni qui a voté');
select t.refuse('select private.relier(gen_random_uuid(), ''x'')', 'permission denied%', 'pas de fusion directe');
select t.refuse('select private.noter_role(null, null, null, null, true, 5, null, ''coloc'', null, null)', 'permission denied%', 'pas d''appel aux fonctions internes');
select t.visiteur();
select t.refuse(x, 'permission denied%', 'sans compte : ' || x) from unnest(array[
  'select t.noter(''x'')', 'select public.expulser(gen_random_uuid())', 'select public.supprimer_mon_compte()',
  'select public.purger()', 'select public.demander_claim(gen_random_uuid())', 'select public.contester(gen_random_uuid(), ''faux'', null)',
  'select public.utile(gen_random_uuid(), true)']) x;
select t.membre(:'chef');
select t.passe('select public.purger()', 'l''admin purge');
select t.vaut('select count(*) > 0 from public.archives', 'true', 'l''admin lit l''archive');
