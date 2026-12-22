-- Avisé v6 : droits des personnes, modération et anonymat, à coller dans Supabase (SQL Editor), puis Run.
-- Après v5.sql et v5-suite.sql, et APRÈS la mise en ligne de la nouvelle appli : l'ancienne ne marcherait plus.
-- Tout passe, ou rien ne change. Le relancer par erreur est sans danger : il s'arrête tout de suite.
begin;

do $verif$
begin
  if 'é' <> chr(233) then
    raise exception 'ARRET, rien n''a change : les accents ont ete abimes pendant la copie.';
  end if;
  if to_regprocedure('private.copie_sans_auteur()') is null then
    raise exception 'ARRET, rien n''a change : il faut d''abord coller v5.sql puis v5-suite.sql (ou mauvais projet ?).';
  end if;
  if to_regclass('public.demandes_retrait') is not null then
    raise exception 'ARRET, rien n''a change : la v6 est deja dans la base.';
  end if;
end $verif$;

-- ===== 20261223100000_v6_droits_personnes.sql =====
-- v6 : droits des personnes. Additive : l'appli d'avant continue de marcher.
-- Règles vérifiées par tests/db/local/regles/46_signaleurs_recents.sql, 87_retraits.sql et 88_mes_donnees.sql.

-- 1. Preuve d'accord ------------------------------------------------------------------------
-- La version des textes acceptée à l'inscription. À part : `profiles` se lit entre membres, et la personne peut
-- modifier elle-même ses métadonnées d'inscription.
create table private.accords (
  user_id uuid primary key references public.profiles on delete cascade,
  version_textes text,
  accepte_le timestamptz not null default now()
);
revoke all on private.accords from public, anon, authenticated;
grant all on private.accords to service_role;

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
  -- Version absente ou bizarre : l'accord est daté quand même, sans version.
  insert into private.accords (user_id, version_textes)
    values (new.id, substring(new.raw_user_meta_data ->> 'version_textes' from '^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$'));
  return new;
end $$;

-- 2. Demandes de retrait, avec ou sans compte -----------------------------------------------
create table public.demandes_retrait (
  id uuid primary key default gen_random_uuid(),
  nom text check (char_length(nom) <= 100),
  insta text check (char_length(insta) <= 100),
  lien text check (char_length(lien) <= 500),
  courriel text not null check (char_length(courriel) <= 254),
  motif text not null check (motif in ('pas_moi_accord', 'faux', 'info_privee', 'danger', 'autre')),
  message text check (char_length(message) <= 2000),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'traitee', 'refusee')),
  created_at timestamptz not null default now(),
  traite_le timestamptz
);
create index demandes_retrait_statut_idx on public.demandes_retrait (statut, created_at);
alter table public.demandes_retrait enable row level security;
revoke all on public.demandes_retrait from public, anon, authenticated;
grant select on public.demandes_retrait to authenticated;
grant all on public.demandes_retrait to service_role;
create policy "admin lit" on public.demandes_retrait for select to authenticated using ((select private.is_admin()));

-- L'origine d'un envoi sans compte : une empreinte, avec un sel au hasard qui change chaque jour (heure UTC) puis
-- est effacé. Sans le sel, l'empreinte ne mène plus à une adresse. L'adresse n'est jamais écrite.
create table private.sels (jour date primary key, sel text not null);
create table private.retraits_envois (empreinte bytea, fait_le timestamptz not null default now());
create index retraits_envois_idx on private.retraits_envois (fait_le);
revoke all on private.sels, private.retraits_envois from public, anon, authenticated;
grant all on private.sels, private.retraits_envois to service_role;

create function private.empreinte_origine() returns bytea
language plpgsql security definer set search_path = '' as $$
declare
  v_jour date := (now() at time zone 'UTC')::date;
  v_entetes json;
  v_ip inet;
  v_sel text;
begin
  -- cf-connecting-ip est écrit par l'hébergeur ; x-forwarded-for peut être inventé : le plafond général prend le relais.
  begin
    v_entetes := nullif(current_setting('request.headers', true), '')::json;
    v_ip := btrim(coalesce(nullif(v_entetes ->> 'cf-connecting-ip', ''),
                           split_part(v_entetes ->> 'x-forwarded-for', ',', 1)))::inet;
  exception when others then
    v_ip := null;
  end;
  if v_ip is null then return null; end if;
  -- En IPv6, une même connexion dispose de tout un bloc /64.
  v_ip := case family(v_ip) when 6 then network(set_masklen(v_ip, 64))::inet else set_masklen(v_ip, 32) end;
  delete from private.sels where jour < v_jour;
  insert into private.sels (jour, sel) values (v_jour, gen_random_uuid()::text || gen_random_uuid()::text)
    on conflict do nothing;
  select sel into v_sel from private.sels where jour = v_jour;
  return sha256(convert_to(v_sel || host(v_ip), 'UTF8'));
