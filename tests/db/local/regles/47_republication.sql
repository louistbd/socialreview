-- Republication après un masquage ou une décision de l'admin.
select t.compte('auteur') as m, t.compte('autre') as o, t.compte('chef', true) as chef, t.compte('sig1') as s1, t.compte('sig2') as s2, t.compte('sig3') as s3 \gset
select t.fiche('cible') as f, t.fiche('voisine') as g \gset
create function pg_temp.etat(p uuid, a uuid) returns text language sql as 'select string_agg(masque::text, '','') from public.avis where fiche_id = p and author_id = a';

select t.membre(:'m'); select t.noter('cible', :'f');
select t.passe('delete from public.avis', 'supprimer un avis visible');
select t.noter('cible', :'f'); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'m'), 'false', 'puis le republier : il reste visible');

insert into public.signalements (avis_id, motif, reporter_id) select a.id, 'faux', r from public.avis a, unnest(array[:'s1', :'s2', :'s3']::uuid[]) r where a.fiche_id = :'f';
select t.membre(:'m'); delete from public.avis; select t.noter('cible', :'f', 5, 'equipe'); select t.noter('voisine', :'g'); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'m'), 'true', 'avis masqué, supprimé puis republié : il naît masqué, même dans un autre rôle');
select t.vaut(format('select pg_temp.etat(%L, %L)', :'g', :'m'), 'false', 'les autres fiches ne sont pas touchées');
select t.membre(:'m');
select t.vaut(format('select count(*) from public.avis where fiche_id = %L and masque', :'f'), '1', 'son auteur le voit');
select t.membre(:'chef');
insert into public.signalements (avis_id, motif, detail, reporter_id) select id, 'autre', 'démasquer', :'chef' from public.avis where fiche_id = :'f' returning id as sig \gset
select public.traiter_signalement(:'sig', false); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'m'), 'false', 'l''admin peut le remettre en ligne');

-- Retiré par l'admin
select t.membre(:'o'); select t.noter('cible', :'f'); select t.membre(:'s1');
insert into public.signalements (avis_id, motif, reporter_id) select id, 'faux', :'s1' from public.avis where author_id = :'o';
select t.base(); select id as sig from public.signalements where avis_id in (select id from public.avis where author_id = :'o') \gset
select t.membre(:'chef'); select public.traiter_signalement(:'sig', true);
select t.membre(:'o'); select t.noter('cible', :'f'); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'o'), 'true', 'avis retiré par l''admin puis republié : il naît masqué');
delete from public.avis where author_id = :'o'; 
update public.archives set retire_le = now() - interval '31 days';
update private.actions set fait_le = now() - interval '29 days' where action like 'masque:%';
select private.purger();
select t.membre(:'o'); select t.noter('cible', :'f'); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'o'), 'true', 'après 29 jours encore');
delete from public.avis where author_id = :'o';
update private.actions set fait_le = now() - interval '31 days' where action like 'masque:%';
select private.purger();
select t.vaut($$select count(*) from private.actions where action like 'masque:%'$$, '0', 'la trace est effacée après 30 jours');
select t.membre(:'o'); select t.noter('cible', :'f'); select t.base();
select t.vaut(format('select pg_temp.etat(%L, %L)', :'f', :'o'), 'false', 'et l''avis passe de nouveau');

-- Suppressions en cascade
update public.avis set masque = true;
select t.membre(:'m'); select t.passe('select public.supprimer_mon_compte()', 'un auteur masqué supprime son compte');
select t.base(); select t.passe(format('delete from public.fiches where id = %L', :'f'), 'une fiche avec un avis masqué disparaît');
