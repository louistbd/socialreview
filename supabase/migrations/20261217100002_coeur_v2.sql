-- Cœur v2 : demi-étoiles, filtre d'insultes, limite par jour, masquage, blocage, suppression de compte.
-- Additif : aucune donnée supprimée (les notes entières restent valables).

-- Demi-étoiles --------------------------------------------------------------
drop view public.fiche_stats;
alter table public.avis alter column note type numeric(2, 1);
alter table public.avis drop constraint avis_note_check;
alter table public.avis add constraint avis_note_demi_check
  check (note between 0.5 and 5 and note * 2 = trunc(note * 2));
create view public.fiche_stats with (security_invoker = true) as
  select fiche_id, round(avg(note), 1)::numeric(2, 1) as moyenne, count(*)::int as nb
  from public.avis group by fiche_id;

-- Filtre d'insultes (mot entier, sans accents, pluriel en s) ------------------
-- ponytail: pas de détection du leet (« c0nnard ») ni des mots collés ; enrichir la liste au besoin.
create table private.mots_interdits (mot text primary key);
insert into private.mots_interdits (mot) values
  -- français et québécois
  ('con'), ('conne'), ('connard'), ('connasse'), ('salope'), ('salaud'), ('salopard'), ('pute'),
  ('putain'), ('encule'), ('enculer'), ('batard'), ('pd'), ('pede'), ('tapette'), ('gouine'),
  ('negre'), ('negresse'), ('bougnoule'), ('youpin'), ('bicot'), ('enfoire'), ('ordure'),
  ('nique'), ('niquer'), ('ta gueule'), ('pouffiasse'), ('grognasse'), ('trou du cul'), ('abruti'),
  ('debile'), ('mongol'), ('attarde'), ('cassos'), ('tabarnak'), ('tabarnac'), ('calisse'),
  ('ostie'), ('crisse'),
  -- anglais
  ('fuck'), ('fucking'), ('fucker'), ('motherfucker'), ('shit'), ('bullshit'), ('bitch'), ('cunt'),
  ('whore'), ('slut'), ('asshole'), ('bastard'), ('dickhead'), ('faggot'), ('fag'), ('nigger'),
  ('nigga'), ('retard'), ('twat'), ('wanker'),
  -- accusations de crime : on donne son avis, on n'accuse pas
  ('violeur'), ('violeuse'), ('pedophile'), ('pedo'), ('meurtrier'), ('meurtriere'),
  ('rapist'), ('paedophile'), ('molester'), ('murderer');

create function private.texte_interdit(t text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.mots_interdits m
                 where private.sans_accents(t) ~ ('\m' || m.mot || 's?\M'))
$$;

create function private.filtre_texte() returns trigger
language plpgsql set search_path = '' as $$
begin
  if private.texte_interdit(to_jsonb(new) ->> tg_argv[0]) then raise exception 'texte_interdit'; end if;
  return new;
end $$;

create trigger filtre_texte before insert or update of texte on public.avis
  for each row execute function private.filtre_texte('texte');
create trigger filtre_texte before insert or update of texte on public.reponses
  for each row execute function private.filtre_texte('texte');
create trigger filtre_texte before insert or update of nom on public.fiches
  for each row execute function private.filtre_texte('nom');

-- Blocage --------------------------------------------------------------------
create table public.blocages (
  bloqueur_id uuid not null references public.profiles on delete cascade,
  bloque_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (bloqueur_id, bloque_id),
  check (bloqueur_id <> bloque_id)
);
create index blocages_bloque_id_idx on public.blocages (bloque_id);
alter table public.blocages enable row level security;
create policy "les miens" on public.blocages for all to authenticated
  using (bloqueur_id = (select auth.uid())) with check (bloqueur_id = (select auth.uid()));

create function private.mes_bloques() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select bloque_id from public.blocages where bloqueur_id = (select auth.uid())
$$;

-- Limite par jour et blocage, quel que soit le chemin d'écriture -------------
-- ponytail: compte les avis encore présents (supprimer puis recréer contourne) ; table de journal si abus.
create function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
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
create trigger avis_controle before insert on public.avis
  for each row execute function private.avis_controle();

