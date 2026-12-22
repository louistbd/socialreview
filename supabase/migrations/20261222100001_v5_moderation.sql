-- v5, sécurité 2/3 : masquage, réponses, récupération. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/40_moderation.sql et 50_recuperation.sql.

-- 1. Masquage : 3 signaleurs dont l'admin n'a pas déjà rejeté le signalement pour cette version de l'avis,
--    ou auteur expulsé.
create or replace function private.doit_masquer(p_avis_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(distinct s.reporter_id) >= 3 from public.signalements s
          where s.avis_id = a.id and s.statut = 'en_attente' and not s.conteste
            and not exists (select 1 from public.signalements r
                            where r.avis_id = a.id and r.reporter_id = s.reporter_id and r.statut = 'rejete'
                              and not r.conteste and coalesce(r.traite_le, r.created_at) >= a.updated_at))
      or private.expulse(a.author_id)
  from public.avis a where a.id = p_avis_id
$$;

-- Le masquage suit aussi les signalements en attente qui disparaissent (compte du signaleur supprimé).
create function private.maj_masque_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.avis set masque = private.doit_masquer(id) where id = old.avis_id;
  return null;
end $$;
create trigger maj_masque_retrait after delete on public.signalements
  for each row when (old.avis_id is not null and old.statut = 'en_attente' and not old.conteste)
  execute function private.maj_masque_retrait();
revoke execute on function private.maj_masque_retrait() from public, anon, authenticated;

-- 2. Réponses : masquées avec leur avis (déjà le cas) et quand leur auteur est expulsé ; l'admin peut en
--    retirer une sans retirer l'avis.
drop policy "lecture : avis visible et non masqué" on public.reponses;
create policy "lecture : avis visible et non masqué" on public.reponses for select to anon, authenticated
  using ((select private.is_admin())
         or exists (select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
                    where a.id = avis_id and not a.masque and not private.expulse(f.owner_id)));
create policy "admin supprime" on public.reponses for delete to authenticated
  using ((select private.is_admin()));

-- 3. Une demande de récupération porte sur un seul @Insta : en changer crée une nouvelle demande, avec un
--    nouveau code, et retire l'ancienne.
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
  where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente' and insta is not distinct from v_insta;
  if v_code is null then
    delete from public.claims where fiche_id = p_fiche_id and user_id = v_uid and statut = 'en_attente';
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    insert into public.claims (fiche_id, user_id, code, insta) values (p_fiche_id, v_uid, v_code, v_insta);
  end if;
  return v_code;
end $$;
