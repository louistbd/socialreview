-- Le projet n'accorde pas les droits automatiquement : la clé secrète (service_role)
-- sert aux tests et à l'administration, elle a besoin d'un accès complet.
grant usage on schema public, private to service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public, private to service_role;
