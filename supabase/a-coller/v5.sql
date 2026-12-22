-- Avisé v5 : les 4 corrections en un seul texte, à coller dans Supabase (SQL Editor), puis Run.
-- Tout passe, ou rien ne change. Le relancer par erreur est sans danger : il s'arrête tout de suite.
begin;

do $verif$
begin
  if 'é' <> chr(233) then
    raise exception 'ARRET, rien n''a change : les accents ont ete abimes pendant la copie.';
  end if;
  if to_regclass('private.actions') is not null or to_regclass('private.fiches_createurs') is not null then
    raise exception 'ARRET, rien n''a change : ces corrections sont deja dans la base.';
  end if;
  if not exists (select 1 from pg_proc where proname = 'noter_v4' and pronamespace = 'public'::regnamespace) then
    raise exception 'ARRET, rien n''a change : la version 4 n''est pas dans cette base (mauvais projet ?).';
  end if;
end $verif$;

-- ===== 20261222100000_v5_droits.sql =====
-- v5, sécurité 1/3 : droits d'écriture au plus juste, identités. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/10_catalogue.sql et 30_identites.sql.

-- 1. Droits d'écriture : seulement ce que l'appli fait. La sécurité par ligne reste la première barrière.
revoke insert, update, delete on all tables in schema public from anon;
revoke all on public.blocages, public.liens from anon;
revoke insert, update, delete on public.villes, public.liens, public.fiche_stats from authenticated;
revoke insert, update on public.blocages, public.reponses from authenticated;
grant insert (bloqueur_id, bloque_id) on public.blocages to authenticated;
grant insert (avis_id, texte), update (avis_id, texte) on public.reponses to authenticated; -- upsert de l'appli
-- Les prochaines tables ne sont ouvertes qu'avec un « grant » explicite.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;

-- 2. Profils : sans compte, on lit le pseudo des auteurs d'avis visibles, rien d'autre.
drop policy "lecture publique" on public.profiles;
create policy "connecté : tous" on public.profiles for select to authenticated using (true);
create policy "sans compte : auteurs d'avis visibles" on public.profiles for select to anon
  using (exists (select 1 from public.avis a where a.author_id = profiles.id));
revoke select on public.profiles from anon;
grant select (id, pseudo) on public.profiles to anon;

-- « Nouveau compte » lit la date du compte à la place du visiteur.
create or replace function public.compte_recent(public.avis) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select created_at > now() - interval '7 days' from public.profiles where id = $1.author_id), false)
$$;

