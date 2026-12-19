-- Corrections v4 de la relecture Qualité (qualite-relecture-v4.md). Additive : aucune donnée supprimée,
-- aucun effacement programmé des avis sans rôle (Louis décidera de leur sort).

-- 1. Loi 25 : l'auteur lit (et donc peut supprimer) son avis, même sans rôle ---------------------------
-- La suppression passe par « auteur ou admin supprime », qui exige aussi que la ligne soit lisible.
drop policy "lecture : visible" on public.avis;
create policy "lecture : visible" on public.avis for select to anon, authenticated
  using ((select private.is_admin())
         or author_id = (select auth.uid())
         or (role is not null
             and not masque and visible_le <= now()
             and author_id not in (select private.mes_bloques())
             and ((select auth.uid()) is not null
                  or exists (select 1 from public.fiches f where f.id = fiche_id and f.owner_id is not null))));

-- 2. Deux rôles au plus par auteur et par fiche ------------------------------------------------------
-- Modifier un de ses avis (même rôle) reste possible. Les avis sans rôle ne comptent pas.
-- Le verrou empêche deux envois simultanés de passer tous les deux.
create or replace function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(new.author_id) then raise exception 'expulse'; end if;
  if exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
             where f.id = new.fiche_id and b.bloque_id = new.author_id) then
    raise exception 'bloque';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text || new.fiche_id::text, 0));
  if new.role is not null
     and not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
                     and role = new.role)
     and (select count(*) from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
          and role is not null) >= 2 then
    raise exception 'trop_de_roles';
  end if;
  if not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
                 and role is not distinct from new.role)
     and (select count(*) from public.avis
          where author_id = new.author_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'limite_jour';
  end if;
  return new;
end $$;
