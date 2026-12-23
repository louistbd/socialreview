-- Chaque table face à chaque rôle : lignes lues, puis lignes modifiées ou effacées sans condition. Liste complète, voulue.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('membre') as membre, t.compte('banni') as banni, t.compte('chef', true) as chef \gset
delete from public.fiches; delete from public.archives; delete from public.claims; delete from public.signalements; delete from public.expulsions;
delete from public.palmares; delete from public.liens; delete from public.blocages;
select t.fiche('prise', :'proprio') as f, t.fiche('libre') as g \gset
select t.avis(:'f', :'auteur') as visible, t.avis(:'f', :'auteur', 1, 'equipe') as retarde, t.avis(:'g', :'auteur') as surlibre,
       t.avis(:'f', :'banni') as dubanni, t.avis(:'g', :'membre') as mien, t.avis(:'g', :'proprio') as duproprio \gset
insert into public.reponses values (:'visible', 'Merci');
insert into public.signalements (avis_id, motif, reporter_id) values (:'visible', 'faux', :'membre');
insert into public.claims (fiche_id, user_id, code) values (:'g', :'membre', 'ABC');
insert into public.liens (fiche_id, insta, propose_par) values (:'g', 'x', :'membre');
insert into public.blocages (bloqueur_id, bloque_id) values (:'membre', :'banni');
insert into public.utiles (avis_id, user_id) values (:'visible', :'membre');
insert into public.archives (type, objet_id, contenu) values ('avis', gen_random_uuid(), '{}');
insert into public.demandes_retrait (nom, courriel, motif) values ('x', 'a@b.ca', 'faux');
insert into public.retours (user_id, texte) values (:'membre', 'x');
insert into public.exclusions_top (fiche_id, mois) values (:'f', '2026-01-01');
insert into public.palmares (mois, role, rang, fiche_id, moyenne, nb, score) values ('2026-01-01', 'coloc', 1, :'f', 5, 5, 5);
insert into public.blocked_instas values ('retiree') on conflict do nothing;
select t.membre(:'chef'); select public.expulser(:'banni'); select t.base();
delete from public.archives where signalement is not null;

create temp table roles (r text, uid uuid);
insert into roles values ('anon', null), ('membre', :'membre'), ('auteur', :'auteur'), ('proprio', :'proprio'), ('banni', :'banni'), ('admin', :'chef');
create temp table essais (r text, tab text, op text, n text);
grant select, insert on essais, roles to public;
do $$
declare x record; tab text; op text; v int; res text;
begin
  for x in select * from roles loop
    for tab in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname not in ('villes', 'profiles') order by 1 loop
      foreach op in array array['lit', 'modifie', 'efface'] loop
        begin
          if x.uid is null then perform t.visiteur(); else perform t.membre(x.uid); end if;
          if op = 'lit' then execute format('select count(*) from public.%I', tab) into v;
          elsif op = 'efface' then execute format('delete from public.%I', tab); get diagnostics v = row_count;
          else
            -- Une colonne au hasard ne suffit pas : on essaie chacune.
            v := 0;
            for res in select attname from pg_attribute where attrelid = ('public.' || quote_ident(tab))::regclass and attnum > 0 and not attisdropped and attgenerated = '' loop
              declare w int; begin
                execute format('update public.%I set %I = %I', tab, res, res); get diagnostics w = row_count; v := greatest(v, w);
              exception when insufficient_privilege then null; end;
            end loop;
          end if;
          raise exception 'annuler' using errcode = 'P0099', detail = v::text;
        exception when insufficient_privilege then res := '0'; when sqlstate 'P0099' then res := v::text; end;
        perform t.base();
        insert into essais values (x.r, tab, op, res);
      end loop;
    end loop;
  end loop;
