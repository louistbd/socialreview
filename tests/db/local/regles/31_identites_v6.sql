-- L'API ne relie pas une fiche à un compte, et ne dit rien des comptes que leur pseudo.
select t.compte('auteur') as auteur, t.compte('titulaire') as tit, t.compte('curieux') as cur, t.compte('chef', true) as chef \gset
select t.fiche('prise', :'tit') as f, t.fiche('libre') as g, t.fiche('aucurieux', :'cur') as h \gset
select t.avis(:'f', :'auteur') as a, t.avis(:'g', :'tit') as b, t.avis(:'h', :'tit', 5) as c \gset
update public.fiches set dans_le_top = true;
insert into public.palmares (mois, role, rang, fiche_id, moyenne, nb, score) values ('2026-01-01', 'coloc', 1, :'f', 5, 5, 5);
insert into public.reponses values (:'a', 'Merci');

create function pg_temp.fermees(p_qui text) returns void language plpgsql as $$
declare q text;
begin
  foreach q in array array['select owner_id from public.fiches', 'select created_by from public.fiches', 'select * from public.fiches',
    'select id from public.fiches order by owner_id', 'select id from public.fiches where owner_id is not null',
    'select f.id, p.pseudo from public.fiches f join public.profiles p on p.id = f.owner_id',
    'select is_admin from public.profiles', 'select created_at from public.profiles', 'select id from public.profiles where is_admin'] loop
    perform t.refuse(q, 'permission denied%', p_qui || ' : ' || q);
  end loop;
end $$;
select t.visiteur(); select pg_temp.fermees('sans compte');
select t.refuse('select public.mes_fiches()', 'permission denied%', 'sans compte : mes_fiches fermée');
select t.vaut($$select string_agg(insta, ',' order by insta) from public.fiches where recuperee and insta in ('prise', 'libre', 'aucurieux')$$, 'aucurieux,prise', 'sans compte : les fiches récupérées');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'a'), '1', 'sans compte : la réponse se lit');
select t.vaut('select count(*) from public.palmares where mois = ''2026-01-01''', '1', 'sans compte : le palmarès aussi');
select t.vaut('select count(*) > 0 from public.a_la_une() where insta = ''prise''', 'true', 'sans compte : à la une aussi');
select t.membre(:'cur'); select pg_temp.fermees('membre');
select t.vaut('select string_agg(x::text, '','') from public.mes_fiches() x', :'h', 'mes fiches : les miennes seulement');
select t.vaut('select public.admin_moi()', 'false', 'admin_moi : non');
select t.vaut(format('select recuperee from public.fiches where id = %L', :'g'), 'false', 'une fiche libre se voit comme telle');
select t.membre(:'chef'); select pg_temp.fermees('admin'); select t.vaut('select public.admin_moi()', 'true', 'admin_moi : oui');

-- Aucune réponse de l'API lue par un tiers ne contient à la fois la fiche et l'identifiant ou le pseudo de son titulaire.
create temp table lu (quoi text, ligne text); grant all on lu to public;
create function pg_temp.tout_lire(f uuid) returns void language plpgsql as $$
begin
  delete from lu;
  insert into lu select 'top', x::text from public.top_du_mois('coloc') x;
  insert into lu select 'une', x::text from public.a_la_une() x;
  insert into lu select 'palmares', x::text from public.palmares x;
  insert into lu select 'reponses', x::text from public.reponses x;
  insert into lu select 'avis', x::text from public.avis x;
  insert into lu select 'stats', x::text from public.fiche_stats x;
  insert into lu select 'fiches', row(id, nom, insta, region, ville_id, adulte, dans_le_top, created_at, recuperee)::text from public.fiches;
end $$;
select t.visiteur(); select pg_temp.tout_lire(:'f');
select t.vaut(format('select count(*) from lu where ligne like ''%%%s%%'' and (ligne like ''%%%s%%'' or ligne like ''%%titulaire%%'')', :'f', :'tit'), '0', 'sans compte : aucun lien fiche et titulaire');
select t.vaut(format('select count(*) > 2 from lu where ligne like ''%%%s%%''', :'f'), 'true', 'témoin : la fiche est bien dans ces réponses');
select t.membre(:'cur'); select pg_temp.tout_lire(:'f'); insert into lu select 'donnees', public.mes_donnees()::text;
select t.vaut(format('select count(*) from lu where quoi <> ''donnees'' and ligne like ''%%%s%%'' and (ligne like ''%%%s%%'' or ligne like ''%%titulaire%%'')', :'f', :'tit'), '0', 'membre : aucun lien non plus');
select t.vaut(format('select ligne like ''%%%s%%'' from lu where quoi = ''donnees''', :'f'), 'false', 'mes données : rien sur la fiche d''un autre');

-- Écrire marche comme avant
select t.membre(:'tit');
select t.passe(format('insert into public.reponses (avis_id, texte) values (%L, ''Merci !'') on conflict (avis_id) do update set avis_id = excluded.avis_id, texte = excluded.texte', :'a'), 'le titulaire répond');
select t.refuse(format('select t.noter(null, %L)', :'f'), 'auto_avis', 'il ne se note pas');
select t.membre(:'cur');
select t.refuse(format('insert into public.reponses (avis_id, texte) values (%L, ''x'')', :'b'), '%row-level security%', 'un autre ne répond pas');
select t.membre(:'chef'); select public.expulser(:'tit');
select t.membre(:'cur'); select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'a'), '0', 'titulaire expulsé : ses réponses disparaissent');
select t.base(); select t.passe(format('delete from auth.users where id = %L', :'tit'), 'compte supprimé');
select t.vaut(format('select recuperee from public.fiches where id = %L', :'f'), 'false', 'la fiche suit');
