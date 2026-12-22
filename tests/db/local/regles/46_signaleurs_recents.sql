-- Masquage : un compte de moins de 3 jours au moment où il signale ne compte pas.
select t.compte('auteur') as auteur, t.compte('chef', true) as chef, t.compte('sig1') as s1, t.compte('sig2') as s2,
       t.compte('sig3') as s3, t.compte('neuf1') as n1, t.compte('neuf2') as n2, t.compte('neuf3') as n3 \gset
update public.profiles set created_at = now() - interval '2 days 23 hours' where pseudo like 'neuf%';
select t.fiche('cible') as f \gset
select t.avis(:'f', :'auteur') as a, t.avis(:'f', :'auteur', 4, 'equipe') as b \gset
create function pg_temp.signaler(p_qui uuid, p_avis uuid, p_detail text default null) returns void language plpgsql as $$
begin
  perform t.membre(p_qui);
  insert into public.signalements (avis_id, motif, detail, reporter_id) values (p_avis, 'faux', p_detail, p_qui);
  perform t.base();
end $$;
create function pg_temp.masque(p uuid) returns text language sql as 'select masque::text from public.avis where id = p';

select pg_temp.signaler(:'n1', :'a'), pg_temp.signaler(:'n2', :'a'), pg_temp.signaler(:'n3', :'a');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'false', 'trois comptes tout neufs ne masquent pas un avis');
select t.membre(:'chef');
select t.vaut(format('select count(*) from public.signalements where avis_id = %L and statut = ''en_attente''', :'a'), '3', 'leurs signalements sont dans la file');
select t.base();
select pg_temp.signaler(:'s1', :'a'), pg_temp.signaler(:'s2', :'a');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'false', 'deux comptes établis et trois neufs non plus');
update public.profiles set created_at = now() - interval '3 days' where id = :'n3';
select pg_temp.signaler(:'n3', :'a', 'revu');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'true', 'à 3 jours pile, un nouveau signalement compte');

-- Rien d'existant n'est démasqué : les signalements d'avant comptent comme avant (signaleur_recent faux).
insert into public.signalements (avis_id, motif, reporter_id) values (:'b', 'faux', :'s1'), (:'b', 'faux', :'n1'), (:'b', 'faux', :'n2'), (:'b', 'faux', :'s2');
update public.signalements set signaleur_recent = false where avis_id = :'b';
update public.avis set masque = true where id = :'b';
select pg_temp.signaler(:'s3', :'b');
select t.vaut(format('select pg_temp.masque(%L)', :'b'), 'true', 'avis déjà masqué : un signalement de plus ne le démasque pas');
select t.membre(:'s3'); select public.supprimer_mon_compte();
select t.membre(:'n1'); select public.supprimer_mon_compte(); select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'b'), 'true', 'ni le départ de signaleurs s''il en reste trois');

-- Le départ d'un compte qui ne comptait pas ne démasque pas un avis masqué à la main ou par d'anciens signalements.
select t.avis(:'f', :'chef') as c \gset
insert into public.signalements (avis_id, motif, reporter_id) values (:'c', 'faux', :'s1'), (:'c', 'faux', :'s2'), (:'c', 'faux', :'n2');
update public.avis set masque = true where id = :'c';
select t.vaut(format('select count(*) from public.signalements where avis_id = %L and signaleur_recent', :'c'), '1', 'le compte neuf est repéré');
select t.membre(:'n2'); select public.supprimer_mon_compte(); select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'c'), 'true', 'son départ ne démasque pas l''avis');
