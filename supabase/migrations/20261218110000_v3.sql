-- Avisé v3 (pôle Fonctions) : comment tu le connais, qualités, délai de 24 h, « Utile », contester,
-- top du mois, à la une, charte, visibilité. Additif : aucune donnée supprimée.
-- Contrat : docs/produit/v3-cahier-des-charges.md ; règles du top : docs/produit/top-du-mois.md.

-- 1. Comment tu le connais ? (les anciens avis prennent « autre ») ------------------------------
alter table public.avis add column relation text not null default 'autre'
  constraint avis_relation_check check (relation in
    ('ami', 'coloc', 'collegue', 'etudes', 'date', 'ex', 'famille', 'voisin', 'client', 'autre'));

-- 2. Qualités : 0 à 3, liste fermée, positives seulement ---------------------------------------
alter table public.avis add column qualites text[] not null default '{}'
  constraint avis_qualites_check check (cardinality(qualites) <= 3 and qualites <@ array[
    'drole', 'fiable', 'genereux', 'ponctuel', 'bon_conseil', 'ecoute', 'honnete', 'respectueux',
    'motivant', 'creatif', 'calme', 'bon_vivant']);

-- 3. Délai de 24 h sur les avis à 2 ★ ou moins (les anciens restent visibles) -------------------
alter table public.avis add column visible_le timestamptz;
update public.avis set visible_le = created_at;
alter table public.avis alter column visible_le set not null, alter column visible_le set default now();

-- Passer au-dessus de 2 ★ publie tout de suite ; passer de plus de 2 ★ à 2 ★ ou moins relance 24 h ;
-- modifier un avis déjà à 2 ★ ou moins ne relance pas le délai.
create function private.avis_visible_le() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.visible_le := new.created_at + (case when new.note <= 2 then interval '24 hours' else interval '0' end);
  elsif new.note > 2 then
    new.visible_le := least(old.visible_le, now());
  elsif old.note > 2 then
    new.visible_le := now() + interval '24 hours';
  end if;
  return new;
end $$;
create trigger avis_visible_le before insert or update of note on public.avis
  for each row execute function private.avis_visible_le();

-- 4. Règle de visibilité : sans compte, fiches récupérées seulement -----------------------------
drop policy "lecture publique" on public.fiches;
create policy "sans compte : fiches récupérées" on public.fiches for select to anon
  using (owner_id is not null);
create policy "connecté : toutes" on public.fiches for select to authenticated using (true);

drop policy "lecture : ni masqué ni bloqué" on public.avis;
create policy "lecture : visible" on public.avis for select to anon, authenticated
  using (author_id = (select auth.uid()) or (select private.is_admin())
         or (not masque and visible_le <= now()
             and author_id not in (select private.mes_bloques())
             and ((select auth.uid()) is not null
                  or exists (select 1 from public.fiches f where f.id = fiche_id and f.owner_id is not null))));

drop policy "lecture publique" on public.reponses;
create policy "lecture : avis visible" on public.reponses for select to anon, authenticated
  using (exists (select 1 from public.avis a where a.id = avis_id));

-- 5. Bouton « Utile » ---------------------------------------------------------------------------
create table public.utiles (
  avis_id uuid not null references public.avis on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (avis_id, user_id)
);
create index utiles_user_id_idx on public.utiles (user_id);
alter table public.utiles enable row level security; -- aucune lecture directe : voir nb_utiles, mon_utile

-- Colonnes calculées : select('…, nb_utiles, mon_utile') sur avis.
create function public.nb_utiles(public.avis) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.utiles where avis_id = $1.id
$$;
create function public.mon_utile(public.avis) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.utiles where avis_id = $1.id and user_id = (select auth.uid()))
$$;