-- Masquage dès 3 signaleurs distincts en attente -----------------------------
alter table public.avis add column masque boolean not null default false;

create function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    update public.avis set masque = (
      select count(distinct reporter_id) >= 3 from public.signalements
      where avis_id = new.avis_id and statut = 'en_attente')
    where id = new.avis_id;
  end if;
  return null;
end $$;
create trigger maj_masque after insert or update of statut on public.signalements
  for each row execute function private.maj_masque();

update public.avis set masque = true where id in (
  select avis_id from public.signalements where statut = 'en_attente' and avis_id is not null
  group by avis_id having count(distinct reporter_id) >= 3);

drop policy "lecture publique" on public.avis;
create policy "lecture : ni masqué ni bloqué" on public.avis for select to anon, authenticated
  using ((not masque and author_id not in (select private.mes_bloques()))
         or author_id = (select auth.uid()) or (select private.is_admin()));

-- La décision de l'admin porte sur l'avis : rejeter rejette tous ses signalements en attente.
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
    -- Les signalements de l'avis partent avec lui (on delete cascade).
    delete from public.avis where id = v_s.avis_id;
  else
    -- Une fiche retirée par l'admin ne doit pas réapparaître.
    select insta into v_insta from public.fiches where id = v_s.fiche_id;
    if v_insta is not null then
      insert into public.blocked_instas (insta) values (v_insta) on conflict do nothing;
    end if;
    delete from public.fiches where id = v_s.fiche_id;
  end if;
end $$;

-- noter avec ville et demi-étoiles. L'ancienne signature (p_region) reste le temps que les
-- autres branches migrent ; filtre, limite et blocage s'y appliquent aussi (triggers).
create function public.noter(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int,
  p_adulte boolean, p_note numeric, p_texte text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_fiche uuid := p_fiche_id;
  v_insta text := nullif(regexp_replace(lower(btrim(coalesce(p_insta, ''))), '^@', ''), '');
begin
  if v_uid is null then raise exception 'non_connecte'; end if;

  if v_fiche is null then
    if v_insta is not null then
      if exists (select 1 from public.blocked_instas where insta = v_insta) then
        raise exception 'fiche_bloquee';
      end if;
      select id into v_fiche from public.fiches where insta = v_insta;
    end if;
    if v_fiche is null then
      insert into public.fiches (nom, insta, ville_id, adulte, created_by)
      values (btrim(p_nom), v_insta, p_ville_id, coalesce(p_adulte, false), v_uid)
      returning id into v_fiche;
    end if;
  end if;

  if exists (select 1 from public.fiches where id = v_fiche and owner_id = v_uid) then
    raise exception 'auto_avis';
  end if;

  insert into public.avis (fiche_id, author_id, note, texte)
  values (v_fiche, v_uid, p_note, nullif(btrim(p_texte), ''))
  on conflict (fiche_id, author_id)
  do update set note = excluded.note, texte = excluded.texte, updated_at = now();

  return v_fiche;
end $$;

-- Supprimer son compte : ses avis, signalements et demandes partent en cascade ; ses fiches
-- récupérées sont supprimées et leur @Insta bloqué, comme « supprimer ma fiche ».
create function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  insert into public.blocked_instas (insta)
    select insta from public.fiches where owner_id = v_uid and insta is not null
    on conflict do nothing;
  delete from public.fiches where owner_id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

-- Droits ---------------------------------------------------------------------
grant select on public.fiche_stats to anon, authenticated, service_role;
grant select, insert, delete on public.blocages to authenticated;
grant all on public.blocages to service_role;
grant execute on function private.mes_bloques() to anon, authenticated, service_role;
revoke execute on function
  public.noter(uuid, text, text, int, boolean, numeric, text), public.supprimer_mon_compte()
from public, anon;
grant execute on function
  public.noter(uuid, text, text, int, boolean, numeric, text), public.supprimer_mon_compte()
to authenticated, service_role;
