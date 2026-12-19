-- Avisé v4 : on note quelqu'un dans un rôle (docs/produit/v4-roles.md).
-- Additive : les avis dont la relation n'est pas un rôle gardent tout, avec role = null, et ne sont
-- plus visibles que par l'admin. Les qualités v3 de chaque avis sont copiées dans qualites_v3.

-- Rôles et qualités par rôle (un seul endroit) ------------------------------------------------------
create function private.roles() returns text[]
language sql immutable set search_path = '' as $$
  select array['coloc', 'proprio', 'vendeur', 'acheteur', 'prestataire', 'equipe']
$$;

create function private.qualites_du_role(p_role text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_role
    when 'coloc' then array['propre', 'paie_a_temps', 'respecte_le_calme', 'partage_bien', 'communique_bien', 'fiable']
    when 'proprio' then array['repond_vite', 'repare_vite', 'respecte_le_bail', 'honnete', 'respecte_l_intimite', 'prix_juste']
    when 'vendeur' then array['conforme_annonce', 'honnete_etat', 'ponctuel', 'prix_respecte', 'sympathique']
    when 'acheteur' then array['ponctuel', 'paie_comme_convenu', 'tient_parole', 'poli']
    when 'prestataire' then array['travail_soigne', 'ponctuel', 'respecte_le_devis', 'bon_conseil', 'communique_bien']
    when 'equipe' then array['fait_sa_part', 'fiable', 'ponctuel', 'bonnes_idees', 'bonne_ambiance']
  end
$$;

-- avis.role ; données existantes : coloc reste coloc, client devient prestataire, le reste n'a pas de rôle.
alter table public.avis add column role text constraint avis_role_check check (role = any (private.roles()));
alter table public.avis add column qualites_v3 text[];
update public.avis set qualites_v3 = qualites;
update public.avis set role = case relation when 'coloc' then 'coloc' when 'client' then 'prestataire' end;

-- Qualités : celles du rôle ; un avis sans rôle garde les qualités v3.
alter table public.avis drop constraint avis_qualites_check;
update public.avis set qualites = array(select q from unnest(qualites) q where q = any (private.qualites_du_role(role)))
where role is not null;
alter table public.avis add constraint avis_qualites_check check (cardinality(qualites) <= 3 and qualites <@ coalesce(
  private.qualites_du_role(role),
  array['drole', 'fiable', 'genereux', 'ponctuel', 'bon_conseil', 'ecoute', 'honnete', 'respectueux',
        'motivant', 'creatif', 'calme', 'bon_vivant']));

-- Un avis par auteur, par fiche et par rôle.
alter table public.avis drop constraint avis_fiche_id_author_id_key;
alter table public.avis add constraint avis_fiche_auteur_role_key unique nulls not distinct (fiche_id, author_id, role);

-- Visibilité : un avis sans rôle n'est lu que par l'admin --------------------------------------------
drop policy "lecture : visible" on public.avis;
create policy "lecture : visible" on public.avis for select to anon, authenticated
  using ((select private.is_admin())
         or (role is not null
             and (author_id = (select auth.uid())
                  or (not masque and visible_le <= now()
                      and author_id not in (select private.mes_bloques())
                      and ((select auth.uid()) is not null
                           or exists (select 1 from public.fiches f where f.id = fiche_id and f.owner_id is not null))))));

-- Écrire un avis ---------------------------------------------------------------------------------------
-- La limite par jour compte les nouveaux avis : modifier son avis dans le même rôle ne compte pas.
create or replace function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(new.author_id) then raise exception 'expulse'; end if;
  if exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
             where f.id = new.fiche_id and b.bloque_id = new.author_id) then
    raise exception 'bloque';
  end if;
  if not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
                 and role is not distinct from new.role)
     and (select count(*) from public.avis
          where author_id = new.author_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'limite_jour';
  end if;
  return new;
end $$;

create function private.noter_role(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int, p_adulte boolean,
  p_note numeric, p_texte text, p_role text, p_qualites text[], p_relation text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_fiche uuid := p_fiche_id;
  v_insta text := private.insta_propre(p_insta);
  v_qualites text[] := array(select distinct q from unnest(coalesce(p_qualites, '{}')) q order by q);
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if p_role is null then raise exception 'role_requis'; end if;
  if private.qualites_du_role(p_role) is null then raise exception 'role_invalide'; end if;
  if not v_qualites <@ private.qualites_du_role(p_role) then raise exception 'qualite_hors_role'; end if;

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

  insert into public.avis (fiche_id, author_id, note, texte, role, qualites, relation)
  values (v_fiche, v_uid, p_note, nullif(btrim(p_texte), ''), p_role, v_qualites, p_relation)
  on conflict (fiche_id, author_id, role)
  do update set note = excluded.note, texte = excluded.texte, qualites = excluded.qualites,
                relation = excluded.relation, updated_at = now();
  return v_fiche;
end $$;

create function public.noter_v4(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int, p_adulte boolean,
  p_note numeric, p_texte text, p_role text, p_qualites text[] default '{}'
) returns uuid
language sql security definer set search_path = '' as $$
  -- relation : colonne v3, gardée pour l'historique.
  select private.noter_role(p_fiche_id, p_nom, p_insta, p_ville_id, p_adulte, p_note, p_texte, p_role, p_qualites,
    case p_role when 'coloc' then 'coloc' when 'prestataire' then 'client' else 'autre' end)
$$;

-- noter_v3 : seules les relations qui sont des rôles passent encore.
create or replace function public.noter_v3(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int, p_adulte boolean,
  p_note numeric, p_texte text, p_relation text, p_qualites text[] default '{}'
) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if p_relation is null then raise exception 'relation_requise'; end if;
  if p_relation not in ('coloc', 'client') then raise exception 'relation_hors_role'; end if;
  return private.noter_role(p_fiche_id, p_nom, p_insta, p_ville_id, p_adulte, p_note, p_texte,
    case p_relation when 'coloc' then 'coloc' else 'prestataire' end, p_qualites, p_relation);
end $$;

-- Les anciennes noter n'ont pas de rôle : elles refusent.
create or replace function public.noter(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int,
  p_adulte boolean, p_note numeric, p_texte text
) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'role_requis';
end $$;

create or replace function public.noter(
  p_fiche_id uuid, p_nom text, p_insta text, p_region public.region,
  p_adulte boolean, p_note int, p_texte text
) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'role_requis';
end $$;

-- Fusion de fiches : un seul avis par auteur et par rôle.
create or replace function private.relier(p_fiche uuid, p_insta text) returns uuid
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
  delete from public.avis a where a.fiche_id = p_fiche and (
    exists (select 1 from public.avis b where b.fiche_id = v_autre.id and b.author_id = a.author_id
            and b.role is not distinct from a.role)
    or a.author_id = (select owner_id from public.fiches where id = v_autre.id));
  update public.avis set fiche_id = v_autre.id where fiche_id = p_fiche;
  update public.signalements set fiche_id = v_autre.id where fiche_id = p_fiche;
  delete from public.fiches where id = p_fiche;
  return v_autre.id;
end $$;

-- « Utile » : pas sur un avis sans rôle.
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
  if v_a.masque or v_a.visible_le > now() or v_a.role is null then raise exception 'introuvable'; end if;
  if p_oui then
    insert into public.utiles (avis_id, user_id) values (p_avis_id, v_uid) on conflict do nothing;
  else
    delete from public.utiles where avis_id = p_avis_id and user_id = v_uid;
  end if;
end $$;

-- Statistiques par rôle (lecture sous RLS) -------------------------------------------------------------
-- fiche_stats reste pour l'interface v3, sans les avis sans rôle.
create or replace view public.fiche_stats with (security_invoker = true) as
  select fiche_id, round(avg(note), 1)::numeric(2, 1) as moyenne, count(*)::int as nb, count(*)::int as nb_total
  from public.avis where role is not null group by fiche_id;

create function public.stats_par_role(p_fiche_id uuid) returns table (role text, moyenne numeric, nb int)
language sql stable set search_path = '' as $$
  select a.role, round(avg(a.note), 1)::numeric(2, 1), count(*)::int
  from public.avis a
  where a.fiche_id = p_fiche_id and a.role is not null and not a.masque and a.visible_le <= now()
  group by a.role order by count(*) desc, a.role
$$;

drop function public.qualites_de(uuid);
create function public.qualites_de(p_fiche_id uuid, p_role text default null) returns table (qualite text, nb int)
language sql stable set search_path = '' as $$
  select q, count(*)::int from public.avis a, unnest(a.qualites) q
  where a.fiche_id = p_fiche_id and a.role is not null and (p_role is null or a.role = p_role)
    and not a.masque and a.visible_le <= now()
  group by q order by count(*) desc, q
$$;

drop function public.repartition_de(uuid);
create function public.repartition_de(p_fiche_id uuid, p_role text default null) returns table (note numeric, nb int)
language sql stable set search_path = '' as $$
  select n.note, count(a.id)::int
  from (select (i / 2.0)::numeric(2, 1) as note from generate_series(1, 10) i) n
  left join public.avis a on a.note = n.note and a.fiche_id = p_fiche_id
    and a.role is not null and (p_role is null or a.role = p_role)
    and not a.masque and a.visible_le <= now()
  group by n.note order by n.note
$$;

drop function public.a_la_une(int);
create function public.a_la_une(p_ville_id int default null)
returns table (id uuid, note numeric, texte text, role text, relation text, qualites text[], created_at timestamptz,
               pseudo text, fiche_id uuid, nom text, insta text, ville text)
language sql stable set search_path = '' as $$
  select a.id, a.note, a.texte, a.role, a.relation, a.qualites, a.created_at, p.pseudo, f.id, f.nom, f.insta, v.nom
  from public.avis a
  join public.fiches f on f.id = a.fiche_id
  join public.profiles p on p.id = a.author_id
  left join public.villes v on v.id = f.ville_id
  where a.role is not null and a.note >= 4 and a.texte is not null and not a.masque and a.visible_le <= now()
    and f.owner_id is not null and f.dans_le_top
    and (p_ville_id is null or f.ville_id = p_ville_id)
  order by a.created_at desc
  limit 30
$$;

-- Top du mois par rôle -----------------------------------------------------------------------------------
drop function public.top_du_mois(int, date);
create function public.top_du_mois(p_role text, p_ville_id int default null, p_mois date default null)
returns table (rang int, fiche_id uuid, nom text, insta text, ville text, role text, moyenne numeric, nb int,
               score numeric, qualites text[], meilleur_avis jsonb)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if p_role is null then raise exception 'role_requis'; end if;
  return query
  with bornes as (
    select m, m::timestamp at time zone 'America/Montreal' as debut,
           (m + interval '1 month')::timestamp at time zone 'America/Montreal' as fin
    from (select coalesce(date_trunc('month', p_mois)::date, private.mois_courant()) as m) x
  ),
  eligibles as (
    select f.id, f.owner_id from public.fiches f, bornes b
    where f.owner_id is not null and f.dans_le_top
      and (p_ville_id is null or f.ville_id = p_ville_id)
      and not exists (select 1 from public.exclusions_top e where e.fiche_id = f.id and e.mois = b.m)
  ),
  comptes as (
    select a.* from public.avis a
    join eligibles f on f.id = a.fiche_id
    join public.profiles p on p.id = a.author_id
    cross join bornes b
    where a.role = p_role
      and a.updated_at >= b.debut and a.updated_at < b.fin
      and not a.masque and a.visible_le <= now()
      and p.created_at <= a.updated_at - interval '7 days'
      -- Réciproque : la personne notée a noté, le même mois et quel que soit le rôle, une fiche de l'auteur.
      and not exists (
        select 1 from public.avis r join public.fiches rf on rf.id = r.fiche_id
        where rf.owner_id = a.author_id and r.author_id = f.owner_id
          and r.updated_at >= b.debut and r.updated_at < b.fin)
  ),
  scores as (
    -- Les réglages du top, à un seul endroit : 5 avis fictifs à 3,5 ★, 5 auteurs distincts au moins.
    select c.fiche_id, count(*)::int as nb, avg(c.note) as moy,
           (5 * 3.5 + sum(c.note)) / (5 + count(*)) as score
    from comptes c group by c.fiche_id having count(distinct c.author_id) >= 5
  ),
  classes as (
    select s.*, row_number() over (order by s.score desc, s.nb desc, s.fiche_id)::int as rang from scores s
  )
  select c.rang, f.id, f.nom, f.insta, v.nom, p_role, round(c.moy, 1), c.nb, round(c.score, 2),
    array(select q from public.avis a2, unnest(a2.qualites) q
          where a2.fiche_id = f.id and a2.role = p_role and not a2.masque and a2.visible_le <= now()
          group by q order by count(*) desc, q limit 3),
    (select jsonb_build_object('id', a3.id, 'note', a3.note, 'texte', a3.texte, 'role', a3.role,
                               'relation', a3.relation, 'pseudo', p3.pseudo, 'created_at', a3.created_at)
     from comptes a3 join public.profiles p3 on p3.id = a3.author_id
     where a3.fiche_id = f.id and a3.note >= 4 and a3.texte is not null
     order by (select count(*) from public.utiles u where u.avis_id = a3.id) desc, a3.updated_at desc
     limit 1)
  from classes c
  join public.fiches f on f.id = c.fiche_id
  left join public.villes v on v.id = f.ville_id
  where c.rang <= 10
    -- Une ville n'a de top qu'à partir de 3 fiches éligibles dans ce rôle.
    and (p_ville_id is null or (select count(*) from scores) >= 3)
  order by c.rang;
end $$;

-- Palmarès par rôle (les lignes figées avant la v4 gardent role = null).
alter table public.palmares add column role text constraint palmares_role_check check (role = any (private.roles()));
alter table public.palmares drop constraint palmares_mois_ville_id_rang_key;
alter table public.palmares add constraint palmares_mois_ville_role_rang_key
  unique nulls not distinct (mois, ville_id, role, rang);

create or replace function private.figer_palmares(p_mois date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_mois date := coalesce(date_trunc('month', p_mois)::date, (private.mois_courant() - interval '1 month')::date);
  v_role text;
  v_ville int;
begin
  if exists (select 1 from public.palmares where mois = v_mois) then return; end if;
  foreach v_role in array private.roles() loop
    insert into public.palmares (mois, ville_id, role, rang, fiche_id, moyenne, nb, score)
      select v_mois, null, v_role, t.rang, t.fiche_id, t.moyenne, t.nb, t.score
      from public.top_du_mois(v_role, null, v_mois) t;
    for v_ville in select distinct ville_id from public.fiches
                   where owner_id is not null and dans_le_top and ville_id is not null loop
      insert into public.palmares (mois, ville_id, role, rang, fiche_id, moyenne, nb, score)
        select v_mois, v_ville, v_role, t.rang, t.fiche_id, t.moyenne, t.nb, t.score
        from public.top_du_mois(v_role, v_ville, v_mois) t;
    end loop;
  end loop;
end $$;

-- Droits -----------------------------------------------------------------------------------------------
revoke execute on function
  private.noter_role(uuid, text, text, int, boolean, numeric, text, text, text[], text)
from public, anon, authenticated;
grant execute on function private.roles(), private.qualites_du_role(text) to anon, authenticated;
revoke execute on function public.noter_v4(uuid, text, text, int, boolean, numeric, text, text, text[]) from public, anon;
grant execute on function public.noter_v4(uuid, text, text, int, boolean, numeric, text, text, text[]) to authenticated;
grant execute on function
  public.stats_par_role(uuid), public.qualites_de(uuid, text), public.repartition_de(uuid, text),
  public.a_la_une(int), public.top_du_mois(text, int, date)
to anon, authenticated;
grant select on public.fiche_stats to anon, authenticated, service_role;
grant execute on all functions in schema public, private to service_role;
