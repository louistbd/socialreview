-- v5, sécurité 3/3 : limites par compte et par 24 h. Additive : aucune donnée supprimée.
-- Règles vérifiées par tests/db/local/regles/70_limites.sql et 85_conservation.sql.

-- Compteur d'actions, effacé après 2 jours. Il compte ce qui a été fait, même si c'est supprimé ensuite.
create table private.actions (
  user_id uuid not null references public.profiles on delete cascade,
  action text not null,
  fait_le timestamptz not null default now()
);
create index actions_user_id_idx on private.actions (user_id, action, fait_le);
create index actions_fait_le_idx on private.actions (fait_le);
alter table private.actions enable row level security;
insert into private.actions (user_id, action, fait_le)
  select author_id, 'avis', created_at from public.avis where created_at > now() - interval '24 hours';

-- « rate limit » est déjà traduit par l'appli (src/lib/erreurs.ts) : « Trop de tentatives, réessaie… ».
create function private.limiter(p_user uuid, p_action text, p_max int, p_erreur text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Un envoi à la fois par compte : deux envois simultanés ne passent pas tous les deux.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if (select count(*) from private.actions
      where user_id = p_user and action = p_action and fait_le > now() - interval '24 hours') >= p_max then
    raise exception '%', coalesce(p_erreur, 'rate limit (' || p_action || ')');
  end if;
  insert into private.actions (user_id, action) values (p_user, p_action);
end $$;

-- Avis (et donc fiches, créées avec leur premier avis) : 10 nouveaux. Modifier le sien ne compte pas.
create or replace function private.avis_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.expulse(new.author_id) then raise exception 'expulse'; end if;
  if exists (select 1 from public.fiches f join public.blocages b on b.bloqueur_id = f.owner_id
             where f.id = new.fiche_id and b.bloque_id = new.author_id) then
    raise exception 'bloque';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text, 0));
  if not exists (select 1 from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
                 and role is not distinct from new.role) then
    if new.role is not null
       and (select count(*) from public.avis where fiche_id = new.fiche_id and author_id = new.author_id
            and role is not null) >= 2 then
      raise exception 'trop_de_roles';
    end if;
    perform private.limiter(new.author_id, 'avis', 10, 'limite_jour');
  end if;
  return new;
end $$;

-- Signalements : 20, et 20 de plus pour « danger ». Contestations : 20. Le même envoi répété est ignoré.
create function private.signalement_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.conteste and exists (
    select 1 from public.signalements s
    where s.reporter_id = new.reporter_id and s.statut = 'en_attente' and not s.conteste and s.motif = new.motif
      and s.avis_id is not distinct from new.avis_id and s.fiche_id is not distinct from new.fiche_id
      and s.detail is not distinct from new.detail) then
    return null;
  end if;
  perform private.limiter(new.reporter_id,
    case when new.conteste then 'contestation' when new.motif = 'danger' then 'danger' else 'signalement' end, 20);
  return new;
end $$;
create trigger signalement_controle before insert on public.signalements
  for each row when (new.statut = 'en_attente') execute function private.signalement_controle();

-- Liens nom / @Insta proposés : 5. Reproposer le même ne compte pas.
create function private.lien_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.liens
             where fiche_id = new.fiche_id and insta = new.insta and statut = 'en_attente') then
    return null;
  end if;
  perform private.limiter(new.propose_par, 'lien', 5);
  return new;
end $$;
create trigger lien_controle before insert on public.liens
  for each row execute function private.lien_controle();

-- Le reste : arguments = colonne du compte, nom de l'action, maximum.
create function private.limite_simple() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limiter((to_jsonb(new) ->> tg_argv[0])::uuid, tg_argv[1], tg_argv[2]::int);
  return new;
end $$;
create trigger limite_simple before insert on public.claims
  for each row execute function private.limite_simple('user_id', 'recuperation', '5');
create trigger limite_simple before insert on public.blocages
  for each row execute function private.limite_simple('bloqueur_id', 'blocage', '50');
create trigger limite_simple before insert on public.utiles
  for each row execute function private.limite_simple('user_id', 'vote', '200');

-- La purge quotidienne efface aussi le compteur.
create or replace function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '12 months';
  delete from private.actions where fait_le < now() - interval '2 days';
end $$;

revoke all on private.actions from anon, authenticated;
grant all on private.actions to service_role;
revoke execute on function private.limiter(uuid, text, int, text), private.signalement_controle(),
  private.lien_controle(), private.limite_simple() from public, anon, authenticated;
grant execute on all functions in schema private to service_role;