create function public.utile(p_avis_id uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_a public.avis;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  select * into v_a from public.avis where id = p_avis_id;
  if not found then raise exception 'introuvable'; end if;
  if v_a.author_id = v_uid then raise exception 'auto_utile'; end if;
  if v_a.masque or v_a.visible_le > now() then raise exception 'introuvable'; end if;
  if p_oui then
    insert into public.utiles (avis_id, user_id) values (p_avis_id, v_uid) on conflict do nothing;
  else
    delete from public.utiles where avis_id = p_avis_id and user_id = v_uid;
  end if;
end $$;

-- 6. Contester un avis : un signalement prioritaire de la propriétaire de la fiche ---------------
-- File de l'admin : signalements en attente, triés par conteste desc, created_at.
alter table public.signalements add column conteste boolean not null default false;
create unique index signalements_conteste_key on public.signalements (avis_id, reporter_id)
  where conteste and statut = 'en_attente';
create index signalements_file_idx on public.signalements (conteste desc, created_at)
  where statut = 'en_attente';

drop policy "on signale en son nom" on public.signalements;
create policy "on signale en son nom" on public.signalements for insert to authenticated
  with check (reporter_id = (select auth.uid()) and not conteste);

-- Une contestation ne compte pas pour le masquage : l'avis contesté reste visible en attendant.
create or replace function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    update public.avis set masque = (
      select count(distinct reporter_id) >= 3 from public.signalements
      where avis_id = new.avis_id and statut = 'en_attente' and not conteste)
    where id = new.avis_id;
  end if;
  return null;
end $$;

create function public.contester(p_avis_id uuid, p_raison text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_raison text := nullif(btrim(p_raison), '');
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
                 where a.id = p_avis_id and f.owner_id = v_uid) then
    raise exception 'interdit';
  end if;
  if v_raison is null then raise exception 'raison_requise'; end if;
  insert into public.signalements (avis_id, motif, detail, reporter_id, conteste)
  values (p_avis_id, 'autre', v_raison, v_uid, true)
  on conflict (avis_id, reporter_id) where conteste and statut = 'en_attente'
  do update set detail = excluded.detail;
end $$;

-- 7. Top du mois -------------------------------------------------------------------------------
alter table public.fiches add column dans_le_top boolean not null default true;

create table public.exclusions_top (
  fiche_id uuid not null references public.fiches on delete cascade,
  mois date not null,
  created_at timestamptz not null default now(),
  primary key (fiche_id, mois)
);
alter table public.exclusions_top enable row level security; -- lue par a_surveiller()

create table public.palmares (
  mois date not null,
  ville_id int references public.villes, -- null : top monde
  rang int not null check (rang between 1 and 10),
  fiche_id uuid not null references public.fiches on delete cascade,
  moyenne numeric(2, 1) not null,
  nb int not null,
  score numeric(3, 2) not null,
  created_at timestamptz not null default now(),
  unique nulls not distinct (mois, ville_id, rang)
);
create index palmares_fiche_id_idx on public.palmares (fiche_id);
alter table public.palmares enable row level security;
-- Couper l'interrupteur retire aussi la fiche des palmarès passés.
create policy "lecture : fiches qui acceptent le top" on public.palmares for select to anon, authenticated
  using (exists (select 1 from public.fiches f where f.id = fiche_id and f.owner_id is not null and f.dans_le_top));

create function private.mois_courant() returns date
language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'America/Montreal')::date
$$;

-- Lecture publique : seules des fiches récupérées qui acceptent le top en sortent.
create function public.top_du_mois(p_ville_id int default null, p_mois date default null)
returns table (rang int, fiche_id uuid, nom text, insta text, ville text, moyenne numeric, nb int,
               score numeric, qualites text[], meilleur_avis jsonb)