end $$;
select t.vaut(format($$select coalesce(string_agg(tab || ' ' || n, ', ' order by tab), '') from essais where r = %L and op = %L and n <> '0'$$, r, op), attendu, r || ' : ' || op)
from (values
  ('anon', 'lit', 'avis 1, fiches 1, reponses 1'), ('anon', 'modifie', ''), ('anon', 'efface', ''),
  ('membre', 'lit', 'avis 4, blocages 1, claims 1, fiches 2, reponses 1'), ('membre', 'modifie', ''), ('membre', 'efface', 'avis 1, blocages 1'),
  ('auteur', 'lit', 'avis 5, fiches 2, reponses 1'), ('auteur', 'modifie', ''), ('auteur', 'efface', 'avis 3'),
  ('proprio', 'lit', 'avis 4, fiches 2, reponses 1'), ('proprio', 'modifie', 'reponses 1'), ('proprio', 'efface', 'avis 1, reponses 1'),
  ('banni', 'lit', 'avis 5, fiches 2, reponses 1'), ('banni', 'modifie', ''), ('banni', 'efface', ''),
  ('admin', 'lit', 'archives 1, avis 6, claims 1, demandes_retrait 1, expulsions 1, fiches 2, liens 1, reponses 1, signalements 1'),
  ('admin', 'modifie', ''), ('admin', 'efface', 'avis 6, fiches 2, reponses 1')) a(r, op, attendu);

-- Chaque fonction de l'admin refuse tous les autres rôles, même avec des arguments vides.
create function pg_temp.appels() returns table (appel text) language sql as $$
  select format('select public.%I(%s)', p.proname, (select string_agg('null::' || format_type(a, null), ', ' order by o) from unnest(p.proargtypes::oid[]) with ordinality u(a, o)))
  from pg_proc p where pronamespace = 'public'::regnamespace
    and proname in ('a_surveiller', 'exclure_du_top', 'expulser', 'figer_palmares', 'lister_retours', 'marquer_retour_lu', 'purger', 'traiter_demande_retrait', 'traiter_signalement', 'valider_claim', 'valider_lien') $$;
create temp table appels as select * from pg_temp.appels();
select t.vaut('select count(*) from appels', '11', 'onze fonctions d''admin');
do $$
declare x record; a text;
begin
  for x in select * from roles where r <> 'admin' loop
    for a in select appel from appels loop
      if x.uid is null then perform t.visiteur(); else perform t.membre(x.uid); end if;
      perform t.refuse(a, case when x.uid is null then 'permission denied%' else 'interdit' end, x.r || ' : ' || a);
      perform t.base();
    end loop;
  end loop;
end $$;

-- Sans compte, une fiche non récupérée et une fiche qui n'existe pas donnent la même chose.
select t.visiteur();
select t.vaut(format('select (select count(*) from public.%1$s(%2$L)) = (select count(*) from public.%1$s(gen_random_uuid()))
  and (select coalesce(sum(nb), 0) from public.%1$s(%2$L)) = 0', fn, :'g'), 'true', 'aucune différence : ' || fn)
from unnest(array['stats_par_role', 'qualites_de', 'repartition_de']) fn;
select t.vaut(format('select count(*) from public.%s where %s = %L', tab, col, :'g'), '0', 'rien sur une fiche non récupérée : ' || tab)
from (values ('fiches', 'id'), ('avis', 'fiche_id'), ('fiche_stats', 'fiche_id'), ('palmares', 'fiche_id')) x(tab, col);

-- Compte supprimé : son identifiant ne reste nulle part (l'archive d'un avis retiré et une expulsion mis à part).
select t.membre(:'membre'); select public.mes_donnees(); select public.supprimer_mon_compte(); select t.base();
create temp table restes (tab text, n int);
do $$
declare x record; v int; u text := (select uid::text from roles where r = 'membre');
begin
  for x in select c.oid::regclass as tab from pg_class c where relnamespace in ('public'::regnamespace, 'private'::regnamespace, 'auth'::regnamespace) and relkind = 'r' loop
    execute format('select count(*) from %s q where q::text like %L', x.tab, '%' || u || '%') into v;
    insert into restes values (x.tab::text, v);
  end loop;
end $$;
select t.vaut($$select string_agg(tab, ', ') from restes where n > 0$$, null, 'compte supprimé : identifiant effacé partout');
