-- Schéma de l'appli d'avis. Toutes les règles métier sont ici, pas dans l'appli.
create schema if not exists private;

create type public.region as enum (
  'Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Bretagne', 'Centre-Val de Loire',
  'Corse', 'Grand Est', 'Hauts-de-France', 'Île-de-France', 'Normandie',
  'Nouvelle-Aquitaine', 'Occitanie', 'Pays de la Loire', 'Provence-Alpes-Côte d''Azur',
  'Guadeloupe', 'Martinique', 'Guyane', 'La Réunion', 'Mayotte'
);
create type public.motif_signalement as enum ('harcelement', 'faux', 'mineur', 'cest_moi', 'autre');
create type public.statut_signalement as enum ('en_attente', 'supprime', 'rejete');
create type public.statut_claim as enum ('en_attente', 'valide', 'rejete');

-- Profils -------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo text not null check (pseudo ~ '^[a-zA-Z0-9_.]{3,20}$'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index profiles_pseudo_lower_key on public.profiles (lower(pseudo));

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false)
$$;

-- Fiches et avis ------------------------------------------------------------
create table public.fiches (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) between 1 and 60),
  insta text unique check (insta ~ '^[a-z0-9._]{1,30}$'),
  region public.region not null,
  adulte boolean not null check (adulte),
  owner_id uuid references public.profiles on delete set null,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index fiches_owner_id_idx on public.fiches (owner_id);
create index fiches_created_by_idx on public.fiches (created_by);

create table public.avis (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references public.fiches on delete cascade,
  author_id uuid not null references public.profiles on delete cascade,
  note smallint not null check (note between 1 and 5),
  texte text check (char_length(texte) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fiche_id, author_id)
);
create index avis_author_id_idx on public.avis (author_id);
create index avis_created_at_idx on public.avis (created_at desc);

create table public.reponses (
  avis_id uuid primary key references public.avis on delete cascade,
  texte text not null check (char_length(texte) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.blocked_instas (
  insta text primary key,
  created_at timestamptz not null default now()
);

create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid references public.fiches on delete cascade,
  avis_id uuid references public.avis on delete cascade,
  motif public.motif_signalement not null,
  detail text check (char_length(detail) <= 500),
  reporter_id uuid not null references public.profiles on delete cascade,
  statut public.statut_signalement not null default 'en_attente',
  created_at timestamptz not null default now(),
  check (num_nonnulls(fiche_id, avis_id) = 1)
);
create index signalements_fiche_id_idx on public.signalements (fiche_id);
create index signalements_avis_id_idx on public.signalements (avis_id);
create index signalements_reporter_id_idx on public.signalements (reporter_id);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references public.fiches on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  code text not null,
  statut public.statut_claim not null default 'en_attente',
  created_at timestamptz not null default now()
);
create unique index claims_en_attente_key on public.claims (fiche_id, user_id) where statut = 'en_attente';
create index claims_user_id_idx on public.claims (user_id);

create view public.fiche_stats with (security_invoker = true) as
  select fiche_id, round(avg(note), 1)::numeric(2, 1) as moyenne, count(*)::int as nb
  from public.avis group by fiche_id;

-- RLS -----------------------------------------------------------------------
-- Les écritures de fiches et d'avis passent par les fonctions de la migration rpc.
alter table public.profiles enable row level security;
alter table public.fiches enable row level security;
alter table public.avis enable row level security;
alter table public.reponses enable row level security;
alter table public.blocked_instas enable row level security;
alter table public.signalements enable row level security;
alter table public.claims enable row level security;

create policy "lecture publique" on public.profiles for select to anon, authenticated using (true);
create policy "lecture publique" on public.fiches for select to anon, authenticated using (true);
create policy "lecture publique" on public.avis for select to anon, authenticated using (true);
create policy "lecture publique" on public.reponses for select to anon, authenticated using (true);

create policy "admin supprime" on public.fiches for delete to authenticated
  using ((select private.is_admin()));
create policy "auteur ou admin supprime" on public.avis for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_admin()));

create policy "propriétaire de la fiche répond" on public.reponses for all to authenticated
  using (exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id = (select auth.uid())))
  with check (exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id = (select auth.uid())));

create policy "on signale en son nom" on public.signalements for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy "admin lit" on public.signalements for select to authenticated
  using ((select private.is_admin()));

create policy "on voit ses demandes, admin voit tout" on public.claims for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Droits d'accès à l'API (les nouvelles tables ne sont pas exposées par défaut)
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
grant select on public.profiles, public.fiches, public.avis, public.reponses, public.fiche_stats
  to anon, authenticated;
grant delete on public.fiches, public.avis to authenticated;
grant insert, update, delete on public.reponses to authenticated;
grant insert, select on public.signalements to authenticated;
grant select on public.claims to authenticated;
