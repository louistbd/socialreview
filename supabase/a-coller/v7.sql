-- Avisé v7 : les retours des amis qui essaient l'appli, à coller dans Supabase (SQL Editor), puis Run.
-- Après v6.sql. L'appli déjà en ligne continue de marcher.
-- Tout passe, ou rien ne change. Le relancer par erreur est sans danger : il s'arrête tout de suite.
begin;

do $verif$
begin
  if 'é' <> chr(233) then
    raise exception 'ARRET, rien n''a change : les accents ont ete abimes pendant la copie.';
  end if;
  if to_regprocedure('private.archiver_reponse()') is null then
    raise exception 'ARRET, rien n''a change : il faut d''abord coller v6.sql (ou mauvais projet ?).';
  end if;
  if to_regclass('public.retours') is not null then
    raise exception 'ARRET, rien n''a change : la v7 est deja dans la base.';
  end if;
end $verif$;

-- ===== 20261224100000_v7_retours.sql =====
-- v7 : les retours des personnes qui essaient l'appli. Additive : l'appli d'avant continue de marcher.
-- Règles vérifiées par tests/db/local/regles/91_retours.sql et 87_retraits.sql.

-- 1. Les retours ----------------------------------------------------------------------------
-- Rien ne se lit dans la table : on écrit par envoyer_retour, l'admin lit par lister_retours.
create table public.retours (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  texte text not null check (char_length(texte) between 1 and 2000),
  ecran text check (char_length(ecran) <= 100),
  appareil text check (char_length(appareil) <= 100),
  created_at timestamptz not null default now(),
  lu_le timestamptz
);
create index retours_user_id_idx on public.retours (user_id);
create index retours_created_at_idx on public.retours (created_at);
alter table public.retours enable row level security;
revoke all on public.retours from anon, authenticated;
-- L'appli demande « y a-t-il des retours ? » pour savoir si elle peut en envoyer. Sans règle d'accès, la réponse est toujours vide.
grant select (id) on public.retours to authenticated;
grant all on public.retours to service_role;

create function public.envoyer_retour(p_texte text, p_ecran text default null, p_appareil text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  -- Mêmes caractères que demander_retrait : l'admin lit ce qui a été écrit. Le texte garde ses retours à la ligne.
  c_caches constant text := '[\u0001-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]';
  v_uid uuid := auth.uid();
  v_texte text := nullif(btrim(regexp_replace(p_texte, '[\u0001-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]', '', 'g'), E' \n\t'), '');
  -- Remplis par l'appli : trop longs, on coupe. De l'écran, seulement le chemin, jamais ce qui suit « ? » ou « # ».
  v_ecran text := nullif(btrim(left(regexp_replace(split_part(split_part(p_ecran, '?', 1), '#', 1), c_caches, '', 'g'), 100)), '');
  v_appareil text := nullif(btrim(left(regexp_replace(p_appareil, c_caches, '', 'g'), 100)), '');
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if private.expulse(v_uid) then raise exception 'expulse'; end if;
  if v_texte is null then raise exception 'texte_requis'; end if;
  if char_length(v_texte) > 2000 then raise exception 'texte_trop_long'; end if;
  -- Un envoi à la fois par compte (même verrou que private.limiter) : un double appui ne compte qu'une fois.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  if exists (select 1 from public.retours where user_id = v_uid and texte = v_texte
             and ecran is not distinct from v_ecran and created_at > now() - interval '10 minutes') then
    return;
  end if;
  perform private.limiter(v_uid, 'retour', 20);
  insert into public.retours (user_id, texte, ecran, appareil) values (v_uid, v_texte, v_ecran, v_appareil);
end $$;

-- Admin : les non lus d'abord, puis les plus récents.
create function public.lister_retours() returns table (id uuid, pseudo text, texte text, ecran text, appareil text,
                                                       created_at timestamptz, lu_le timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  return query select r.id, p.pseudo, r.texte, r.ecran, r.appareil, r.created_at, r.lu_le
    from public.retours r join public.profiles p on p.id = r.user_id
    order by (r.lu_le is not null), r.created_at desc limit 500;
end $$;

create function public.marquer_retour_lu(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'interdit'; end if;
  update public.retours set lu_le = coalesce(lu_le, now()) where id = p_id;
  if not found then raise exception 'introuvable'; end if;
end $$;

revoke execute on function public.envoyer_retour(text, text, text), public.lister_retours(), public.marquer_retour_lu(uuid)
  from public, anon, authenticated;
grant execute on function public.envoyer_retour(text, text, text), public.lister_retours(), public.marquer_retour_lu(uuid)
  to authenticated, service_role;

-- 2. Purge quotidienne : les retours, 12 mois ------------------------------------------------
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
  delete from public.retours where created_at < now() - interval '12 months';
  delete from private.sels where jour < (now() at time zone 'UTC')::date;
  delete from private.retraits_envois where fait_le < now() - interval '24 hours';
  perform private.nettoyer_archives();
end $$;

-- 3. Mes données : mes retours ---------------------------------------------------------------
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
    'retours', (select coalesce(jsonb_agg(to_jsonb(r) - 'user_id' order by r.created_at), '[]') from public.retours r where r.user_id = v_uid),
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

-- 4. Demandes de retrait sans compte : 20 par jour depuis une même connexion au lieu de 5 -------
-- Une maison, un Wi-Fi ou un réseau de téléphone partagent souvent une seule adresse.
create or replace function public.demander_retrait(p_nom text, p_insta text, p_lien text, p_courriel text, p_motif text, p_message text)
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
       and (select count(*) from private.retraits_envois where empreinte = v_empreinte) >= 20 then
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

-- 5. Supprimer son compte : un seul à la fois ------------------------------------------------
-- Chaque suppression efface aussi des avis d'autres comptes : à plusieurs au même instant, elles se bloquaient entre elles.
create or replace function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  perform pg_advisory_xact_lock(hashtextextended('supprimer_mon_compte', 0));
  insert into public.blocked_instas (insta)
    select insta from public.fiches where owner_id = v_uid and insta is not null
    on conflict do nothing;
  delete from public.fiches where owner_id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

-- Note cette correction dans l'historique de Supabase, s'il existe, pour qu'elle ne soit pas rejouée.
do $histo$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name) values ('20261224100000', 'v7_retours')
    on conflict do nothing;
  end if;
end $histo$;

commit;

select 'C''est bon : la v7 est dans la base.' as resultat;
