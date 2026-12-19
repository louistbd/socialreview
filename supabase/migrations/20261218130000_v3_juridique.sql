-- v3, arbitrages du Pilotage sur l'analyse du Juridique (docs/juridique/risques-v3.md).

-- 1. Top désactivé par défaut (Loi 25, art. 9.1) : la personne l'active elle-même ---------------
alter table public.fiches alter column dans_le_top set default false;
update public.fiches set dans_le_top = false where dans_le_top;

-- 2. « date » et « ex » deviennent « perso » (la vie amoureuse est un renseignement sensible) -----
alter table public.avis drop constraint avis_relation_check;
update public.avis set relation = 'perso' where relation in ('date', 'ex');
alter table public.avis add constraint avis_relation_check check (relation in
  ('ami', 'coloc', 'collegue', 'etudes', 'perso', 'famille', 'voisin', 'client', 'autre'));

-- 3. La moyenne et la répartition de la fiche comptent de nouveau tous les avis visibles ---------
-- (compte_recent reste sur l'avis ; le top du mois exclut toujours les comptes de moins de 7 jours.)
create or replace view public.fiche_stats with (security_invoker = true) as
  select fiche_id, round(avg(note), 1)::numeric(2, 1) as moyenne, count(*)::int as nb, count(*)::int as nb_total
  from public.avis group by fiche_id;

create or replace function public.repartition_de(p_fiche_id uuid) returns table (note numeric, nb int)
language sql stable set search_path = '' as $$
  select n.note, count(a.id)::int
  from (select (i / 2.0)::numeric(2, 1) as note from generate_series(1, 10) i) n
  left join public.avis a on a.note = n.note and a.fiche_id = p_fiche_id
    and not a.masque and a.visible_le <= now()
  group by n.note order by n.note
$$;

-- 4. Expulser : le compte reste (son e-mail ne peut pas resservir), mais il ne note, ne vote, ne
--    signale, ne conteste ni ne répond plus, et tous ses avis sont masqués.
create table public.expulsions (
  user_id uuid primary key references public.profiles on delete cascade,
  par uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index expulsions_par_idx on public.expulsions (par);
alter table public.expulsions enable row level security;
create policy "admin lit" on public.expulsions for select to authenticated using ((select private.is_admin()));

create function private.expulse(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.expulsions where user_id = p_uid)
$$;

create function public.expulser(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  if exists (select 1 from public.profiles where id = p_user_id and is_admin) then raise exception 'interdit'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then raise exception 'introuvable'; end if;
  insert into public.expulsions (user_id, par) values (p_user_id, auth.uid()) on conflict do nothing;
  update public.avis set masque = true where author_id = p_user_id;
end $$;

-- Noter (noter et noter_v3 passent tous deux par ce déclencheur).
create or replace function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(new.author_id) then raise exception 'expulse'; end if;
  if exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
             where f.id = new.fiche_id and b.bloque_id = new.author_id) then
    raise exception 'bloque';
  end if;
  -- Un upsert passe aussi ici : modifier son avis ne compte pas.
  if not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id)
     and (select count(*) from public.avis
          where author_id = new.author_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'limite_jour';
  end if;
  return new;
end $$;

-- Voter.
create or replace function public.utile(p_avis_id uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_a public.avis;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if private.expulse(v_uid) then raise exception 'expulse'; end if;
  select * into v_a from public.avis where id = p_avis_id;
  if not found then raise exception 'introuvable'; end if;
  if v_a.author_id = v_uid then raise exception 'auto_utile'; end if;
  if v_a.masque or v_a.visible_le > now() then raise exception 'introuvable'; end if;
  if p_oui then
    insert into public.utiles (avis_id, user_id) values (p_avis_id, v_uid) on conflict do nothing;
  else
    delete from public.utiles where avis_id = p_avis_id and user_id = v_uid;
  end if;
end $$;

-- Contester.
create or replace function public.contester(p_avis_id uuid, p_raison text) returns void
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
  if v_raison is null then raise exception 'raison_requise'; end if;
  insert into public.signalements (avis_id, motif, detail, reporter_id, conteste)
  values (p_avis_id, 'autre', v_raison, v_uid, true)
  on conflict (avis_id, reporter_id) where conteste and statut = 'en_attente'
  do update set detail = excluded.detail;
end $$;

-- Signaler.
drop policy "on signale en son nom" on public.signalements;
create policy "on signale en son nom" on public.signalements for insert to authenticated
  with check (reporter_id = (select auth.uid()) and not conteste
              and not (select private.expulse((select auth.uid()))));

-- Répondre.
drop policy "propriétaire de la fiche répond" on public.reponses;
create policy "propriétaire de la fiche répond" on public.reponses for all to authenticated
  using (exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id = (select auth.uid())))
  with check (not (select private.expulse((select auth.uid()))) and exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id = (select auth.uid())));

-- Un signalement rejeté ne démasque pas l'avis d'un compte expulsé.
create or replace function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    update public.avis a set masque = (
      (select count(distinct reporter_id) >= 3 from public.signalements
       where avis_id = new.avis_id and statut = 'en_attente' and not conteste)
      or private.expulse(a.author_id))
    where a.id = new.avis_id;
  end if;
  return null;
end $$;

-- Droits -----------------------------------------------------------------------------------------
revoke all on public.expulsions from anon, authenticated;
grant select on public.expulsions to authenticated;
grant all on public.expulsions to service_role;
grant select on public.fiche_stats to anon, authenticated, service_role;
grant execute on function private.expulse(uuid) to anon, authenticated, service_role;
revoke execute on function public.expulser(uuid) from public, anon;
grant execute on function public.expulser(uuid) to authenticated, service_role;