end $$;

-- Ne dit jamais si une fiche existe : même réponse vide dans tous les cas.
create function public.demander_retrait(p_nom text, p_insta text, p_lien text, p_courriel text, p_motif text, p_message text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  -- Ni caractère de contrôle, ni caractère invisible ou qui renverse l'affichage : l'admin lit ce qui a été écrit.
  c_caches constant text := '[\u0001-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]';
  v_nom text := nullif(btrim(regexp_replace(p_nom, c_caches, '', 'g')), '');
  v_insta text := private.insta_propre(regexp_replace(p_insta, c_caches, '', 'g'));
  v_lien text := nullif(btrim(regexp_replace(p_lien, c_caches, '', 'g')), '');
  v_courriel text := lower(btrim(regexp_replace(p_courriel, c_caches, '', 'g')));
  v_message text := nullif(btrim(regexp_replace(p_message, '[\u0001-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]', '', 'g')), '');
  v_empreinte bytea;
begin
  if coalesce(v_nom, v_insta, v_lien) is null then raise exception 'personne_requise'; end if;
  if p_motif is null or p_motif not in ('pas_moi_accord', 'faux', 'info_privee', 'danger', 'autre') then
    raise exception 'motif_invalide';
  end if;
  if char_length(v_nom) > 100 or char_length(v_insta) > 100 or char_length(v_lien) > 500 or char_length(v_message) > 2000 then
    raise exception 'texte_trop_long';
  end if;
  if v_courriel is null or char_length(v_courriel) > 254
     or v_courriel !~ '^[^\s@<>"(),:;\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$' then
    raise exception 'courriel_invalide';
  end if;
  -- Une adresse web, ou un lien de l'appli : jamais « javascript: » ni un autre schéma.
  if v_lien ~* '^[a-z][a-z0-9+.-]*:' and v_lien !~* '^(https?|appliavis)://' then raise exception 'lien_invalide'; end if;

  -- Un envoi à la fois : les limites tiennent face à des envois simultanés.
  perform pg_advisory_xact_lock(hashtextextended('demander_retrait', 0));
  -- La même demande renvoyée (double appui) ne compte qu'une fois.
  if exists (select 1 from public.demandes_retrait d
             where d.statut = 'en_attente' and d.courriel = v_courriel and d.motif = p_motif
               and d.nom is not distinct from v_nom and d.insta is not distinct from v_insta
               and d.lien is not distinct from v_lien and d.message is not distinct from v_message) then
    return;
  end if;

  if auth.uid() is not null then
    perform private.limiter(auth.uid(), 'retrait', 5);
  else
    delete from private.retraits_envois where fait_le < now() - interval '24 hours';
    v_empreinte := private.empreinte_origine();
    if v_empreinte is not null
       and (select count(*) from private.retraits_envois where empreinte = v_empreinte) >= 5 then
      raise exception 'rate limit (retrait)';
    end if;
    -- Plafond général, par heure : même saturé, il se libère vite. Il ne touche pas les personnes connectées.
    if (select count(*) from private.retraits_envois where fait_le > now() - interval '1 hour') >= 100 then
      raise exception 'rate limit (retrait_general)';
    end if;
    insert into private.retraits_envois (empreinte) values (v_empreinte);
  end if;

  insert into public.demandes_retrait (nom, insta, lien, courriel, motif, message)
  values (v_nom, v_insta, v_lien, v_courriel, p_motif, v_message);
end $$;

create function public.traiter_demande_retrait(p_id uuid, p_statut text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  if p_statut is null or p_statut not in ('traitee', 'refusee') then raise exception 'statut_invalide'; end if;
  update public.demandes_retrait set statut = p_statut, traite_le = now() where id = p_id and statut = 'en_attente';
  if not found then raise exception 'introuvable'; end if;
end $$;

-- 3. Archives : le départ d'un signaleur retire son identifiant ------------------------------
-- `reporter_id` seulement ; ce qui a été signalé et pourquoi reste.
create function private.sans_signaleurs_partis(p jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when jsonb_typeof(p) = 'object' and p ->> 'reporter_id' is not null
                   and not exists (select 1 from public.profiles where id::text = p ->> 'reporter_id')
              then p - 'reporter_id' else p end
$$;
create function private.nettoyer_archives() returns void
language sql security definer set search_path = '' as $$
  update public.archives a set contenu = n.contenu, signalement = n.signalement
  from (select id, private.sans_signaleurs_partis(signalement) as signalement,
               case when jsonb_typeof(contenu -> 'signalements') = 'array' then
                 jsonb_set(contenu, '{signalements}', coalesce(
                   (select jsonb_agg(private.sans_signaleurs_partis(e) order by i)
                    from jsonb_array_elements(contenu -> 'signalements') with ordinality x(e, i)), '[]'::jsonb))
               else contenu end as contenu
        from public.archives) n
  where n.id = a.id and (n.contenu is distinct from a.contenu or n.signalement is distinct from a.signalement)
$$;
create function private.archives_sans_signaleur() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.nettoyer_archives();
  return null;
end $$;
create trigger archives_sans_signaleur after delete on public.profiles
  for each statement execute function private.archives_sans_signaleur();
select private.nettoyer_archives();

-- 4. Masquage : un compte de moins de 3 jours au moment où il signale ne compte pas ----------
-- Son signalement reste dans la file. Les signalements d'avant cette migration comptent comme avant.
alter table public.signalements add column signaleur_recent boolean not null default false;

create or replace function private.signalement_copie() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select jsonb_build_object('note', a.note, 'texte', a.texte, 'role', a.role, 'author_id', a.author_id, 'updated_at', a.updated_at)
    into new.avis_signale from public.avis a where a.id = new.avis_id;
  new.signaleur_recent := exists (select 1 from public.profiles p
                                  where p.id = new.reporter_id and p.created_at > now() - interval '3 days');
  return new;
end $$;

create or replace function private.doit_masquer(p_avis_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(distinct s.reporter_id) >= 3 from public.signalements s
          where s.avis_id = a.id and s.statut = 'en_attente' and not s.conteste and not s.signaleur_recent
            and not exists (select 1 from public.signalements r
                            where r.avis_id = a.id and r.reporter_id = s.reporter_id and r.statut = 'rejete'
                              and not r.conteste and coalesce(r.traite_le, r.created_at) >= a.updated_at))
      or private.expulse(a.author_id)
  from public.avis a where a.id = p_avis_id
$$;

-- Le départ d'un signaleur qui ne comptait pas ne change rien.
create or replace function private.maj_masque_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not old.signaleur_recent and old.created_at >= now() - interval '12 months'
     and (select count(distinct reporter_id) >= 2 from public.signalements
          where avis_id = old.avis_id and statut = 'en_attente' and not conteste and not signaleur_recent) then
    update public.avis set masque = private.doit_masquer(id) where id = old.avis_id;
  end if;
  return null;
end $$;

-- 5. Purge quotidienne étendue ---------------------------------------------------------------
create or replace function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where case when statut = 'en_attente' then created_at else coalesce(traite_le, created_at) end < now() - interval '12 months';
  update public.signalements set avis_signale = null
  where avis_signale is not null and statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '90 days';
  delete from private.actions where fait_le < now() - interval '2 days';
  delete from public.demandes_retrait
  where case when statut = 'en_attente' then created_at < now() - interval '24 months'
             else coalesce(traite_le, created_at) < now() - interval '12 months' end;
  delete from private.sels where jour < (now() at time zone 'UTC')::date;
  delete from private.retraits_envois where fait_le < now() - interval '24 hours';
  perform private.nettoyer_archives();
end $$;

-- 6. Mes données -----------------------------------------------------------------------------
-- Tout ce que la base garde sur la personne connectée. Sur les autres : seulement ce qu'elle voit déjà dans l'appli.
-- `non_inclus` nomme ce qui existe peut-être mais n'est pas donné ici : le dire sans mettre quelqu'un en danger.
create function public.mes_donnees() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v jsonb;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles where id = v_uid) then raise exception 'introuvable'; end if;
  select jsonb_build_object(
    'extrait_le', now(),
    'compte', (select jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'courriel', u.email, 'cree_le', p.created_at,
                 'derniere_connexion', to_jsonb(u) ->> 'last_sign_in_at', 'is_admin', p.is_admin,
                 'inscription', u.raw_user_meta_data)
               from public.profiles p join auth.users u on u.id = p.id where p.id = v_uid),
    'accord', (select jsonb_build_object('version_textes', c.version_textes, 'accepte_le', c.accepte_le)
               from private.accords c where c.user_id = v_uid),
    'expulsion', (select jsonb_build_object('le', e.created_at) from public.expulsions e where e.user_id = v_uid),
    'fiches', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 'insta', f.insta, 'ville', vi.nom,
                 'region', f.region, 'dans_le_top', f.dans_le_top, 'cree_le', f.created_at,
                 'avis_recus', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'note', a.note, 'texte', a.texte,
                     'role', a.role, 'qualites', a.qualites, 'pseudo', p.pseudo, 'cree_le', a.created_at) order by a.created_at), '[]')
                   from public.avis a join public.profiles p on p.id = a.author_id
                   where a.fiche_id = f.id and a.role is not null and not a.masque and a.visible_le <= now()
                     and a.author_id not in (select private.mes_bloques())),
                 'palmares', (select coalesce(jsonb_agg(to_jsonb(m) - 'fiche_id' order by m.mois), '[]')
                              from public.palmares m where m.fiche_id = f.id)) order by f.created_at), '[]')
               from public.fiches f left join public.villes vi on vi.id = f.ville_id where f.owner_id = v_uid),
    'fiches_creees', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 'insta', f.insta, 'cree_le', f.created_at) order by f.created_at), '[]')
               from private.fiches_createurs c join public.fiches f on f.id = c.fiche_id where c.user_id = v_uid),
    'avis', (select coalesce(jsonb_agg((to_jsonb(a) - 'author_id') || jsonb_build_object('fiche_nom', f.nom, 'fiche_insta', f.insta) order by a.created_at), '[]')
             from public.avis a join public.fiches f on f.id = a.fiche_id where a.author_id = v_uid),
    'reponses', (select coalesce(jsonb_agg(jsonb_build_object('avis_id', r.avis_id, 'texte', r.texte, 'cree_le', r.created_at) order by r.created_at), '[]')
                 from public.reponses r join public.avis a on a.id = r.avis_id join public.fiches f on f.id = a.fiche_id
                 where f.owner_id = v_uid),
    -- Sans la copie de l'avis signalé : elle peut contenir un texte que la personne ne voit pas.
    'signalements_et_contestations', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'fiche_id', s.fiche_id,
                   'avis_id', s.avis_id, 'conteste', s.conteste, 'motif', s.motif, 'motif_contestation', s.motif_contestation,
                   'detail', s.detail, 'statut', s.statut, 'cree_le', s.created_at, 'traite_le', s.traite_le) order by s.created_at), '[]')
                 from public.signalements s where s.reporter_id = v_uid),
    'recuperations', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id' order by c.created_at), '[]') from public.claims c where c.user_id = v_uid),
    'liens_proposes', (select coalesce(jsonb_agg(to_jsonb(l) - 'propose_par' order by l.created_at), '[]') from public.liens l where l.propose_par = v_uid),
    'blocages', (select coalesce(jsonb_agg(jsonb_build_object('pseudo', p.pseudo, 'id', b.bloque_id, 'cree_le', b.created_at) order by b.created_at), '[]')
                 from public.blocages b join public.profiles p on p.id = b.bloque_id where b.bloqueur_id = v_uid),
    'votes_utile', (select coalesce(jsonb_agg(jsonb_build_object('avis_id', t.avis_id, 'cree_le', t.created_at) order by t.created_at), '[]')
                    from public.utiles t where t.user_id = v_uid),
    'actions_recentes', (select coalesce(jsonb_agg(jsonb_build_object('action', x.action, 'fait_le', x.fait_le) order by x.fait_le), '[]')
                         from private.actions x where x.user_id = v_uid),
    'archives', jsonb_build_object(
      'avis_retires', (select coalesce(jsonb_agg(jsonb_build_object('retire_le', x.retire_le, 'note', x.a -> 'note', 'texte', x.a -> 'texte',
                         'role', x.a -> 'role', 'cree_le', x.a -> 'created_at') order by x.retire_le), '[]')
                       from (select h.retire_le, h.contenu as a from public.archives h where h.type = 'avis'
                             union all
                             select h.retire_le, e from public.archives h, jsonb_array_elements(h.contenu -> 'avis') e where h.type = 'fiche') x
                       where x.a ->> 'author_id' = v_uid::text),
      'fiches_retirees', (select coalesce(jsonb_agg(jsonb_build_object('retire_le', h.retire_le, 'nom', h.contenu -> 'nom', 'insta', h.contenu -> 'insta') order by h.retire_le), '[]')
                          from public.archives h where h.type = 'fiche' and h.contenu ->> 'owner_id' = v_uid::text)),
    'non_inclus', jsonb_build_array('signalements_recus', 'exclusion_du_top', 'demandes_de_retrait', 'journaux_de_connexion')
  ) into v;
  return v;
