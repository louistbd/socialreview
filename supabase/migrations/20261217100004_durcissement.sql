-- Suites de la relecture Qualité de Cœur v2.

-- 1. Les droits par défaut du projet donnaient TRUNCATE, REFERENCES et TRIGGER aux visiteurs et comptes
--    sur les nouvelles tables. TRUNCATE vide une table sans passer par les règles RLS : on les retire,
--    pour les tables actuelles et les futures.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;

-- 2. Le filtre d'insultes s'applique aussi au pseudo, affiché sur chaque avis.
--    _ et . comptent comme des espaces, pour attraper « gros_connard ».
create or replace function private.filtre_texte() returns trigger
language plpgsql set search_path = '' as $$
begin
  if private.texte_interdit(translate(to_jsonb(new) ->> tg_argv[0], '_.', '  ')) then
    raise exception 'texte_interdit';
  end if;
  return new;
end $$;

create trigger filtre_texte before insert or update of pseudo on public.profiles
  for each row execute function private.filtre_texte('pseudo');
