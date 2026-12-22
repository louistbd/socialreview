-- Ce que Supabase fournit et dont les migrations ont besoin, en version minimale.
-- Les droits par défaut sont volontairement les plus larges : une migration qui oublie un « revoke » se voit.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role supabase_auth_admin nologin noinherit;
create role postgres login createrole createdb bypassrls; -- comme chez Supabase : pas superutilisateur
grant anon, authenticated, service_role to postgres;
grant create on database avise to postgres;
alter schema public owner to postgres;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;

create schema extensions authorization postgres;
grant usage on schema extensions to anon, authenticated, service_role;

create schema auth authorization supabase_auth_admin;
grant usage on schema auth to postgres, anon, authenticated, service_role;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  raw_user_meta_data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table auth.users owner to supabase_auth_admin;
grant all on auth.users to postgres, service_role;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
$$;

-- pg_cron n'est pas installé ici : on garde seulement la liste des tâches.
create schema cron authorization postgres;
create table cron.job (jobname text primary key, schedule text not null, command text not null);
alter table cron.job owner to postgres;
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$
  insert into cron.job values (n, s, c) on conflict (jobname) do update set schedule = s, command = c;
  select 1::bigint
$$;
