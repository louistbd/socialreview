-- v3, corrections de la relecture Qualité (side-session-notes/…/qualite-relecture-v3.md).
-- Additive : seules les adresses bannies non normalisées sont remplacées par leur forme normalisée.

-- 1. E-mails bannis normalisés : sans +suffixe, et sans points pour Gmail ---------------------------
create function private.email_normal(p text) returns text
language sql immutable set search_path = '' as $$
  select case when x.dom in ('gmail.com', 'googlemail.com') then replace(x.loc, '.', '') || '@gmail.com'
              else x.loc || '@' || x.dom end
  from (select split_part(regexp_replace(l, '@[^@]*$', ''), '+', 1) as loc, substring(l from '@([^@]*)$') as dom
        from (select lower(btrim(p)) as l) e) x
$$;

insert into public.emails_bannis (email)
  select private.email_normal(email) from public.emails_bannis where private.email_normal(email) is not null
  on conflict do nothing;
delete from public.emails_bannis where email is distinct from private.email_normal(email);
alter table public.emails_bannis drop constraint emails_bannis_email_check;
alter table public.emails_bannis add constraint emails_bannis_email_check check (email = private.email_normal(email));

-- 3. L'expulsion survit à la suppression du compte (plus de cascade) ; on garde le pseudo pour l'admin.
alter table public.expulsions drop constraint expulsions_user_id_fkey;
alter table public.expulsions add column pseudo text;
update public.expulsions e set pseudo = p.pseudo from public.profiles p where p.id = e.user_id;

-- Avis d'un compte expulsé, archivés une seule fois.
create function private.archiver_expulse(p_user_id uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.archives (type, objet_id, contenu, signalement, retire_par)
  select 'avis', a.id,
         to_jsonb(a) || jsonb_build_object('reponse', (select to_jsonb(r) from public.reponses r where r.avis_id = a.id)),
         jsonb_build_object('motif', 'expulsion'), auth.uid()
  from public.avis a
  where a.author_id = p_user_id
    and not exists (select 1 from public.archives x where x.objet_id = a.id and x.signalement ->> 'motif' = 'expulsion')
$$;

select private.archiver_expulse(user_id) from public.expulsions;

create or replace function public.expulser(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  if exists (select 1 from public.profiles where id = p_user_id and is_admin) then raise exception 'interdit'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then raise exception 'introuvable'; end if;
  insert into public.expulsions (user_id, par, pseudo)
    select p_user_id, auth.uid(), pseudo from public.profiles where id = p_user_id
    on conflict do nothing;
  insert into public.emails_bannis (email)
    select private.email_normal(email) from auth.users where id = p_user_id and email is not null
    on conflict do nothing;
  perform private.archiver_expulse(p_user_id);
  update public.avis set masque = true where author_id = p_user_id;
end $$;

-- 2. Un compte expulsé n'agit plus nulle part ----------------------------------------------------
-- Revue : noter et noter_v3 (déclencheur avis_controle), utile, contester, signalements, réponses : déjà
-- refusés. Ajoutés ici : demander_claim, regler_top, blocages, suppression de ses avis.
-- supprimer_ma_fiche et supprimer_mon_compte restent permis (droit à l'effacement) : la trace est gardée.
create or replace function public.demander_claim(p_fiche_id uuid, p_insta text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_insta text := private.insta_propre(p_insta);
  v_fiche public.fiches;
  v_code text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if private.expulse(v_uid) then raise exception 'expulse'; end if;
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

create or replace function public.regler_top(p_fiche_id uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(auth.uid()) then raise exception 'expulse'; end if;
  update public.fiches set dans_le_top = p_oui where id = p_fiche_id and owner_id = auth.uid();
  if not found then raise exception 'interdit'; end if;
end $$;

drop policy "les miens" on public.blocages;
create policy "les miens" on public.blocages for all to authenticated
  using (bloqueur_id = (select auth.uid()))
  with check (bloqueur_id = (select auth.uid()) and not (select private.expulse((select auth.uid()))));

drop policy "auteur ou admin supprime" on public.avis;
create policy "auteur ou admin supprime" on public.avis for delete to authenticated
  using ((author_id = (select auth.uid()) and not (select private.expulse((select auth.uid()))))
         or (select private.is_admin()));

-- 4. Un compte n'écrit dans signalements que les colonnes prévues ----------------------------------
-- statut, traite_le, conteste, motif_contestation et created_at sont fixés par la base ou par contester.
revoke insert on public.signalements from authenticated;
grant insert (id, fiche_id, avis_id, motif, detail, reporter_id) on public.signalements to authenticated;

-- 7. Filtre : ni téléphone (nord-américain, français) ni adresse ----------------------------------
-- ponytail: motifs simples ; une année suivie de « , rue » (« en 2024, rue … ») est refusée à tort.
create function private.info_privee(t text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(private.sans_accents(t), '') ~ (
    '(^|[^0-9])(\+?1[\s.-]?)?\(?[2-9][0-9]{2}\)?[\s.-]?[0-9]{3}[\s.-]?[0-9]{4}([^0-9]|$)'
    || '|(^|[^0-9])(\+33[\s.-]?|0033[\s.-]?|0)[1-9]([\s.-]?[0-9]{2}){4}([^0-9]|$)'
    || '|\m[0-9]{1,5}(\s?(bis|ter))?,?\s+(rue|avenue|ave|av|boulevard|boul|bd|chemin|rang|route|impasse|allee'
    || '|place|quai|montee|cote|croissant|terrasse|promenade|street|road)\M')
$$;

create or replace function private.filtre_texte() returns trigger
language plpgsql set search_path = '' as $$
declare
  v text := to_jsonb(new) ->> tg_argv[0];
begin
  if private.texte_interdit(translate(v, '_.', '  ')) then raise exception 'texte_interdit'; end if;
  if private.info_privee(v) then raise exception 'info_privee'; end if;
  return new;
end $$;

-- 1 (suite). L'inscription compare l'adresse normalisée.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.raw_user_meta_data ->> 'majeur') is distinct from 'true' then
    raise exception 'majeur_requis';
  end if;
  if (new.raw_user_meta_data ->> 'charte') is distinct from 'true' then
    raise exception 'charte_requise';
  end if;
  if exists (select 1 from public.emails_bannis where email = private.email_normal(new.email)) then
    raise exception 'email_banni';
  end if;
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end $$;

-- Droits -----------------------------------------------------------------------------------------
revoke execute on function private.archiver_expulse(uuid) from public, anon, authenticated;
grant execute on function private.email_normal(text), private.info_privee(text) to anon, authenticated;
grant execute on all functions in schema public, private to service_role;
