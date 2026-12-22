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