end $$;

-- Droits ---------------------------------------------------------------------------------------
revoke execute on function private.empreinte_origine(), private.sans_signaleurs_partis(jsonb), private.nettoyer_archives(),
  private.archives_sans_signaleur() from public, anon, authenticated;
revoke execute on function public.mes_donnees(), public.traiter_demande_retrait(uuid, text),
  public.demander_retrait(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.mes_donnees(), public.traiter_demande_retrait(uuid, text) to authenticated;
grant execute on function public.demander_retrait(text, text, text, text, text, text) to anon, authenticated;
grant execute on all functions in schema private to service_role;
grant execute on function public.mes_donnees(), public.traiter_demande_retrait(uuid, text),
  public.demander_retrait(text, text, text, text, text, text) to service_role;

-- ===== 20261223100001_v6_relecture.sql =====
-- v6, relecture : modération qui tient, textes et pseudos. Additive, sans effet sur ce qui est déjà en base.
-- Règles vérifiées par tests/db/local/regles/47_republication.sql et 89_textes.sql.

-- 1. Un avis republié sur une fiche dans les 30 jours après le retrait d'un avis masqué, ou après une décision de
--    la modération, attend l'admin : il naît masqué. Son auteur le voit, l'admin le trouve dans les avis masqués.
create function private.retenir_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(old.author_id::text, 0));
  -- Compte ou fiche en cours de suppression : rien à retenir.
  if exists (select 1 from public.profiles where id = old.author_id)
     and exists (select 1 from public.fiches where id = old.fiche_id) then
    insert into private.actions (user_id, action) values (old.author_id, 'masque:' || old.fiche_id);
  end if;
  return null;
