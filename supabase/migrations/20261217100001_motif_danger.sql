-- Seule dans sa migration : une valeur d'enum ajoutée n'est utilisable qu'après le commit.
alter type public.motif_signalement add value if not exists 'danger';
