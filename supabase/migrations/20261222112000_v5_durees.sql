-- v5, suite : durées de conservation des signalements.
-- Règles vérifiées par tests/db/local/regles/85_conservation.sql et 86_durees.sql.

-- 1. Purge quotidienne : un signalement jamais traité part 12 mois après son envoi ; la copie de l'avis signalé
--    est vidée 90 jours après le traitement, la ligne reste 12 mois.
create or replace function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where case when statut = 'en_attente' then created_at else coalesce(traite_le, created_at) end < now() - interval '12 months';
  update public.signalements set avis_signale = null
  where avis_signale is not null and statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '90 days';
  delete from private.actions where fait_le < now() - interval '2 days';
end $$;

-- 2. La purge ne change pas la visibilité d'un avis : un avis masqué le reste jusqu'à une décision de l'admin.
--    Un nouveau signalement peut masquer, jamais démasquer.
create or replace function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    update public.avis set masque = private.doit_masquer(id) or (masque and tg_op = 'INSERT') where id = new.avis_id;
  end if;
  return null;
end $$;

-- Départ d'un signaleur : l'avis n'est recalculé que si ses signalements en attente le masquaient (3 avec
-- celui-ci). Un signalement de plus de 12 mois part avec la purge : sans effet.
create or replace function private.maj_masque_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.created_at >= now() - interval '12 months'
     and (select count(distinct reporter_id) >= 2 from public.signalements
          where avis_id = old.avis_id and statut = 'en_attente' and not conteste) then
    update public.avis set masque = private.doit_masquer(id) where id = old.avis_id;
  end if;
  return null;
end $$;

-- 3. Compte supprimé : la copie de ses avis signalés ne porte plus son identifiant. Le texte reste, pour l'admin.
create function private.copie_sans_auteur() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Les avis du compte sont déjà partis avec leurs signalements : seuls restent ceux rattachés à une fiche.
  update public.signalements set avis_signale = avis_signale - 'author_id'
  where avis_id is null and reporter_id <> old.id and avis_signale ->> 'author_id' = old.id::text;
  return null;
end $$;
create trigger copie_sans_auteur after delete on public.profiles
  for each row execute function private.copie_sans_auteur();
revoke execute on function private.copie_sans_auteur() from public, anon, authenticated;
grant execute on function private.copie_sans_auteur() to service_role;

update public.signalements s set avis_signale = avis_signale - 'author_id'
where avis_signale ? 'author_id'
  and not exists (select 1 from public.profiles p where p.id::text = s.avis_signale ->> 'author_id');