end $$;
create trigger retenir_masque after delete on public.avis
  for each row when (old.masque) execute function private.retenir_masque();

create function private.avis_a_revoir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Un envoi à la fois par compte.
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text, 0));
  if exists (select 1 from private.actions where user_id = new.author_id and action = 'masque:' || new.fiche_id
             and fait_le > now() - interval '30 days')
     or exists (select 1 from public.archives where type = 'avis' and retire_le > now() - interval '30 days'
                and contenu ->> 'author_id' = new.author_id::text and contenu ->> 'fiche_id' = new.fiche_id::text) then
    new.masque := true;
  end if;
  return new;
end $$;
create trigger avis_a_revoir before insert on public.avis
  for each row execute function private.avis_a_revoir();

create or replace function private.purger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.archives where retire_le < now() - interval '1 year';
  delete from public.signalements
  where case when statut = 'en_attente' then created_at else coalesce(traite_le, created_at) end < now() - interval '12 months';
  update public.signalements set avis_signale = null
  where avis_signale is not null and statut <> 'en_attente' and coalesce(traite_le, created_at) < now() - interval '90 days';
  delete from private.actions
  where fait_le < now() - case when action like 'masque:%' then interval '30 days' else interval '2 days' end;
  delete from public.demandes_retrait
  where case when statut = 'en_attente' then created_at < now() - interval '24 months'
             else coalesce(traite_le, created_at) < now() - interval '12 months' end;
  delete from private.sels where jour < (now() at time zone 'UTC')::date;
  delete from private.retraits_envois where fait_le < now() - interval '24 hours';
  perform private.nettoyer_archives();
