-- Structure : ce que chaque rôle de l'API a le droit d'appeler ou d'écrire, liste complète.
-- Une nouvelle table, vue ou fonction fait échouer ce fichier tant qu'elle n'y est pas ajoutée exprès.
select t.vaut($$select string_agg(relname, ', ' order by relname) from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  null, 'toutes les tables publiques ont la sécurité par ligne');

select t.vaut($$select string_agg(relname, ', ') from pg_class where relnamespace = 'public'::regnamespace
  and relkind in ('v', 'm') and not coalesce(reloptions::text ~ 'security_invoker=(true|on|1)', false)$$,
  null, 'toutes les vues lisent avec les droits de la personne connectée');

select t.vaut($$select string_agg(p.oid::regprocedure::text, ', ') from pg_proc p
  where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
    and not coalesce(proconfig::text ~ 'search_path=(\\"\\"|""|\\")', false)$$,
  null, 'toutes les fonctions ont un search_path vide');

select t.vaut($$select string_agg(p.oid::regprocedure::text, ', ' order by p.oid::regprocedure::text) from pg_proc p
  where pronamespace = 'public'::regnamespace and prosecdef and has_function_privilege('anon', p.oid, 'execute')$$,
  'compte_recent(avis), demander_retrait(text,text,text,text,text,text), mon_utile(avis), nb_utiles(avis), top_du_mois(text,integer,date)',
  'fonctions à droits élevés ouvertes sans compte');

select t.vaut($$select string_agg(p.oid::regprocedure::text, ', ' order by p.oid::regprocedure::text) from pg_proc p
  where pronamespace = 'public'::regnamespace and prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
    and not has_function_privilege('anon', p.oid, 'execute')$$,
  'a_surveiller(), admin_moi(), contester(uuid,text), contester(uuid,text,text), demander_claim(uuid,text), envoyer_retour(text,text,text), exclure_du_top(uuid,boolean), '
  || 'expulser(uuid), figer_palmares(date), lister_retours(), marquer_retour_lu(uuid), mes_donnees(), mes_fiches(), noter(uuid,text,text,integer,boolean,numeric,text), '
  || 'noter(uuid,text,text,region,boolean,integer,text), noter_v3(uuid,text,text,integer,boolean,numeric,text,text,text[]), '
  || 'noter_v4(uuid,text,text,integer,boolean,numeric,text,text,text[]), purger(), regler_top(uuid,boolean), '
  || 'supprimer_ma_fiche(uuid), supprimer_mon_compte(), traiter_demande_retrait(uuid,text), traiter_signalement(uuid,boolean), utile(uuid,boolean), '
  || 'valider_claim(uuid,boolean), valider_lien(uuid,boolean)',
  'fonctions à droits élevés ouvertes aux membres');

-- Droits d'écriture, table entière puis colonne par colonne.
create temp view droits as
  select r.role, c.relname, p.priv from pg_class c, (values ('anon'), ('authenticated')) r(role),
    (values ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) p(priv)
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and has_table_privilege(r.role, c.oid, p.priv);
select t.vaut($$select string_agg(relname || ' ' || priv, ', ') from droits where role = 'anon'$$, null,
  'un visiteur n''a aucun droit d''écriture');
select t.vaut($$select string_agg(relname || ' ' || priv, ', ' order by relname, priv) from droits where role = 'authenticated'$$,
  'avis DELETE, blocages DELETE, fiches DELETE, reponses DELETE', 'droits d''écriture d''un membre sur une table entière');
select t.vaut(format($$select string_agg(a.attname, ' ' order by a.attname) from pg_attribute a
    where a.attrelid = 'public.%s'::regclass and a.attnum > 0 and has_column_privilege('authenticated', a.attrelid, a.attnum, '%s')$$, x.tab, x.priv),
  x.cols, format('colonnes qu''un membre peut écrire : %s, %s', x.tab, x.priv))
from (values ('signalements', 'INSERT', 'avis_id detail fiche_id id motif reporter_id'), ('signalements', 'UPDATE', null),
  ('reponses', 'INSERT', 'avis_id texte'), ('reponses', 'UPDATE', 'avis_id texte'),
  ('blocages', 'INSERT', 'bloque_id bloqueur_id'), ('blocages', 'UPDATE', null),
  ('avis', 'INSERT', null), ('avis', 'UPDATE', null), ('fiches', 'INSERT', null), ('fiches', 'UPDATE', null),
  ('profiles', 'INSERT', null), ('profiles', 'UPDATE', null), ('claims', 'INSERT', null), ('claims', 'UPDATE', null),
  ('demandes_retrait', 'INSERT', null), ('demandes_retrait', 'UPDATE', null)) x(tab, priv, cols);
-- Tables qu'aucun compte ne lit, ou que l'API ne donne pas aux visiteurs.
select t.vaut($$select string_agg(relname, ', ' order by relname) from pg_class where relnamespace = 'public'::regnamespace
  and relkind in ('r', 'v') and has_any_column_privilege('anon', oid, 'select')$$,
  'avis, fiche_stats, fiches, palmares, profiles, reponses, villes', 'tables lues sans compte');
select t.vaut($$select string_agg(relname, ', ' order by relname) from pg_class where relnamespace = 'public'::regnamespace
  and relkind in ('r', 'v') and not has_any_column_privilege('authenticated', oid, 'select')$$,
  'blocked_instas, emails_bannis, exclusions_top, retours, utiles', 'tables qu''aucun compte ne lit');
select t.vaut($$select string_agg(relname, ', ') from pg_class where relnamespace = 'private'::regnamespace and relkind = 'r'
  and (has_any_column_privilege('anon', oid, 'select, insert, update') or has_any_column_privilege('authenticated', oid, 'select, insert, update'))$$,
  null, 'les tables internes sont fermées à tous les comptes');
