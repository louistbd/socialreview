-- v5, suite : la file de modération garde ce qu'il lui faut. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/45_file_moderation.sql.

-- 1. Copie de l'avis au moment du signalement : l'admin juge ce qui a été signalé, même si l'avis a changé.
--    Lue par l'admin seulement, effacée avec le signalement (12 mois après son traitement).
alter table public.signalements add column avis_signale jsonb;

create function private.signalement_copie() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select jsonb_build_object('note', a.note, 'texte', a.texte, 'role', a.role, 'author_id', a.author_id, 'updated_at', a.updated_at)
    into new.avis_signale from public.avis a where a.id = new.avis_id;
  return new;
end $$;
-- Après signalement_controle (ordre alphabétique) : un envoi répété est déjà écarté.
create trigger signalement_copie before insert on public.signalements
  for each row when (new.avis_id is not null) execute function private.signalement_copie();

-- 2. Un « danger » en attente survit à la disparition de l'avis : il se rattache à la fiche.
create function private.garder_dangers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Fiche en cours de suppression : rien à quoi se rattacher, tout part avec elle. Signaleur en cours de
  -- suppression : son signalement part avec lui.
  if exists (select 1 from public.fiches where id = old.fiche_id) then
    update public.signalements set fiche_id = old.fiche_id, avis_id = null
    where avis_id = old.id and motif = 'danger' and not conteste and statut = 'en_attente'
      and exists (select 1 from public.profiles p where p.id = reporter_id);
  end if;
  return old;
end $$;
create trigger garder_dangers before delete on public.avis
  for each row execute function private.garder_dangers();

-- 3. Décision de l'admin. Garder un avis ferme ses signalements, sauf un « danger » que l'admin n'a pas traité,
--    et sauf une contestation si la décision portait sur un simple signalement. L'archive garde tous les signalements.
create or replace function public.traiter_signalement(p_id uuid, p_supprimer boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_s public.signalements;
  v_insta text;
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  select * into v_s from public.signalements where id = p_id and statut = 'en_attente' for update;
  if not found then raise exception 'introuvable'; end if;

  if not p_supprimer then
    update public.signalements set statut = 'rejete'
    where id = p_id
       or (statut = 'en_attente' and avis_id = v_s.avis_id and motif <> 'danger' and (v_s.conteste or not conteste));
  elsif v_s.avis_id is not null then
    insert into public.archives (type, objet_id, contenu, signalement, retire_par)
      select 'avis', a.id,
             to_jsonb(a) || jsonb_build_object(
               'reponse', (select to_jsonb(r) from public.reponses r where r.avis_id = a.id),
               'signalements', (select jsonb_agg(to_jsonb(s) order by s.created_at) from public.signalements s where s.avis_id = a.id)),
             to_jsonb(v_s), auth.uid()
      from public.avis a where a.id = v_s.avis_id;
    -- Celui-ci est traité ; les autres partent avec l'avis, sauf les dangers en attente (garder_dangers).
    update public.signalements set statut = 'supprime' where id = p_id;
    delete from public.avis where id = v_s.avis_id;
  else
    insert into public.archives (type, objet_id, contenu, signalement, retire_par)
      select 'fiche', f.id,
             to_jsonb(f) || jsonb_build_object(
               'avis', coalesce((select jsonb_agg(to_jsonb(a)) from public.avis a where a.fiche_id = f.id), '[]'::jsonb),
               'signalements', (select jsonb_agg(to_jsonb(s) order by s.created_at) from public.signalements s
                                where s.fiche_id = f.id or s.avis_id in (select id from public.avis where fiche_id = f.id))),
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

-- 4. Le filtre lit le texte comme une personne : lettres décoratives ramenées à des lettres simples, caractères
--    invisibles ôtés, espaces répétés réduits. Le texte publié n'est pas modifié.
create or replace function private.filtre_texte() returns trigger
language plpgsql set search_path = '' as $$
declare
  v text := to_jsonb(new) ->> tg_argv[0];
begin
  -- Un nom ne contient ni saut de ligne ni caractère qui renverse l'affichage.
  if tg_table_name = 'fiches' and v ~ '[\u0001-\u001F\u202A-\u202E\u2066-\u2069]' then
    raise exception 'texte_interdit';
  end if;
  v := regexp_replace(normalize(v, nfkc), '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g');
  v := regexp_replace(v, '\s+', ' ', 'g');
  if private.texte_interdit(translate(v, '_.', '  ')) then raise exception 'texte_interdit'; end if;
  if private.info_privee(v) then raise exception 'info_privee'; end if;
  return new;
end $$;

revoke execute on function private.signalement_copie(), private.garder_dangers() from public, anon, authenticated;
grant execute on all functions in schema private to service_role;