end $$;

-- 2. Masquage : l'avis est réservé, puis recompté.
create or replace function private.maj_masque() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_id is not null then
    perform 1 from public.avis where id = new.avis_id for no key update;
    update public.avis set masque = private.doit_masquer(id) or (masque and tg_op = 'INSERT') where id = new.avis_id;
  end if;
  return null;
end $$;
create or replace function private.maj_masque_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.signaleur_recent or old.created_at < now() - interval '12 months' then return null; end if;
  perform 1 from public.avis where id = old.avis_id for no key update;
  if (select count(distinct reporter_id) >= 2 from public.signalements
      where avis_id = old.avis_id and statut = 'en_attente' and not conteste and not signaleur_recent) then
    update public.avis set masque = private.doit_masquer(id) where id = old.avis_id;
  end if;
  return null;
end $$;

-- 3. Textes : ce qui dépasse la longueur permise n'est pas analysé (la contrainte de la table le refuse) ; un nom
--    se voit ; les caractères qui renversent l'affichage sont ôtés des avis et des réponses.
create or replace function private.filtre_texte() returns trigger
language plpgsql set search_path = '' as $$
declare
  v text := to_jsonb(new) ->> tg_argv[0];
begin
  if char_length(v) > 1000 then return new; end if;
  if tg_table_name = 'fiches' then
    -- Un nom ne contient ni saut de ligne, ni caractère qui renverse l'affichage, ni pile d'accents.
    if v ~ '[\u0001-\u001F\u202A-\u202E\u2066-\u2069]' or v ~ '[\u0300-\u036F]{4}' then
      raise exception 'texte_interdit';
    end if;
    if regexp_replace(v, '[\s\u00A0\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0]', '', 'g') = '' then
      raise exception 'fiches_nom_check';
    end if;
  elsif tg_argv[0] = 'texte' then
    new.texte := regexp_replace(new.texte, '[\u0001-\u0008\u202A-\u202E\u2066-\u2069]', '', 'g');
  end if;
  v := regexp_replace(normalize(v, nfkc), '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g');
  v := regexp_replace(v, '\s+', ' ', 'g');
  if private.texte_interdit(translate(v, '_.', '  ')) then raise exception 'texte_interdit'; end if;
  if private.info_privee(v) then raise exception 'info_privee'; end if;
  return new;
