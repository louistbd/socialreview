-- 18 ans minimum : l'inscription exige la case « J'ai 18 ans ou plus » (options.data.majeur).
-- Seules les nouvelles inscriptions passent ici ; les comptes existants ne sont pas touchés.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.raw_user_meta_data ->> 'majeur') is distinct from 'true' then
    raise exception 'majeur_requis';
  end if;
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end $$;
