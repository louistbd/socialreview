-- v3, modération (docs/juridique/liste-publication.md, section B) : e-mails bannis, motifs de
-- contestation, réponses masquées avec leur avis, blocage par la propriétaire, archive et purge.
-- La migration ne supprime rien ; la purge planifiée applique les durées de conservation.

-- 6. Un compte expulsé ne revient pas avec le même e-mail ------------------------------------------
create table public.emails_bannis (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.emails_bannis enable row level security; -- aucune politique : invisible des comptes

insert into public.emails_bannis (email)
  select lower(u.email) from public.expulsions e join auth.users u on u.id = e.user_id
  where u.email is not null
  on conflict do nothing;

create or replace function public.expulser(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  if exists (select 1 from public.profiles where id = p_user_id and is_admin) then raise exception 'interdit'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then raise exception 'introuvable'; end if;
  insert into public.expulsions (user_id, par) values (p_user_id, auth.uid()) on conflict do nothing;
  insert into public.emails_bannis (email)
    select lower(email) from auth.users where id = p_user_id and email is not null
    on conflict do nothing;
  update public.avis set masque = true where author_id = p_user_id;
end $$;

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.raw_user_meta_data ->> 'majeur') is distinct from 'true' then
    raise exception 'majeur_requis';
  end if;
  if (new.raw_user_meta_data ->> 'charte') is distinct from 'true' then
    raise exception 'charte_requise';
  end if;
  if exists (select 1 from public.emails_bannis where email = lower(new.email)) then
    raise exception 'email_banni';
  end if;
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end $$;

-- 7. Contester : motif en liste fermée ; « info privée » et « danger » tout en haut de la file ------
-- File de l'admin : signalements en attente triés par priorite desc, created_at.
alter table public.signalements add column motif_contestation text
  constraint motif_contestation_check check (motif_contestation in ('faux', 'pas_moi', 'prive', 'insultant', 'autre'));
alter table public.signalements add column traite_le timestamptz;
alter table public.signalements add column priorite smallint generated always as (
  case when motif_contestation = 'prive' or motif = 'danger' then 2 when conteste then 1 else 0 end) stored;
drop index public.signalements_file_idx;
create index signalements_file_idx on public.signalements (priorite desc, created_at) where statut = 'en_attente';

create function public.contester(p_avis_id uuid, p_motif text, p_raison text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_raison text := nullif(btrim(p_raison), '');
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if private.expulse(v_uid) then raise exception 'expulse'; end if;
  if not exists (select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
                 where a.id = p_avis_id and f.owner_id = v_uid) then
    raise exception 'interdit';
  end if;
  if v_raison is null and p_motif = 'autre' then raise exception 'raison_requise'; end if;
  insert into public.signalements (avis_id, motif, detail, reporter_id, conteste, motif_contestation)
  values (p_avis_id, 'autre', v_raison, v_uid, true, p_motif)
  on conflict (avis_id, reporter_id) where conteste and statut = 'en_attente'
  do update set detail = excluded.detail, motif_contestation = excluded.motif_contestation;
end $$;

-- L'ancienne forme (avis, raison) reste et vaut motif « autre ».
create or replace function public.contester(p_avis_id uuid, p_raison text) returns void
language sql security definer set search_path = '' as $$
  select public.contester(p_avis_id, 'autre', p_raison)
$$;

-- Date de traitement, pour l'effacement après 12 mois.
create function private.signalement_traite() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.statut = 'en_attente' and new.statut <> 'en_attente' then new.traite_le := now(); end if;
  return new;
end $$;
create trigger signalement_traite before update of statut on public.signalements
  for each row execute function private.signalement_traite();

-- 8. Les réponses d'un avis masqué sont masquées avec lui (l'admin les voit) ----------------------
drop policy "lecture : avis visible" on public.reponses;
create policy "lecture : avis visible et non masqué" on public.reponses for select to anon, authenticated
  using (exists (select 1 from public.avis a where a.id = avis_id and not a.masque)
         or (select private.is_admin()));

-- 9. Masquage : 3 signaleurs, compte expulsé, ou auteur bloqué par la propriétaire de la fiche ------
create function private.doit_masquer(p_avis_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(distinct s.reporter_id) >= 3 from public.signalements s
          where s.avis_id = a.id and s.statut = 'en_attente' and not s.conteste)
      or private.expulse(a.author_id)
      or exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
                 where f.id = a.fiche_id and b.bloque_id = a.author_id)
  from public.avis a where a.id = p_avis_id