end $$;

-- 4. Pseudos : personne ne s'inscrit en se faisant passer pour l'équipe. Les comptes existants ne changent pas.
create function private.pseudo_reserve() returns trigger
language plpgsql set search_path = '' as $$
begin
  if translate(lower(new.pseudo), '013457_.', 'oieast')
     ~ '^(admin.*|moderat(eur|rice|ion).*|support|(equipe|support|app)?avise(app|equipe|support|securite|officiel)?)$' then
    raise exception 'pseudo_reserve';
  end if;
  return new;
end $$;
create trigger pseudo_reserve before insert on public.profiles
  for each row execute function private.pseudo_reserve();

revoke execute on function private.retenir_masque(), private.avis_a_revoir(), private.pseudo_reserve()
  from public, anon, authenticated;
grant execute on all functions in schema private to service_role;

-- ===== 20261223110000_v6_identites.sql =====
-- v6, identités : l'API ne donne plus que ce que l'appli affiche.
-- ORDRE : mettre d'abord l'appli à jour, PUIS appliquer cette migration. L'appli d'avant lit fiches.owner_id et
-- profiles.is_admin : elle ne marcherait plus. Celle d'après marche avec et sans la migration.
-- Règles vérifiées par tests/db/local/regles/31_identites_v6.sql.

-- 1. Ce que l'appli lit à la place ------------------------------------------------------------
-- Une colonne et des fonctions, pas des champs calculés : un champ calculé demande le droit de lire toute la ligne.
alter table public.fiches add column recuperee boolean not null generated always as (owner_id is not null) stored;

create function public.mes_fiches() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.fiches where owner_id = (select auth.uid()) order by created_at, id
$$;
create function public.admin_moi() returns boolean
language sql stable security definer set search_path = '' as $$ select private.is_admin() $$;
revoke execute on function public.mes_fiches(), public.admin_moi() from public, anon, authenticated;
grant execute on function public.mes_fiches(), public.admin_moi() to authenticated, service_role;

-- 2. Règles et fonctions qui lisaient owner_id avec les droits de la personne -------------------
create function private.fiche_a_moi(p_fiche uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fiches where id = p_fiche and owner_id = (select auth.uid()))
$$;
create function private.titulaire_expulse(p_fiche uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fiches f join public.expulsions e on e.user_id = f.owner_id where f.id = p_fiche)
$$;
revoke execute on function private.fiche_a_moi(uuid), private.titulaire_expulse(uuid) from public;
grant execute on function private.fiche_a_moi(uuid), private.titulaire_expulse(uuid) to anon, authenticated, service_role;

alter policy "sans compte : fiches récupérées" on public.fiches using (recuperee);
alter policy "lecture : fiches qui acceptent le top" on public.palmares
  using (exists (select 1 from public.fiches f where f.id = palmares.fiche_id and f.recuperee and f.dans_le_top));
alter policy "lecture : visible" on public.avis
  using ((select private.is_admin())
         or author_id = (select auth.uid())
         or (role is not null and not masque and visible_le <= now()
             and author_id not in (select private.mes_bloques())
             and ((select auth.uid()) is not null
                  or exists (select 1 from public.fiches f where f.id = avis.fiche_id and f.recuperee))));
alter policy "propriétaire de la fiche répond" on public.reponses
  using (exists (select 1 from public.avis a where a.id = reponses.avis_id and private.fiche_a_moi(a.fiche_id)))
  with check (not (select private.expulse((select auth.uid())))
              and exists (select 1 from public.avis a where a.id = reponses.avis_id and private.fiche_a_moi(a.fiche_id)));
alter policy "lecture : avis visible et non masqué" on public.reponses
  using ((select private.is_admin())
         or exists (select 1 from public.avis a
                    where a.id = reponses.avis_id and not a.masque and not private.titulaire_expulse(a.fiche_id)));

create or replace function public.a_la_une(p_ville_id integer default null)
returns table (id uuid, note numeric, texte text, role text, relation text, qualites text[], created_at timestamptz,
               pseudo text, fiche_id uuid, nom text, insta text, ville text)
