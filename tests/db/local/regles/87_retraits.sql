-- Demandes de retrait, conservation, et archives après le départ d'un signaleur.
select t.compte('chef', true) as chef, t.compte('membre') as m, t.compte('auteur') as auteur, t.compte('sig1') as s1, t.compte('sig2') as s2 \gset
select t.fiche('connue') as f \gset
create function pg_temp.dem(n text default 'Alex Test', i text default null, l text default null, c text default 'alex@example.com', m text default 'faux', x text default null)
returns text language sql as $$ select public.demander_retrait(n, i, l, c, m, x)::text $$;
create function pg_temp.ip(v json) returns void language sql as $$ select set_config('request.headers', v::text, true) $$;
create function pg_temp.vider() returns void language sql as 'delete from private.retraits_envois; delete from public.demandes_retrait';

select t.visiteur();
select t.vaut($$select pg_temp.dem(i => '@Connue')$$, '', 'fiche existante : réponse vide');
select t.vaut($$select pg_temp.dem(i => '@Inconnue')$$, '', 'fiche inexistante : même réponse');
select t.refuse('select * from public.demandes_retrait', 'permission denied%', 'un visiteur ne lit pas les demandes');
select t.refuse($$insert into public.demandes_retrait (courriel, motif) values ('a@b.ca', 'faux')$$, 'permission denied%', 'ni n''écrit directement');
select t.refuse($$select pg_temp.dem(n => ' ', i => '@', l => '')$$, 'personne_requise', 'il faut dire de qui il s''agit');
select t.refuse($$select pg_temp.dem(m => 'nimporte')$$, 'motif_invalide', 'motif hors liste');
select t.refuse($$select pg_temp.dem(m => null)$$, 'motif_invalide', 'motif absent');
select t.refuse(format('select pg_temp.dem(c => %L)', c), 'courriel_invalide', 'courriel refusé : ' || coalesce(c, 'absent'))
from unnest(array[null, '', 'alex', 'alex@', 'alex@local', 'a b@example.com', 'a@example.com,b@example.com', 'a@ex..com', 'a@example.com'||chr(10)||'Bcc: x@y.ca z', repeat('a', 70) || '@example.com']) c;
select t.passe(format('select pg_temp.dem(c => %L)', c), 'courriel accepté : ' || c)
from unnest(array['Alex.B+avise@Mail.Example.co.uk', 'élodie@example.com']) c;
select t.base(); select pg_temp.vider(); select t.visiteur();
select t.refuse($$select pg_temp.dem(x => repeat('a', 2001))$$, 'texte_trop_long', 'message trop long');
select t.refuse($$select pg_temp.dem(n => repeat('a', 101))$$, 'texte_trop_long', 'nom trop long');
select t.refuse($$select pg_temp.dem(l => 'https://e.ca/' || repeat('a', 500))$$, 'texte_trop_long', 'lien trop long');
select t.refuse(format('select pg_temp.dem(l => %L)', l), 'lien_invalide', 'lien refusé : ' || l)
from unnest(array['javascript:alert(1)', 'JaVaScript:alert(1)', 'data:text/html,x', chr(8203) || 'javascript:alert(1)', 'java' || chr(9) || 'script:alert(1)']) l;
select t.passe(format('select pg_temp.dem(l => %L)', l), 'lien accepté : ' || l)
from unnest(array['https://avise.example/fiche/1', 'appliavis:///fiche/1', 'avise.example/fiche/1']) l;
select t.base();
select t.vaut($$select courriel || '|' || coalesce(insta, '') || '|' || nom from public.demandes_retrait limit 1$$, 'alex@example.com||Alex Test', 'demande rangée');
select pg_temp.vider(); select t.visiteur();
select t.passe(format('select pg_temp.dem(n => %L, i => ''@Alex'', x => %L)', 'Al' || chr(8238) || 'ex', 'ligne 1' || chr(10) || 'ligne' || chr(8203) || ' 2'), 'texte piégé accepté');
select t.passe(format('select pg_temp.dem(n => %L, i => ''@Alex'', x => %L)', 'Al' || chr(8238) || 'ex', 'ligne 1' || chr(10) || 'ligne' || chr(8203) || ' 2'), 'renvoi accepté');
select t.base();
select t.vaut($$select count(*) || '|' || min(nom) || '|' || min(insta) || '|' || min(message) from public.demandes_retrait$$,
  '1|Alex|alex|ligne 1' || chr(10) || 'ligne 2', 'caractères cachés ôtés, renvoi compté une fois');

