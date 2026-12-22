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
