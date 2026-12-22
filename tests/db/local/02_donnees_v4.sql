-- Données telles que la v4 les laisse, insérées juste avant la première migration v5 (voir regles/90_reprise.sql).
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-00000000000' || i)::uuid, 'ancien' || i || '@example.com',
       jsonb_build_object('pseudo', 'ancien' || i, 'majeur', true, 'charte', true)
from generate_series(1, 5) i;
insert into public.fiches (id, nom, insta, adulte, created_by, owner_id) values
  ('00000000-0000-0000-0000-0000000000f1', 'Personne Test', 'ancienne_fiche', true, '00000000-0000-0000-0000-000000000001', null),
  ('00000000-0000-0000-0000-0000000000f2', 'Personne Test', 'ancienne_fiche2', true, '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');
insert into public.avis (id, fiche_id, author_id, note, role) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000001', 4, 'coloc'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000001', 4, 'coloc');
-- a1 : masqué par 3 signalements en attente ; a2 : masqué à la main.
insert into public.signalements (avis_id, motif, reporter_id)
select '00000000-0000-0000-0000-0000000000a1', 'faux', ('00000000-0000-0000-0000-00000000000' || i)::uuid
from generate_series(3, 5) i;
update public.avis set masque = true where id = '00000000-0000-0000-0000-0000000000a2';