language sql stable set search_path = '' as $$
  select a.id, a.note, a.texte, a.role, a.relation, a.qualites, a.created_at, p.pseudo, f.id, f.nom, f.insta, v.nom
  from public.avis a
  join public.fiches f on f.id = a.fiche_id
  join public.profiles p on p.id = a.author_id
  left join public.villes v on v.id = f.ville_id
  where a.role is not null and a.note >= 4 and a.texte is not null and not a.masque and a.visible_le <= now()
    and f.recuperee and f.dans_le_top
    and (p_ville_id is null or f.ville_id = p_ville_id)
  order by a.created_at desc
  limit 30
$$;

-- 3. Colonnes lisibles, une à une : une nouvelle colonne reste fermée tant qu'elle n'est pas ajoutée ici -------
revoke select on public.fiches, public.profiles from anon, authenticated;
grant select (id, nom, insta, region, ville_id, adulte, dans_le_top, created_at, recuperee) on public.fiches to anon, authenticated;
grant select (id, pseudo) on public.profiles to anon, authenticated;

-- ===== 20261223120000_v6_reponses.sql =====
-- v6 : une réponse retirée par la modération est archivée 1 an, comme un avis ou une fiche. Additive : l'appli d'avant
-- continue de marcher. La purge et le nettoyage des archives (20261223100000) valent pour ce type aussi.
-- Règles vérifiées par tests/db/local/regles/89_reponses_retirees.sql.

alter table public.archives drop constraint archives_type_check;
alter table public.archives add constraint archives_type_check check (type in ('avis', 'fiche', 'reponse'));

-- Après l'effacement : si l'avis n'est plus là, la réponse est partie avec lui (et avec son archive).
create function private.archiver_reponse() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_debut text;
begin
  if not private.is_admin() then return null; end if;
  -- Les signalements qui citent cette réponse (signalerReponse dans src/lib/api.ts) ; le début suffit, la citation est coupée.
  select '[Réponse] sous l''avis de ' || p.pseudo || ' : « ' || left(old.texte, 80) into v_debut
  from public.avis a join public.profiles p on p.id = a.author_id where a.id = old.avis_id;
  insert into public.archives (type, objet_id, contenu, signalement, retire_par)
    select 'reponse', old.avis_id,
           to_jsonb(old) || jsonb_build_object('fiche_id', f.id, 'fiche_nom', f.nom, 'fiche_insta', f.insta,
             'owner_id', f.owner_id, 'signalements', s.tous),
           s.tous -> -1, auth.uid()
    from public.avis a
    join public.fiches f on f.id = a.fiche_id
    cross join lateral (select jsonb_agg(to_jsonb(x) order by x.created_at) as tous from public.signalements x
                        where x.fiche_id = f.id and starts_with(x.detail, v_debut)) s
    -- L'admin qui efface sa propre réponse ne modère pas.
    where a.id = old.avis_id and f.owner_id is distinct from auth.uid();
  return null;
end $$;
revoke execute on function private.archiver_reponse() from public, anon, authenticated;
grant execute on function private.archiver_reponse() to service_role;
create trigger archiver_reponse after delete on public.reponses
  for each row execute function private.archiver_reponse();

