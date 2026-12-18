-- v3, précisions du Pilotage (docs/produit/recherche-v3.md) :
-- les avis de comptes de moins de 7 jours restent visibles mais ne comptent pas dans la moyenne,
-- et la fiche expose la répartition de ses notes par demi-étoile.

-- Colonne calculée : select('…, compte_recent') sur avis.
create function public.compte_recent(public.avis) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select created_at > now() - interval '7 days' from public.profiles where id = $1.author_id), false)
$$;

-- nb : avis comptés dans la moyenne ; nb_total : tous les avis visibles. moyenne est nulle sans avis compté.
create or replace view public.fiche_stats with (security_invoker = true) as
  select a.fiche_id,
         round(avg(a.note) filter (where p.created_at <= now() - interval '7 days'), 1)::numeric(2, 1) as moyenne,
         (count(*) filter (where p.created_at <= now() - interval '7 days'))::int as nb,
         count(*)::int as nb_total
  from public.avis a join public.profiles p on p.id = a.author_id
  group by a.fiche_id;

-- Les 10 demi-étoiles, de 0,5 à 5, avec 0 quand aucun avis compté ne porte cette note.
create function public.repartition_de(p_fiche_id uuid) returns table (note numeric, nb int)
language sql stable set search_path = '' as $$
  select n.note, count(a.id)::int
  from (select (i / 2.0)::numeric(2, 1) as note from generate_series(1, 10) i) n
  left join public.avis a on a.note = n.note and a.fiche_id = p_fiche_id
    and not a.masque and a.visible_le <= now()
    and not exists (select 1 from public.profiles p
                    where p.id = a.author_id and p.created_at > now() - interval '7 days')
  group by n.note order by n.note
$$;

grant select on public.fiche_stats to anon, authenticated, service_role;
grant execute on function public.compte_recent(public.avis), public.repartition_de(uuid)
  to anon, authenticated, service_role;
