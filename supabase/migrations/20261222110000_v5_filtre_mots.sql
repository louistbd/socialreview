-- Le filtre refusait des avis tout à fait normaux : « le loyer arrivait en retard », « il sortait les ordures »,
-- « 1 place de parking », « 12 côté cour ». Additive : aucune donnée d'avis ne change.

-- « retard » est surtout un mot français ; « ordure » n'est une insulte qu'en visant quelqu'un.
delete from private.mots_interdits where mot in ('retard', 'ordure');
insert into private.mots_interdits (mot) values
  ('retarded'), ('quelle ordure'), ('une ordure'), ('cette ordure'), ('sale ordure'), ('grosse ordure'), ('vraie ordure')
on conflict do nothing;

-- « place » et « côte » ne comptent comme une adresse que suivis d'un nom (« 12 place de la Gare », « 8 côte du Palais »).
create or replace function private.info_privee(t text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(private.sans_accents(regexp_replace(t, 'côté', '-', 'gi')), '') ~ (
    '(^|[^0-9])(\+?1[\s.-]?)?\(?[2-9][0-9]{2}\)?[\s.-]?[0-9]{3}[\s.-]?[0-9]{4}([^0-9]|$)'
    || '|(^|[^0-9])(\+33[\s.-]?|0033[\s.-]?|0)[1-9]([\s.-]?[0-9]{2}){4}([^0-9]|$)'
    || '|\m[0-9]{1,5}(\s?(bis|ter))?,?\s+(rue|avenue|ave|av|boulevard|boul|bd|chemin|rang|route|impasse|allee'
    || '|quai|montee|croissant|terrasse|promenade|street|road'
    || '|place(?=\s+[a-z])(?!\s+(de\s+(parking|stationnement|garage)|pour|libre|dans|en|au|sur|et|a)\M)'
    || '|cote(?=\s+[a-z])(?!\s+(cour|rue|jardin|nord|sud|est|ouest)\M))\M')
$$;
