-- Villes (GeoNames, CC BY 4.0) : remplies par scripts/importer-villes.mjs.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create function private.sans_accents(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, lower(t))
$$;

create table public.villes (
  id int primary key,                  -- geonameid
  nom text not null,
  region text,                         -- nom de la division admin. (province, État…)
  pays text not null check (pays ~ '^[A-Z]{2}$'),
  population int not null default 0
);
create index villes_nom_trgm_idx on public.villes
  using gin (private.sans_accents(nom) extensions.gin_trgm_ops);

alter table public.villes enable row level security;
create policy "lecture publique" on public.villes for select to anon, authenticated using (true);

-- Commence par le texte d'abord, puis les plus peuplées.
create function public.chercher_villes(p_texte text) returns setof public.villes
language sql stable set search_path = '' as $$
  with q as (
    select replace(replace(replace(private.sans_accents(btrim(p_texte)), '\', '\\'), '%', '\%'), '_', '\_') as m
  )
  select v.* from public.villes v, q
  where char_length(btrim(p_texte)) >= 2
    and private.sans_accents(v.nom) like '%' || q.m || '%'
  order by private.sans_accents(v.nom) like q.m || '%' desc, v.population desc
  limit 10
$$;

alter table public.fiches add column ville_id int references public.villes;
alter table public.fiches alter column region drop not null;
alter table public.fiches add constraint fiches_lieu_check check (region is not null or ville_id is not null);
create index fiches_ville_id_idx on public.fiches (ville_id);

grant execute on function private.sans_accents(text) to anon, authenticated, service_role;
grant select on public.villes to anon, authenticated;
grant all on public.villes to service_role;
grant execute on function public.chercher_villes(text) to anon, authenticated, service_role;
