-- Une fiche porte un nom, un @Insta ou les deux. Relier un nom à un @Insta passe toujours par
-- l'admin : soit la personne elle-même (code dans sa bio), soit quelqu'un qui connaît les deux.

alter table public.fiches alter column nom drop not null;
alter table public.fiches add constraint fiches_nom_ou_insta_check check (nom is not null or insta is not null);
-- Un nom seul ne dit pas de qui on parle sans lieu ; un @Insta, si.
alter table public.fiches drop constraint fiches_lieu_check;
alter table public.fiches add constraint fiches_lieu_check
  check (insta is not null or region is not null or ville_id is not null);

-- L'@Insta que donne la personne qui récupère une fiche qui n'en a pas.
alter table public.claims add column insta text check (insta ~ '^[a-z0-9._]{1,30}$');

create table public.liens (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references public.fiches on delete cascade,
  insta text not null check (insta ~ '^[a-z0-9._]{1,30}$'),
  propose_par uuid not null references public.profiles on delete cascade,
  statut public.statut_claim not null default 'en_attente',
  created_at timestamptz not null default now()
);
create unique index liens_en_attente_key on public.liens (fiche_id, insta) where statut = 'en_attente';
create index liens_propose_par_idx on public.liens (propose_par);
alter table public.liens enable row level security;
create policy "admin lit" on public.liens for select to authenticated using ((select private.is_admin()));

create function private.insta_propre(t text) returns text
language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(lower(btrim(coalesce(t, ''))), '^@', ''), '')
$$;

-- Donne l'@Insta à une fiche qui n'en a pas. Si une fiche porte déjà cet @Insta, les deux n'en font
-- plus qu'une : celle de l'@Insta garde son id et récupère nom, lieu et avis. Renvoie la fiche restante.
create function private.relier(p_fiche uuid, p_insta text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_f public.fiches;
  v_autre public.fiches;
begin
  select * into v_f from public.fiches where id = p_fiche for update;
  if not found then raise exception 'introuvable'; end if;
  if v_f.insta is not null then raise exception 'deja_relie'; end if;
  if exists (select 1 from public.blocked_instas where insta = p_insta) then raise exception 'fiche_bloquee'; end if;

  select * into v_autre from public.fiches where insta = p_insta for update;
  if not found then
    update public.fiches set insta = p_insta where id = p_fiche;
    return p_fiche;
  end if;

  if v_f.owner_id is not null and v_autre.owner_id is not null and v_f.owner_id <> v_autre.owner_id then
    raise exception 'non_recuperable';
  end if;
  update public.fiches set
    nom = coalesce(v_autre.nom, v_f.nom),
    ville_id = coalesce(v_autre.ville_id, v_f.ville_id),
    region = coalesce(v_autre.region, v_f.region),
    owner_id = coalesce(v_autre.owner_id, v_f.owner_id)
  where id = v_autre.id;
  -- Un seul avis par auteur (on garde celui déjà sur la fiche de l'@Insta), aucun de la propriétaire.
  delete from public.avis a where a.fiche_id = p_fiche and (
    exists (select 1 from public.avis b where b.fiche_id = v_autre.id and b.author_id = a.author_id)
    or a.author_id = (select owner_id from public.fiches where id = v_autre.id));
  update public.avis set fiche_id = v_autre.id where fiche_id = p_fiche;
  update public.signalements set fiche_id = v_autre.id where fiche_id = p_fiche;
  -- Demandes et liens de l'ancienne fiche partent avec elle (cascade).
  delete from public.fiches where id = p_fiche;
  return v_autre.id;
end $$;

drop function public.demander_claim(uuid);
create function public.demander_claim(p_fiche_id uuid, p_insta text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_insta text := private.insta_propre(p_insta);
  v_fiche public.fiches;
  v_code text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  select * into v_fiche from public.fiches where id = p_fiche_id and owner_id is null;
  if not found then raise exception 'non_recuperable'; end if;
  if v_fiche.insta is not null then
    v_insta := null; -- la preuve se fait sur l'@Insta de la fiche
  elsif v_insta is null then
    raise exception 'insta_requis';
  elsif exists (select 1 from public.blocked_instas where insta = v_insta) then
    raise exception 'fiche_bloquee';
  end if;

  select code into v_code from public.claims
  where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente';
  if v_code is null then
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    insert into public.claims (fiche_id, user_id, code, insta) values (p_fiche_id, v_uid, v_code, v_insta);
  else
    update public.claims set insta = v_insta
    where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente';
  end if;
  return v_code;
end $$;

create or replace function public.valider_claim(p_claim_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_claim public.claims;
  v_fiche uuid;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_claim from public.claims
  where id = p_claim_id and statut = 'en_attente' for update;
  if not found then raise exception 'introuvable'; end if;

  if p_ok then
    v_fiche := v_claim.fiche_id;
    if v_claim.insta is not null then v_fiche := private.relier(v_fiche, v_claim.insta); end if;
    update public.fiches set owner_id = v_claim.user_id
    where id = v_fiche and owner_id is null;
    if not found then raise exception 'non_recuperable'; end if;
    -- La propriétaire ne garde pas d'avis sur elle-même ; les autres demandes tombent.
    delete from public.avis where fiche_id = v_fiche and author_id = v_claim.user_id;
    update public.claims set statut = 'rejete'
    where fiche_id = v_fiche and statut = 'en_attente' and id <> v_claim.id;
  end if;

  -- Absente si la fusion a supprimé sa fiche : la fiche restante est déjà à la personne.
  update public.claims
  set statut = (case when p_ok then 'valide' else 'rejete' end)::public.statut_claim
  where id = p_claim_id;
end $$;

create function public.valider_lien(p_lien_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_lien public.liens;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_lien from public.liens where id = p_lien_id and statut = 'en_attente' for update;
  if not found then raise exception 'introuvable'; end if;
  if p_ok then perform private.relier(v_lien.fiche_id, v_lien.insta); end if;
  update public.liens
  set statut = (case when p_ok then 'valide' else 'rejete' end)::public.statut_claim
  where id = p_lien_id;
end $$;

-- noter : nom ou @Insta ; noter une fiche sans @Insta en donnant son @Insta propose le lien.
create or replace function public.noter(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int,
  p_adulte boolean, p_note numeric, p_texte text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_fiche uuid := p_fiche_id;
  v_insta text := private.insta_propre(p_insta);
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
      values (nullif(btrim(p_nom), ''), v_insta, p_ville_id, coalesce(p_adulte, false), v_uid)
      returning id into v_fiche;
    end if;
  elsif v_insta is not null
        and exists (select 1 from public.fiches where id = v_fiche and insta is null)
        and not exists (select 1 from public.blocked_instas where insta = v_insta) then
    insert into public.liens (fiche_id, insta, propose_par) values (v_fiche, v_insta, v_uid)
    on conflict do nothing;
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

-- Droits ---------------------------------------------------------------------
grant select on public.liens to authenticated;
grant all on public.liens to service_role;
revoke execute on function private.relier(uuid, text) from public, anon, authenticated;
revoke execute on function
  public.demander_claim(uuid, text), public.valider_lien(uuid, boolean)
from public, anon;
grant execute on function
  public.demander_claim(uuid, text), public.valider_lien(uuid, boolean)
to authenticated;