-- 3. Qui a créé une fiche : gardé pour la modération, hors de l'API. La colonne fiches.created_by reste
--    (l'appli lit parfois toutes les colonnes) mais elle est toujours vide.
create table private.fiches_createurs (
  fiche_id uuid primary key references public.fiches on delete cascade,
  user_id uuid not null references public.profiles on delete cascade
);
create index fiches_createurs_user_id_idx on private.fiches_createurs (user_id);
alter table private.fiches_createurs enable row level security;

create function private.ranger_createur() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.fiches_createurs (fiche_id, user_id) values (new.id, new.created_by)
    on conflict (fiche_id) do update set user_id = excluded.user_id;
  update public.fiches set created_by = null where id = new.id;
  return null;
end $$;
create trigger ranger_createur after insert or update of created_by on public.fiches
  for each row when (new.created_by is not null) execute function private.ranger_createur();

insert into private.fiches_createurs (fiche_id, user_id)
  select id, created_by from public.fiches where created_by is not null;
update public.fiches set created_by = null where created_by is not null;

revoke all on private.fiches_createurs from anon, authenticated;
grant all on private.fiches_createurs to service_role;
revoke execute on function private.ranger_createur() from public, anon, authenticated;

-- ===== 20261222100001_v5_moderation.sql =====
-- v5, sécurité 2/3 : masquage, réponses, récupération. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/40_moderation.sql et 50_recuperation.sql.

-- 1. Masquage : 3 signaleurs dont l'admin n'a pas déjà rejeté le signalement pour cette version de l'avis,
--    ou auteur expulsé.
create or replace function private.doit_masquer(p_avis_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(distinct s.reporter_id) >= 3 from public.signalements s
          where s.avis_id = a.id and s.statut = 'en_attente' and not s.conteste
            and not exists (select 1 from public.signalements r
                            where r.avis_id = a.id and r.reporter_id = s.reporter_id and r.statut = 'rejete'
                              and not r.conteste and coalesce(r.traite_le, r.created_at) >= a.updated_at))
      or private.expulse(a.author_id)
  from public.avis a where a.id = p_avis_id
$$;

-- Le masquage suit aussi les signalements en attente qui disparaissent (compte du signaleur supprimé).
create function private.maj_masque_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.avis set masque = private.doit_masquer(id) where id = old.avis_id;
  return null;
end $$;
create trigger maj_masque_retrait after delete on public.signalements
  for each row when (old.avis_id is not null and old.statut = 'en_attente' and not old.conteste)
  execute function private.maj_masque_retrait();
revoke execute on function private.maj_masque_retrait() from public, anon, authenticated;

-- 2. Réponses : masquées avec leur avis (déjà le cas) et quand leur auteur est expulsé ; l'admin peut en
--    retirer une sans retirer l'avis.
drop policy "lecture : avis visible et non masqué" on public.reponses;
create policy "lecture : avis visible et non masqué" on public.reponses for select to anon, authenticated
  using ((select private.is_admin())
         or exists (select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
                    where a.id = avis_id and not a.masque and not private.expulse(f.owner_id)));
create policy "admin supprime" on public.reponses for delete to authenticated
  using ((select private.is_admin()));

-- 3. Une demande de récupération porte sur un seul @Insta : en changer crée une nouvelle demande, avec un
--    nouveau code, et retire l'ancienne.
create or replace function public.demander_claim(p_fiche_id uuid, p_insta text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_insta text := private.insta_propre(p_insta);
  v_fiche public.fiches;
  v_code text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if private.expulse(v_uid) then raise exception 'expulse'; end if;
  select * into v_fiche from public.fiches where id = p_fiche_id and owner_id is null;
  if not found then raise exception 'non_recuperable'; end if;
  if v_fiche.insta is not null then
    v_insta := null; -- la preuve se fait sur l'@Insta de la fiche
  elsif v_insta is null then
    raise exception 'insta_requis';
  elsif exists (select 1 from public.blocked_instas where insta = v_insta) then
    raise exception 'fiche_bloquee';
  end if;

  select code into v_code from public.claims
  where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente' and insta is not distinct from v_insta;
  if v_code is null then
    delete from public.claims where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente';
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    insert into public.claims (fiche_id, user_id, code, insta) values (p_fiche_id, v_uid, v_code, v_insta);
  end if;
  return v_code;
end $$;

-- ===== 20261222100002_v5_limites.sql =====
-- v5, sécurité 3/3 : limites par compte et par 24 h. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/70_limites.sql et 85_conservation.sql.

-- Compteur d'actions, effacé après 2 jours. Il compte ce qui a été fait, même si c'est supprimé ensuite.
create table private.actions (
  user_id uuid not null references public.profiles on delete cascade,
  action text not null,
  fait_le timestamptz not null default now()
);
create index actions_user_id_idx on private.actions (user_id, action, fait_le);
create index actions_fait_le_idx on private.actions (fait_le);
alter table private.actions enable row level security;
insert into private.actions (user_id, action, fait_le)
  select author_id, 'avis', created_at from public.avis where created_at > now() - interval '24 hours';

-- « rate limit » est déjà traduit par l'appli (src/lib/erreurs.ts) : « Trop de tentatives, réessaie… ».
create function private.limiter(p_user uuid, p_action text, p_max int, p_erreur text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Un envoi à la fois par compte : deux envois simultanés ne passent pas tous les deux.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if (select count(*) from private.actions
      where user_id = p_user and action = p_action and fait_le > now() - interval '24 hours') >= p_max then
    raise exception '%', coalesce(p_erreur, 'rate limit (' || p_action || ')');
  end if;
  insert into private.actions (user_id, action) values (p_user, p_action);
end $$;

-- Avis (et donc fiches, créées avec leur premier avis) : 10 nouveaux. Modifier le sien ne compte pas.
create or replace function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(new.author_id) then raise exception 'expulse'; end if;
  if exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
             where f.id = new.fiche_id and b.bloque_id = new.author_id) then
    raise exception 'bloque';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text, 0));
  if not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
                 and role is not distinct from new.role) then
    if new.role is not null
       and (select count(*) from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
            and role is not null) >= 2 then
      raise exception 'trop_de_roles';
    end if;
    perform private.limiter(new.author_id, 'avis', 10, 'limite_jour');
  end if;
  return new;
end $$;