language sql stable security definer set search_path = '' as $$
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
    where a.updated_at >= b.debut and a.updated_at < b.fin
      and not a.masque and a.visible_le <= now()
      and p.created_at <= a.updated_at - interval '7 days'
      -- Réciproque : la personne notée a noté, le même mois, une fiche de l'auteur.
      and not exists (
        select 1 from public.avis r join public.fiches rf on rf.id = r.fiche_id
        where rf.owner_id = a.author_id and r.author_id = f.owner_id
          and r.updated_at >= b.debut and r.updated_at < b.fin)
  ),
  scores as (
    -- Les réglages du top, à un seul endroit : 5 avis fictifs à 3,5 ★, 5 avis comptés au moins.
    select c.fiche_id, count(*)::int as nb, avg(c.note) as moy,
           (5 * 3.5 + sum(c.note)) / (5 + count(*)) as score
    from comptes c group by c.fiche_id having count(*) >= 5
  ),
  classes as (
    select s.*, row_number() over (order by s.score desc, s.nb desc, s.fiche_id)::int as rang from scores s
  )
  select c.rang, f.id, f.nom, f.insta, v.nom, round(c.moy, 1), c.nb, round(c.score, 2),
    array(select q from public.avis a2, unnest(a2.qualites) q
          where a2.fiche_id = f.id and not a2.masque and a2.visible_le <= now()
          group by q order by count(*) desc, q limit 3),
    (select jsonb_build_object('id', a3.id, 'note', a3.note, 'texte', a3.texte, 'relation', a3.relation,
                               'pseudo', p3.pseudo, 'created_at', a3.created_at)
     from comptes a3 join public.profiles p3 on p3.id = a3.author_id
     where a3.fiche_id = f.id and a3.note >= 4 and a3.texte is not null
     order by (select count(*) from public.utiles u where u.avis_id = a3.id) desc, a3.updated_at desc
     limit 1)
  from classes c
  join public.fiches f on f.id = c.fiche_id
  left join public.villes v on v.id = f.ville_id
  where c.rang <= 10
    -- Une ville n'a de top qu'à partir de 3 fiches éligibles.
    and (p_ville_id is null or (select count(*) from scores) >= 3)
  order by c.rang
$$;

