-- Petits outils des tests. Chaque fichier de regles/ tourne dans une transaction annulée à la fin.
create schema t;
grant usage on schema t to public;
create table t.resultats (n serial, ok boolean not null, quoi text not null, detail text);

create function t.note(p_ok boolean, p_quoi text, p_detail text default null) returns void
language sql security definer set search_path = '' as $$
  insert into t.resultats (ok, quoi, detail) values (coalesce(p_ok, false), p_quoi, p_detail)
$$;

-- Qui parle : un membre, un visiteur (clé publique seule) ou la base elle-même.
create function t.membre(p uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function t.visiteur() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end $$;
create function t.base() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- La requête (une valeur) donne le résultat attendu.
create function t.vaut(p_sql text, p_attendu text, p_quoi text) returns void language plpgsql as $$
declare v text;
begin
  execute p_sql into v;
  perform t.note(v is not distinct from p_attendu, p_quoi, format('attendu %L, obtenu %L', p_attendu, v));
exception when others then
  perform t.note(false, p_quoi, 'erreur : ' || sqlerrm);
end $$;
-- La requête passe.
create function t.passe(p_sql text, p_quoi text) returns void language plpgsql as $$
begin
  execute p_sql;
  perform t.note(true, p_quoi);
exception when others then
  perform t.note(false, p_quoi, 'erreur : ' || sqlerrm);
end $$;
-- La requête échoue, avec ce message (motif de LIKE).
create function t.refuse(p_sql text, p_message text, p_quoi text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform t.note(sqlerrm like p_message, p_quoi, format('attendu %L, obtenu %L', p_message, sqlerrm));
    return;
  end;
  perform t.note(false, p_quoi, 'accepté alors que ça devait être refusé');
end $$;

-- Données : comptes de plus de 7 jours, fiches et avis écrits directement (les déclencheurs s'appliquent).
create function t.compte(p_pseudo text, p_admin boolean default false) returns uuid language plpgsql as $$
declare v uuid;
begin
  insert into auth.users (email, raw_user_meta_data)
  values (p_pseudo || '@example.com', jsonb_build_object('pseudo', p_pseudo, 'majeur', true, 'charte', true))
  returning id into v;
  update public.profiles set is_admin = p_admin, created_at = now() - interval '30 days' where id = v;
  return v;
end $$;
create function t.fiche(p_insta text, p_owner uuid default null) returns uuid language sql as $$
  insert into public.fiches (nom, insta, adulte, owner_id) values ('Personne Test', p_insta, true, p_owner) returning id
$$;
create function t.avis(p_fiche uuid, p_auteur uuid, p_note numeric default 4, p_role text default 'coloc') returns uuid
language sql as $$
  insert into public.avis (fiche_id, author_id, note, texte, role) values (p_fiche, p_auteur, p_note, 'Texte de test', p_role)
  returning id
$$;
create function t.noter(p_insta text, p_fiche uuid default null, p_note numeric default 4, p_role text default 'coloc')
returns uuid language sql as $$
  select public.noter_v4(p_fiche, 'Personne Test', p_insta, null, true, p_note, 'Texte de test', p_role, '{}')
$$;

create function t.bilan(p_fichier text) returns void language plpgsql as $$
declare r record; v_ko int;
begin
  for r in select * from t.resultats order by n loop
    raise notice '%', case when r.ok then '  ok     ' || r.quoi else '  ÉCHEC  ' || r.quoi || ' (' || coalesce(r.detail, '') || ')' end;
  end loop;
  select count(*) filter (where not ok) into v_ko from t.resultats;
  if not exists (select 1 from t.resultats) then raise exception '% : aucun test', p_fichier; end if;
  if v_ko > 0 then raise exception '% : % échec(s)', p_fichier, v_ko; end if;
end $$;