-- Signalements : 20, et 20 de plus pour « danger ». Contestations : 20. Le même envoi répété est ignoré.
create function private.signalement_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.conteste and exists (
    select 1 from public.signalements s
    where s.reporter_id = new.reporter_id and s.statut = 'en_attente' and not s.conteste and s.motif = new.motif
      and s.avis_id is not distinct from new.avis_id and s.fiche_id is not distinct from new.fiche_id
      and s.detail is not distinct from new.detail) then
    return null;
  end if;
  perform private.limiter(new.reporter_id,
    case when new.conteste then 'contestation' when new.motif = 'danger' then 'danger' else 'signalement' end, 20);
  return new;
end $$;
create trigger signalement_controle before insert on public.signalements
  for each row when (new.statut = 'en_attente') execute function private.signalement_controle();

-- Liens nom / @Insta proposés : 5. Reproposer le même ne compte pas.
create function private.lien_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.liens
             where fiche_id = new.fiche_id and insta = new.insta and statut = 'en_attente') then
    return null;
  end if;
  perform private.limiter(new.propose_par, 'lien', 5);
  return new;
end $$;
create trigger lien_controle before insert on public.liens
  for each row execute function private.lien_controle();

-- Le reste : arguments = colonne du compte, nom de l'action, maximum.
create function private.limite_simple() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limiter((to_jsonb(new) ->> tg_argv[0])::uuid, tg_argv[1], tg_argv[2]::int);
  return new;
end $$;
create trigger limite_simple before insert on public.claims
  for each row execute function private.limite_simple('user_id', 'recuperation', '5');
create trigger limite_simple before insert on public.blocages
  for each row execute function private.limite_simple('bloqueur_id', 'blocage', '50');
create trigger limite_simple before insert on public.utiles
  for each row execute function private.limite_simple('user_id', 'vote', '200');

-- La purge quotidienne efface aussi le compteur.
create or replace function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '12 months';
  delete from private.actions where fait_le < now() - interval '2 days';
end $$;

revoke all on private.actions from anon, authenticated;
grant all on private.actions to service_role;
revoke execute on function private.limiter(uuid, text, int, text), private.signalement_controle(),
  private.lien_controle(), private.limite_simple() from public, anon, authenticated;
grant execute on all functions in schema private to service_role;

-- ===== 20261222110000_v5_filtre_mots.sql =====
-- Le filtre refusait des avis tout à fait normaux : « le loyer arrivait en retard », « il sortait les ordures »,
-- « 1 place de parking », « 12 côté cour ». Additive : aucune donnée d'avis ne change.

-- « retard » est surtout un mot français ; « ordure » n'est une insulte qu'en visant quelqu'un.
delete from private.mots_interdits where mot in ('retard', 'ordure');
insert into private.mots_interdits (mot) values
  ('retarded'), ('quelle ordure'), ('une ordure'), ('cette ordure'), ('sale ordure'), ('grosse ordure'), ('vraie ordure')
on conflict do nothing;

-- « place » et « côte » ne comptent comme une adresse que suivis d'un nom (« 12 place de la Gare », « 8 côte du Palais »).
create or replace function private.info_privee(t text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(private.sans_accents(regexp_replace(t, 'côté', '-', 'gi')), '') ~ (
    '(^|[^0-9])(\+?1[\s.-]?)?\(?[2-9][0-9]{2}\)?[\s.-]?[0-9]{3}[\s.-]?[0-9]{4}([^0-9]|$)'
    || '|(^|[^0-9])(\+33[\s.-]?|0033[\s.-]?|0)[1-9]([\s.-]?[0-9]{2}){4}([^0-9]|$)'
    || '|\m[0-9]{1,5}(\s?(bis|ter))?,?\s+(rue|avenue|ave|av|boulevard|boul|bd|chemin|rang|route|impasse|allee'
    || '|quai|montee|croissant|terrasse|promenade|street|road'
    || '|place(?=\s+[a-z])(?!\s+(de\s+(parking|stationnement|garage)|pour|libre|dans|en|au|sur|et|a)\M)'
    || '|cote(?=\s+[a-z])(?!\s+(cour|rue|jardin|nord|sud|est|ouest)\M))\M')
$$;

-- Note ces 4 corrections dans l'historique de Supabase, s'il existe, pour qu'elles ne soient pas rejouées.
do $histo$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name) values
    ('20261222100000', 'v5_droits'),
    ('20261222100001', 'v5_moderation'),
    ('20261222100002', 'v5_limites'),
    ('20261222110000', 'v5_filtre_mots')
    on conflict do nothing;
  end if;
end $histo$;

commit;

select 'C''est bon : les 4 corrections sont dans la base.' as resultat;
