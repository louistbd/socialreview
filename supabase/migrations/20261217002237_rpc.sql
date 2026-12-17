-- Actions en plusieurs étapes. security definer : chaque fonction vérifie elle-même qui appelle.

create function public.noter(
  p_fiche_id uuid, p_nom text, p_insta text, p_region public.region,
  p_adulte boolean, p_note int, p_texte text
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
      insert into public.fiches (nom, insta, region, adulte, created_by)
      values (btrim(p_nom), v_insta, p_region, coalesce(p_adulte, false), v_uid)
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

create function public.demander_claim(p_fiche_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.fiches
                 where id = p_fiche_id and insta is not null and owner_id is null) then
    raise exception 'non_recuperable';
  end if;
  select code into v_code from public.claims
  where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente';
  if v_code is null then
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    insert into public.claims (fiche_id, user_id, code) values (p_fiche_id, v_uid, v_code);
  end if;
  return v_code;
end $$;

create function public.valider_claim(p_claim_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_claim public.claims;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_claim from public.claims
  where id = p_claim_id and statut = 'en_attente' for update;
  if not found then raise exception 'introuvable'; end if;

  if p_ok then
    update public.fiches set owner_id = v_claim.user_id
    where id = v_claim.fiche_id and owner_id is null;
    if not found then raise exception 'non_recuperable'; end if;
    -- La propriétaire ne garde pas d'avis sur elle-même ; les autres demandes tombent.
    delete from public.avis where fiche_id = v_claim.fiche_id and author_id = v_claim.user_id;
    update public.claims set statut = 'rejete'
    where fiche_id = v_claim.fiche_id and statut = 'en_attente' and id <> v_claim.id;
  end if;

  update public.claims
  set statut = (case when p_ok then 'valide' else 'rejete' end)::public.statut_claim
  where id = p_claim_id;
end $$;

create function public.supprimer_ma_fiche(p_fiche_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_insta text;
begin
  select insta into v_insta from public.fiches
  where id = p_fiche_id and owner_id = auth.uid();
  if not found then raise exception 'interdit'; end if;
  if v_insta is not null then
    insert into public.blocked_instas (insta) values (v_insta) on conflict do nothing;
  end if;
  delete from public.fiches where id = p_fiche_id;
end $$;

create function public.traiter_signalement(p_id uuid, p_supprimer boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_s public.signalements;
  v_insta text;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_s from public.signalements where id = p_id and statut = 'en_attente';
  if not found then raise exception 'introuvable'; end if;

  if not p_supprimer then
    update public.signalements set statut = 'rejete' where id = p_id;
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

revoke execute on function
  public.noter(uuid, text, text, public.region, boolean, int, text),
  public.demander_claim(uuid),
  public.valider_claim(uuid, boolean),
  public.supprimer_ma_fiche(uuid),
  public.traiter_signalement(uuid, boolean)
from public, anon;

grant execute on function
  public.noter(uuid, text, text, public.region, boolean, int, text),
  public.demander_claim(uuid),
  public.valider_claim(uuid, boolean),
  public.supprimer_ma_fiche(uuid),
  public.traiter_signalement(uuid, boolean)
to authenticated;
