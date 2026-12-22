-- Mes données, et version des textes acceptée à l'inscription.
create function pg_temp.inscrire(p text, v jsonb) returns uuid language sql as $$
  insert into auth.users (email, raw_user_meta_data)
  values (p || '@example.com', jsonb_build_object('pseudo', p, 'majeur', true, 'charte', true) || v) returning id $$;
select t.passe(format('select pg_temp.inscrire(%L, %L)', 'vers' || n, v), 'inscription, version ' || coalesce(v ->> 'version_textes', 'absente'))
from (select row_number() over () n, v from unnest(array['{}', '{"version_textes":null}', '{"version_textes":"2026-12-23"}', '{"version_textes":{"a":[1]}}',
  '{"version_textes":7}', jsonb_build_object('version_textes', repeat('x', 5000)), '{"version_textes":"<b>\u202e''; drop"}']::jsonb[]) v) x;
select t.vaut($$select string_agg(coalesce(a.version_textes, '-'), ',' order by p.pseudo) from private.accords a join public.profiles p on p.id = a.user_id where pseudo like 'vers%' and accepte_le = now()$$,
  '-,-,2026-12-23,-,7,-,-', 'la version est gardée si elle est lisible, la date toujours');

select pg_temp.inscrire('moi', '{"version_textes":"2026-12-23"}') as moi, t.compte('autre') as autre, t.compte('cible') as cible, t.compte('chef', true) as chef \gset
select t.fiche('mafiche', :'moi') as g, t.fiche('sienne', :'cible') as f \gset
select t.avis(:'g', :'autre', 4) as recu, t.avis(:'g', :'chef', 1) as cache, t.avis(:'g', :'chef', 5, 'equipe') as masque, t.avis(:'g', :'cible', 5) as bloque, t.avis(:'f', :'moi', 3) as mien, t.avis(:'f', :'autre', 1) as secret \gset
update public.avis set texte = 'TEXTE CACHE' where id in (:'cache', :'masque', :'bloque', :'secret');
update public.avis set masque = true where id = :'masque';
select t.membre(:'autre');
insert into public.signalements (avis_id, motif, detail, reporter_id) values (:'mien', 'faux', 'SIGNALE PAR AUTRE', :'autre');
insert into public.blocages (bloqueur_id, bloque_id) values (:'autre', :'moi');
select t.membre(:'moi');
insert into public.reponses (avis_id, texte) values (:'recu', 'Merci');
insert into public.signalements (avis_id, motif, detail, reporter_id) values (:'secret', 'faux', 'mon signalement', :'moi');
insert into public.blocages (bloqueur_id, bloque_id) values (:'moi', :'cible');
select public.contester(:'recu', 'faux', 'ma contestation');
select public.utile(:'recu', true);
create temp table d as select public.mes_donnees() as j;
select t.vaut($$select j #>> '{compte,courriel}' from d$$, 'moi@example.com', 'mon courriel');
select t.vaut($$select j #>> '{accord,version_textes}' from d$$, '2026-12-23', 'mon accord');
select t.vaut($$select j #>> '{fiches,0,insta}' from d$$, 'mafiche', 'ma fiche');
select t.vaut($$select jsonb_array_length(j #> '{fiches,0,avis_recus}') || (j #>> '{fiches,0,avis_recus,0,pseudo}') from d$$, '1autre', 'les avis reçus que je vois, pas les autres');
select t.vaut($$select j #>> '{avis,0,fiche_insta}' from d$$, 'sienne', 'mes avis');
select t.vaut($$select j #>> '{reponses,0,texte}' from d$$, 'Merci', 'mes réponses');
select t.vaut($$select jsonb_array_length(j -> 'signalements_et_contestations')::text from d$$, '2', 'mes signalements et contestations');
select t.vaut($$select j #>> '{blocages,0,pseudo}' from d$$, 'cible', 'mes blocages');
select t.vaut($$select jsonb_array_length(j -> 'votes_utile')::text from d$$, '1', 'mes votes');
select t.vaut($$select j::text ~ 'TEXTE CACHE|SIGNALE PAR AUTRE|autre@|cible@' from d$$, 'false', 'aucun texte masqué, aucun signalement reçu, aucun courriel d''autrui');
select t.vaut($$select j -> 'blocages' @> '[{"pseudo":"autre"}]' from d$$, 'false', 'on ne me dit pas qui m''a bloqué');
select t.visiteur();
select t.refuse('select public.mes_donnees()', 'permission denied%', 'rien sans compte');
-- Retiré par la modération, puis compte expulsé
select t.base(); select id as sig from public.signalements where detail = 'SIGNALE PAR AUTRE' \gset
select t.membre(:'chef'); select public.traiter_signalement(:'sig', true); select public.expulser(:'moi');
select t.membre(:'moi');
select t.vaut($$select (j #>> '{archives,avis_retires,0,texte}') || (j -> 'expulsion' ->> 'le' is not null) || (j::text ~ 'SIGNALE PAR') from (select public.mes_donnees() j) x$$,
  'Texte de testtruefalse', 'compte expulsé : ses données restent lisibles, sans le signalement');
select t.passe('select public.supprimer_mon_compte()', 'il peut partir');
select t.base(); select t.vaut(format('select count(*) from private.accords where user_id = %L', :'moi'), '0', 'son accord part avec le compte');
select t.membre(:'moi'); select t.refuse('select public.mes_donnees()', 'introuvable', 'jeton encore valable après suppression : rien');
