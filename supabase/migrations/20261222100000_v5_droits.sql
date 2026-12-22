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