-- Limites
select pg_temp.vider(); select t.visiteur(); select pg_temp.ip('{"x-forwarded-for":"203.0.113.7, 10.0.0.1"}');
select pg_temp.dem(x => 'n' || i) from generate_series(1, 20) i;
select t.refuse($$select pg_temp.dem(x => 'n21')$$, 'rate limit (retrait)', 'vingt envois par origine et par jour');
select pg_temp.ip('{"x-forwarded-for":"203.0.113.8"}');
select t.passe($$select pg_temp.dem(x => 'autre origine')$$, 'une autre origine passe');
select pg_temp.ip('{"x-forwarded-for":"1.2.3.4","cf-connecting-ip":"2001:db8:1:2::1"}');
select pg_temp.dem(x => 'v6 ' || i) from generate_series(1, 20) i;
select pg_temp.ip('{"x-forwarded-for":"5.6.7.8","cf-connecting-ip":"2001:db8:1:2:ffff::9"}');
select t.refuse($$select pg_temp.dem(x => 'v6 21')$$, 'rate limit (retrait)', 'ni un en-tête inventé ni une autre adresse du même bloc IPv6 ne contournent la limite');
select pg_temp.ip('{"x-forwarded-for":"n''importe quoi"}');
select t.passe($$select pg_temp.dem(x => 'origine illisible')$$, 'origine illisible : la demande passe');
select t.base();
select t.vaut($$select count(*) from private.retraits_envois where encode(empreinte, 'escape') like '%203.0%' or length(empreinte) <> 32$$, '0', 'aucune adresse gardée, seulement une empreinte');
select t.vaut($$select count(distinct empreinte) from private.retraits_envois$$, '3', 'une empreinte par origine');
insert into private.retraits_envois (empreinte) select null from generate_series(1, 100);
select t.visiteur(); select pg_temp.ip('{"cf-connecting-ip":"198.51.100.1"}');
select t.refuse($$select pg_temp.dem(x => 'plafond')$$, 'rate limit (retrait_general)', 'plafond général');
select t.membre(:'m');
select t.passe($$select pg_temp.dem(x => 'plafond')$$, 'il ne bloque pas une personne connectée');
select t.vaut('select count(*) from public.demandes_retrait', '0', 'un membre ne lit pas les demandes, même la sienne');
select pg_temp.dem(x => 'm' || i) from generate_series(1, 4) i;
select t.refuse($$select pg_temp.dem(x => 'm5')$$, 'rate limit (retrait)', 'cinq par compte');
select t.base(); update private.retraits_envois set fait_le = now() - interval '61 minutes';
select t.visiteur(); select t.passe($$select pg_temp.dem(x => 'après')$$, 'le plafond se libère en une heure');
select t.base(); update private.sels set jour = jour - 1;
select t.visiteur(); select pg_temp.dem(x => 'demain');
select t.base(); select t.vaut('select count(*) || '' '' || bool_and(jour = (now() at time zone ''UTC'')::date) from private.sels', '1 true', 'le sel de la veille est effacé');

-- Admin
select id as d from public.demandes_retrait where message = 'demain' \gset
select t.membre(:'m');
select t.refuse(format('select public.traiter_demande_retrait(%L, ''traitee'')', :'d'), 'interdit', 'un membre ne traite pas');
select t.membre(:'chef');
select t.vaut('select count(*) > 5 from public.demandes_retrait', 'true', 'l''admin lit les demandes');
select t.refuse(format('select public.traiter_demande_retrait(%L, ''en_attente'')', :'d'), 'statut_invalide', 'statut hors liste');
select t.passe(format('select public.traiter_demande_retrait(%L, ''traitee'')', :'d'), 'l''admin traite');
select t.refuse(format('select public.traiter_demande_retrait(%L, ''refusee'')', :'d'), 'introuvable', 'une seule fois');

-- Conservation
select t.base(); select pg_temp.vider();
insert into public.demandes_retrait (courriel, motif, nom, statut, created_at, traite_le) values
  ('a@b.ca', 'faux', 'attente 23', 'en_attente', now() - interval '23 months', null),
  ('a@b.ca', 'faux', 'attente 25', 'en_attente', now() - interval '25 months', null),
  ('a@b.ca', 'faux', 'traitee 11', 'traitee', now() - interval '30 months', now() - interval '11 months'),
  ('a@b.ca', 'faux', 'refusee 13', 'refusee', now() - interval '13 months', now() - interval '13 months');
select private.purger();
select t.vaut('select string_agg(nom, '','' order by nom) from public.demandes_retrait', 'attente 23,traitee 11', 'effacées 12 mois après traitement, 24 si jamais traitées');

-- Archives : le signaleur part, son identifiant aussi ; le motif reste
select t.avis(:'f', :'auteur') as a \gset
insert into public.signalements (avis_id, motif, detail, reporter_id) values (:'a', 'faux', 'un', :'s1'), (:'a', 'faux', 'deux', :'s2');
select id as sig from public.signalements where detail = 'un' \gset
select t.membre(:'chef'); select public.traiter_signalement(:'sig', true);
select t.membre(:'s1'); select t.passe('select public.supprimer_mon_compte()', 'le signaleur supprime son compte');
select t.base();
select t.vaut(format('select count(*) from public.archives where signalement::text || contenu::text like ''%%%s%%''', :'s1'), '0', 'son identifiant a quitté les archives');
select t.vaut(format('select (signalement ->> ''detail'') || jsonb_array_length(contenu -> ''signalements'') from public.archives where objet_id = %L', :'a'), 'un2', 'le motif reste');
select t.vaut(format('select count(*) from public.archives where contenu::text like ''%%%s%%'' and contenu ->> ''author_id'' = %L', :'s2', :'auteur'), '1', 'les autres identifiants ne bougent pas');
