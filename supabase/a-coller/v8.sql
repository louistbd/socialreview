-- Avisé v8 : le top en direct, à coller dans Supabase (SQL Editor), puis Run.
-- Après v7.sql. L'appli déjà en ligne continue de marcher.
-- Tout passe, ou rien ne change. Le relancer par erreur est sans danger.
begin;

do $verif$
begin
  if 'é' <> chr(233) then
    raise exception 'ARRET, rien n''a change : les accents ont ete abimes pendant la copie.';
  end if;
  if to_regclass('public.retours') is null then
    raise exception 'ARRET, rien n''a change : il faut d''abord coller v7.sql (ou mauvais projet ?).';
  end if;
end $verif$;

-- ===== 20261225100000_v8_top_direct.sql =====
-- v8 : le top en direct (Louis, 2026-12-24 : ne plus attendre la fin du mois pour voir qui est bien noté).
-- Sans mois, top_du_mois classe tous les avis publiés, comme la note affichée sur la fiche, dès 2 personnes. Avec un mois,
-- rien ne change : c'est le palmarès figé le 1er, et ses badges (private.figer_palmares donne toujours le mois).
-- Additive : même nom, mêmes colonnes. L'appli d'avant marche avec, celle d'après marche sans.
-- Avant d'ouvrir au public : remonter le seuil de 2 et ne plus compter les comptes tout neufs (docs/securite/reglages-essai.md).
create or replace function public.top_du_mois(p_role text, p_ville_id int default null, p_mois date default null)
returns table (rang int, fiche_id uuid, nom text, insta text, ville text, role text, moyenne numeric, nb int,
               score numeric, qualites text[], meilleur_avis jsonb)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_direct boolean := p_mois is null;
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
      and not a.masque and a.visible_le <= now()
      and (v_direct or (
        a.updated_at >= b.debut and a.updated_at < b.fin
        and p.created_at <= a.updated_at - interval '7 days'
        -- Réciproque : la personne notée a noté, le même mois et quel que soit le rôle, une fiche de l'auteur.
        and not exists (
          select 1 from public.avis r join public.fiches rf on rf.id = r.fiche_id
          where rf.owner_id = a.author_id and r.author_id = f.owner_id
            and r.updated_at >= b.debut and r.updated_at < b.fin)))
  ),
  scores as (
    -- Les réglages, à un seul endroit : 5 avis fictifs à 3,5 ★ ; 5 auteurs distincts pour le palmarès, 2 en direct.
    -- En direct, personne sous 4 ★ : le dernier d'une liste courte ne doit pas passer pour le pire.
    select c.fiche_id, count(*)::int as nb, avg(c.note) as moy,
           (5 * 3.5 + sum(c.note)) / (5 + count(*)) as score
    from comptes c group by c.fiche_id having count(distinct c.author_id) >= case when v_direct then 2 else 5 end
      and (not v_direct or avg(c.note) >= 4)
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
    -- Une ville n'a de palmarès qu'à partir de 3 fiches éligibles dans ce rôle.
    and (v_direct or p_ville_id is null or (select count(*) from scores) >= 3)
  order by c.rang;
end $$;

-- Note cette correction dans l'historique de Supabase, s'il existe, pour qu'elle ne soit pas rejouée.
do $histo$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name) values ('20261225100000', 'v8_top_direct')
    on conflict do nothing;
  end if;
end $histo$;

commit;

select 'C''est bon : la v8 est dans la base.' as resultat;
