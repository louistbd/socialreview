-- Palmarès du top du mois figé chaque 1er du mois par Supabase Cron (pg_cron).
-- Les horaires de pg_cron sont en UTC : 5 h 05 UTC, minuit est passé à Montréal (UTC-5 ou UTC-4).
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- Même nom : cron.schedule met la tâche à jour au lieu d'en créer une seconde.
select cron.schedule('figer-palmares', '5 5 1 * *', 'select private.figer_palmares()');
