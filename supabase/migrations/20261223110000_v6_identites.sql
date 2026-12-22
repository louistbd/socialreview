-- v6, identités : l'API ne donne plus que ce que l'appli affiche.
-- ORDRE : mettre d'abord l'appli à jour, PUIS appliquer cette migration. L'appli d'avant lit fiches.owner_id et
-- profiles.is_admin : elle ne marcherait plus. Celle d'après marche avec et sans la migration.
-- Règles vérifiées par tests/db/local/regles/31_identites_v6.sql.

-- 1. Ce que l'appli lit à la place ------------------------------------------------------------
-- Une colonne et des fonctions, pas des champs calculés : un champ calculé demande le droit de lire toute la ligne.
alter table public.fiches add column recuperee boolean not null generated always as (owner_id is not null) stored;

create function public.mes_fiches() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.fiches where owner_id = (select auth.uid()) order by created_at, id
$$;
create function public.admin_moi() returns boolean
language sql stable security definer set search_path = '' as $$ select private.is_admin() $$;
revoke execute on function public.mes_fiches(), public.admin_moi() from public, anon, authenticated;
grant execute on function public.mes_fiches(), public.admin_moi() to authenticated, service_role;

-- 2. Règles et fonctions qui lisaient owner_id avec les droits de la personne -------------------
create function private.fiche_a_moi(p_fiche uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fiches where id = p_fiche and owner_id = (select auth.uid()))
$$;
create function private.titulaire_expulse(p_fiche uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fiches f join public.expulsions e on e.user_id = f.owner_id where f.id = p_fiche)
$$;
revoke execute on function private.fiche_a_moi(uuid), private.titulaire_expulse(uuid) from public;
grant execute on function private.fiche_a_moi(uuid), private.titulaire_expulse(uuid) to anon, authenticated, service_role;

alter policy "sans compte : fiches récupérées" on public.fiches using (recuperee);
alter policy "lecture : fiches qui acceptent le top" on public.palmares
  using (exists (select 1 from public.fiches f where f.id = palmares.fiche_id and f.recuperee and f.dans_le_top));
alter policy "lecture : visible" on public.avis
  using ((select private.is_admin())
         or author_id = (select auth.uid())
         or (role is not null and not masque and visible_le <= now()
             and author_id not in (select private.mes_bloques())
             and ((select auth.uid()) is not null
                  or exists (select 1 from public.fiches f where f.id = avis.fiche_id and f.recuperee))));
alter policy "propriétaire de la fiche répond" on public.reponses
  using (exists (select 1 from public.avis a where a.id = reponses.avis_id and private.fiche_a_moi(a.fiche_id)))
  with check (not (select private.expulse((select auth.uid())))
              and exists (select 1 from public.avis a where a.id = reponses.avis_id and private.fiche_a_moi(a.fiche_id)));
alter policy "lecture : avis visible et non masqué" on public.reponses
  using ((select private.is_admin())
         or exists (select 1 from public.avis a
                    where a.id = reponses.avis_id and not a.masque and not private.titulaire_expulse(a.fiche_id)));

create or replace function public.a_la_une(p_ville_id integer default null)
returns table (id uuid, note numeric, texte text, role text, relation text, qualites text[], created_at timestamptz,
               pseudo text, fiche_id uuid, nom text, insta text, ville text)
language sql stable set search_path = '' as $$
  select a.id, a.note, a.texte, a.role, a.relation, a.qualites, a.created_at, p.pseudo, f.id, f.nom, f.insta, v.nom
  from public.avis a
  join public.fiches f on f.id = a.fiche_id
  join public.profiles p on p.id = a.author_id
  left join public.villes v on v.id = f.ville_id
  where a.role is not null and a.note >= 4 and a.texte is not null and not a.masque and a.visible_le <= now()
    and f.recuperee and f.dans_le_top
    and (p_ville_id is null or f.ville_id = p_ville_id)
  order by a.created_at desc
  limit 30
$$;

-- 3. Colonnes lisibles, une à une : une nouvelle colonne reste fermée tant qu'elle n'est pas ajoutée ici -------
revoke select on public.fiches, public.profiles from anon, authenticated;
grant select (id, nom, insta, region, ville_id, adulte, dans_le_top, created_at, recuperee) on public.fiches to anon, authenticated;
grant select (id, pseudo) on public.profiles to anon, authenticated;