$$;

create or replace function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    update public.avis set masque = private.doit_masquer(id) where id = new.avis_id;
  end if;
  return null;
end $$;

create function private.maj_masque_blocage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_b public.blocages := case when tg_op = 'DELETE' then old else new end;
begin
  update public.avis a set masque = private.doit_masquer(a.id)
  from public.fiches f
  where f.id = a.fiche_id and f.owner_id = v_b.bloqueur_id and a.author_id = v_b.bloque_id;
  return null;
end $$;
create trigger maj_masque_blocage after insert or delete on public.blocages
  for each row execute function private.maj_masque_blocage();

update public.avis a set masque = true
from public.fiches f, public.blocages b
where f.id = a.fiche_id and b.bloqueur_id = f.owner_id and b.bloque_id = a.author_id and not a.masque;

-- 10. Archive des retraits de la modération (1 an, C.c.Q. art. 2929) --------------------------------
create table public.archives (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('avis', 'fiche')),
  objet_id uuid not null,
  contenu jsonb not null,        -- l'avis avec sa réponse, ou la fiche avec ses avis
  signalement jsonb,             -- le signalement qui a mené au retrait
  retire_par uuid references public.profiles on delete set null,
  retire_le timestamptz not null default now()
);
create index archives_retire_le_idx on public.archives (retire_le);
create index archives_objet_id_idx on public.archives (objet_id);
create index archives_retire_par_idx on public.archives (retire_par);
alter table public.archives enable row level security;
create policy "admin lit" on public.archives for select to authenticated using ((select private.is_admin()));

create or replace function public.traiter_signalement(p_id uuid, p_supprimer boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_s public.signalements;
  v_insta text;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_s from public.signalements where id = p_id and statut = 'en_attente';
  if not found then raise exception 'introuvable'; end if;

  if not p_supprimer then
    update public.signalements set statut = 'rejete'
    where id = p_id or (statut = 'en_attente' and avis_id = v_s.avis_id);
  elsif v_s.avis_id is not null then
    insert into public.archives (type, objet_id, contenu, signalement, retire_par)
      select 'avis', a.id,
             to_jsonb(a) || jsonb_build_object('reponse', (select to_jsonb(r) from public.reponses r where r.avis_id = a.id)),
             to_jsonb(v_s), auth.uid()
      from public.avis a where a.id = v_s.avis_id;
    -- Les signalements de l'avis partent avec lui (on delete cascade).
    delete from public.avis where id = v_s.avis_id;
  else
    insert into public.archives (type, objet_id, contenu, signalement, retire_par)
      select 'fiche', f.id,
             to_jsonb(f) || jsonb_build_object('avis', coalesce(
               (select jsonb_agg(to_jsonb(a)) from public.avis a where a.fiche_id = f.id), '[]'::jsonb)),
             to_jsonb(v_s), auth.uid()
      from public.fiches f where f.id = v_s.fiche_id;
    -- Une fiche retirée par l'admin ne doit pas réapparaître.
    select insta into v_insta from public.fiches where id = v_s.fiche_id;
    if v_insta is not null then
      insert into public.blocked_instas (insta) values (v_insta) on conflict do nothing;
    end if;
    delete from public.fiches where id = v_s.fiche_id;
  end if;
end $$;

-- Purge : archive après 1 an, signalements traités après 12 mois.
create function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '12 months';
end $$;

create function public.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  perform private.purger();
end $$;

-- Chaque jour à 5 h 15 UTC, avec le même pg_cron que le palmarès.
select cron.schedule('purger-moderation', '15 5 * * *', 'select private.purger()');

-- Droits -----------------------------------------------------------------------------------------
revoke all on public.emails_bannis, public.archives from anon, authenticated;
grant select on public.archives to authenticated;
grant all on public.emails_bannis, public.archives to service_role;
revoke execute on function
  private.doit_masquer(uuid), private.maj_masque_blocage(), private.purger(), private.signalement_traite()
from public, anon, authenticated;
revoke execute on function public.contester(uuid, text, text), public.purger() from public, anon;
grant execute on function public.contester(uuid, text, text), public.purger() to authenticated;
grant execute on all functions in schema public, private to service_role;