create function public.regler_top(p_fiche_id uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fiches set dans_le_top = p_oui where id = p_fiche_id and owner_id = auth.uid();
  if not found then raise exception 'interdit'; end if;
end $$;

-- Admin : exclure une fiche du top du mois en cours.
create function public.exclure_du_top(p_fiche_id uuid, p_exclure boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  if p_exclure then
    insert into public.exclusions_top (fiche_id, mois) values (p_fiche_id, private.mois_courant())
    on conflict do nothing;
  else
    delete from public.exclusions_top where fiche_id = p_fiche_id and mois = private.mois_courant();
  end if;
end $$;

-- Admin, écran « À surveiller » : fiches dont plus de la moitié des avis du mois viennent de
-- comptes de moins de 30 jours.
create function public.a_surveiller()
returns table (fiche_id uuid, nom text, insta text, ville text, nb int, nb_neufs int, exclu boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  return query
  select f.id, f.nom, f.insta, v.nom, count(*)::int,
         (count(*) filter (where p.created_at > now() - interval '30 days'))::int,
         exists (select 1 from public.exclusions_top e where e.fiche_id = f.id and e.mois = private.mois_courant())
  from public.fiches f
  join public.avis a on a.fiche_id = f.id
  join public.profiles p on p.id = a.author_id
  left join public.villes v on v.id = f.ville_id
  where f.owner_id is not null and f.dans_le_top and not a.masque
    and a.updated_at >= private.mois_courant()::timestamp at time zone 'America/Montreal'
  group by f.id, v.nom
  having (count(*) filter (where p.created_at > now() - interval '30 days')) * 2 > count(*)
  order by count(*) desc;
end $$;

-- Fige le palmarès d'un mois (par défaut le mois écoulé) : top monde et top de chaque ville.
-- Un mois déjà figé ne bouge plus.
create function private.figer_palmares(p_mois date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_mois date := coalesce(date_trunc('month', p_mois)::date, (private.mois_courant() - interval '1 month')::date);
  v_ville int;
begin
  if exists (select 1 from public.palmares where mois = v_mois) then return; end if;
  insert into public.palmares (mois, ville_id, rang, fiche_id, moyenne, nb, score)
    select v_mois, null, t.rang, t.fiche_id, t.moyenne, t.nb, t.score from public.top_du_mois(null, v_mois) t;
  for v_ville in select distinct ville_id from public.fiches
                 where owner_id is not null and dans_le_top and ville_id is not null loop
    insert into public.palmares (mois, ville_id, rang, fiche_id, moyenne, nb, score)
      select v_mois, v_ville, t.rang, t.fiche_id, t.moyenne, t.nb, t.score from public.top_du_mois(v_ville, v_mois) t;
  end loop;
end $$;

create function public.figer_palmares(p_mois date default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  perform private.figer_palmares(p_mois);
end $$;

-- 8. Accueil et fiche (lecture sous RLS : masqués, délai, blocages, visibilité s'appliquent) -----
create function public.a_la_une(p_ville_id int default null)
returns table (id uuid, note numeric, texte text, relation text, qualites text[], created_at timestamptz,
               pseudo text, fiche_id uuid, nom text, insta text, ville text)
language sql stable set search_path = '' as $$
  select a.id, a.note, a.texte, a.relation, a.qualites, a.created_at, p.pseudo, f.id, f.nom, f.insta, v.nom
  from public.avis a
  join public.fiches f on f.id = a.fiche_id
  join public.profiles p on p.id = a.author_id
  left join public.villes v on v.id = f.ville_id
  where a.note >= 4 and a.texte is not null and not a.masque and a.visible_le <= now()
    and f.owner_id is not null and f.dans_le_top
    and (p_ville_id is null or f.ville_id = p_ville_id)
  order by a.created_at desc
  limit 30
$$;

create function public.qualites_de(p_fiche_id uuid) returns table (qualite text, nb int)
language sql stable set search_path = '' as $$
  select q, count(*)::int from public.avis a, unnest(a.qualites) q
  where a.fiche_id = p_fiche_id and not a.masque and a.visible_le <= now()
  group by q order by count(*) desc, q
$$;

-- 9. Accord à la charte à l'inscription (en plus des 18 ans) -------------------------------------
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.raw_user_meta_data ->> 'majeur') is distinct from 'true' then
    raise exception 'majeur_requis';
  end if;
  if (new.raw_user_meta_data ->> 'charte') is distinct from 'true' then
    raise exception 'charte_requise';
  end if;
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end $$;

-- 10. noter_v3 : noter avec la relation et les qualités. noter reste en place (relation « autre »).
create function public.noter_v3(
  p_fiche_id uuid, p_nom text, p_insta text, p_ville_id int, p_adulte boolean,
  p_note numeric, p_texte text, p_relation text, p_qualites text[] default '{}'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_fiche uuid;
begin
  if p_relation is null then raise exception 'relation_requise'; end if;
  v_fiche := public.noter(p_fiche_id, p_nom, p_insta, p_ville_id, p_adulte, p_note, p_texte);
  update public.avis
  set relation = p_relation,
      qualites = array(select distinct q from unnest(coalesce(p_qualites, '{}')) q order by q)
  where fiche_id = v_fiche and author_id = auth.uid();
  return v_fiche;
end $$;

-- Droits -----------------------------------------------------------------------------------------
revoke all on public.utiles, public.exclusions_top, public.palmares from anon, authenticated;
grant select on public.palmares to anon, authenticated;
grant all on public.utiles, public.exclusions_top, public.palmares to service_role;

revoke execute on function
  private.figer_palmares(date), private.mois_courant(), private.avis_visible_le()
from public, anon, authenticated;
revoke execute on function
  public.noter_v3(uuid, text, text, int, boolean, numeric, text, text, text[]),
  public.utile(uuid, boolean), public.contester(uuid, text), public.regler_top(uuid, boolean),
  public.exclure_du_top(uuid, boolean), public.a_surveiller(), public.figer_palmares(date)
from public, anon;
grant execute on function
  public.noter_v3(uuid, text, text, int, boolean, numeric, text, text, text[]),
  public.utile(uuid, boolean), public.contester(uuid, text), public.regler_top(uuid, boolean),
  public.exclure_du_top(uuid, boolean), public.a_surveiller(), public.figer_palmares(date)
to authenticated;
grant execute on function
  public.top_du_mois(int, date), public.a_la_une(int), public.qualites_de(uuid),
  public.nb_utiles(public.avis), public.mon_utile(public.avis)
to anon, authenticated;
grant execute on all functions in schema public, private to service_role;