-- Mes données : les réponses retirées, tant qu'elles sont en archive.
create or replace function public.mes_donnees() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v jsonb;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles where id = v_uid) then raise exception 'introuvable'; end if;
  select jsonb_build_object(
    'extrait_le', now(),
    'compte', (select jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'courriel', u.email, 'cree_le', p.created_at,
                 'derniere_connexion', to_jsonb(u) ->> 'last_sign_in_at', 'is_admin', p.is_admin,
                 'inscription', u.raw_user_meta_data)
               from public.profiles p join auth.users u on u.id = p.id where p.id = v_uid),
    'accord', (select jsonb_build_object('version_textes', c.version_textes, 'accepte_le', c.accepte_le)
               from private.accords c where c.user_id = v_uid),
    'expulsion', (select jsonb_build_object('le', e.created_at) from public.expulsions e where e.user_id = v_uid),
    'fiches', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 'insta', f.insta, 'ville', vi.nom,
                 'region', f.region, 'dans_le_top', f.dans_le_top, 'cree_le', f.created_at,
                 'avis_recus', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'note', a.note, 'texte', a.texte,
                     'role', a.role, 'qualites', a.qualites, 'pseudo', p.pseudo, 'cree_le', a.created_at) order by a.created_at), '[]')
                   from public.avis a join public.profiles p on p.id = a.author_id
                   where a.fiche_id = f.id and a.role is not null and not a.masque and a.visible_le <= now()
                     and a.author_id not in (select private.mes_bloques())),
                 'palmares', (select coalesce(jsonb_agg(to_jsonb(m) - 'fiche_id' order by m.mois), '[]')
                              from public.palmares m where m.fiche_id = f.id)) order by f.created_at), '[]')
               from public.fiches f left join public.villes vi on vi.id = f.ville_id where f.owner_id = v_uid),
    'fiches_creees', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 'insta', f.insta, 'cree_le', f.created_at) order by f.created_at), '[]')
               from private.fiches_createurs c join public.fiches f on f.id = c.fiche_id where c.user_id = v_uid),
    'avis', (select coalesce(jsonb_agg((to_jsonb(a) - 'author_id') || jsonb_build_object('fiche_nom', f.nom, 'fiche_insta', f.insta) order by a.created_at), '[]')
             from public.avis a join public.fiches f on f.id = a.fiche_id where a.author_id = v_uid),
    'reponses', (select coalesce(jsonb_agg(jsonb_build_object('avis_id', r.avis_id, 'texte', r.texte, 'cree_le', r.created_at) order by r.created_at), '[]')
                 from public.reponses r join public.avis a on a.id = r.avis_id join public.fiches f on f.id = a.fiche_id
                 where f.owner_id = v_uid),
    -- Sans la copie de l'avis signalé : elle peut contenir un texte que la personne ne voit pas.
    'signalements_et_contestations', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'fiche_id', s.fiche_id,
                   'avis_id', s.avis_id, 'conteste', s.conteste, 'motif', s.motif, 'motif_contestation', s.motif_contestation,
                   'detail', s.detail, 'statut', s.statut, 'cree_le', s.created_at, 'traite_le', s.traite_le) order by s.created_at), '[]')
                 from public.signalements s where s.reporter_id = v_uid),
    'recuperations', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id' order by c.created_at), '[]') from public.claims c where c.user_id = v_uid),
    'liens_proposes', (select coalesce(jsonb_agg(to_jsonb(l) - 'propose_par' order by l.created_at), '[]') from public.liens l where l.propose_par = v_uid),
    'blocages', (select coalesce(jsonb_agg(jsonb_build_object('pseudo', p.pseudo, 'id', b.bloque_id, 'cree_le', b.created_at) order by b.created_at), '[]')
                 from public.blocages b join public.profiles p on p.id = b.bloque_id where b.bloqueur_id = v_uid),
    'votes_utile', (select coalesce(jsonb_agg(jsonb_build_object('avis_id', t.avis_id, 'cree_le', t.created_at) order by t.created_at), '[]')
                    from public.utiles t where t.user_id = v_uid),
    'actions_recentes', (select coalesce(jsonb_agg(jsonb_build_object('action', x.action, 'fait_le', x.fait_le) order by x.fait_le), '[]')
                         from private.actions x where x.user_id = v_uid),
    'archives', jsonb_build_object(
      'avis_retires', (select coalesce(jsonb_agg(jsonb_build_object('retire_le', x.retire_le, 'note', x.a -> 'note', 'texte', x.a -> 'texte',
                         'role', x.a -> 'role', 'cree_le', x.a -> 'created_at') order by x.retire_le), '[]')
                       from (select h.retire_le, h.contenu as a from public.archives h where h.type = 'avis'
                             union all
                             select h.retire_le, e from public.archives h, jsonb_array_elements(h.contenu -> 'avis') e where h.type = 'fiche') x
                       where x.a ->> 'author_id' = v_uid::text),
      'fiches_retirees', (select coalesce(jsonb_agg(jsonb_build_object('retire_le', h.retire_le, 'nom', h.contenu -> 'nom', 'insta', h.contenu -> 'insta') order by h.retire_le), '[]')
                          from public.archives h where h.type = 'fiche' and h.contenu ->> 'owner_id' = v_uid::text),
      'reponses_retirees', (select coalesce(jsonb_agg(jsonb_build_object('retire_le', h.retire_le, 'avis_id', h.contenu -> 'avis_id',
                          'texte', h.contenu -> 'texte', 'cree_le', h.contenu -> 'created_at') order by h.retire_le), '[]')
                          from public.archives h where h.type = 'reponse' and h.contenu ->> 'owner_id' = v_uid::text)),
    'non_inclus', jsonb_build_array('signalements_recus', 'exclusion_du_top', 'demandes_de_retrait', 'journaux_de_connexion')
  ) into v;
  return v;
end $$;

-- Note ces 4 corrections dans l'historique de Supabase, s'il existe, pour qu'elles ne soient pas rejouées.
do $histo$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name) values
    ('20261223100000', 'v6_droits_personnes'),
    ('20261223100001', 'v6_relecture'),
    ('20261223110000', 'v6_identites'),
    ('20261223120000', 'v6_reponses')
    on conflict do nothing;
  end if;
end $histo$;

commit;

select 'C''est bon : la v6 est dans la base.' as resultat;
