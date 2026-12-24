-- Le top. Sans mois : le classement en direct, sur tous les avis. Avec un mois : le palmarès, plus strict.
select t.compte('amie') as a, t.compte('bruno') as b, t.compte('celeste') as c, t.compte('toutneuf') as neuf, t.compte('chef', true) as chef \gset
update public.profiles set created_at = now() where id = :'neuf';
select t.fiche('haut', :'a') as haut, t.fiche('bien', :'b') as bien, t.fiche('un_seul', :'c') as un_seul, t.fiche('moyen', :'chef') as moyen,
  t.fiche('discret', :'neuf') as discret, t.fiche('libre') as libre \gset
update public.fiches set dans_le_top = true, ville_id = (select min(id) from public.villes) where insta in ('haut', 'bien', 'un_seul', 'moyen', 'libre');
-- « a » et « b » se notent l'un l'autre, l'auteur « neuf » vient de s'inscrire : dans un petit groupe, c'est le cas de tout le monde.
select t.avis(:'haut', :'b', 5), t.avis(:'haut', :'neuf', 5), t.avis(:'bien', :'a', 5), t.avis(:'bien', :'c', 4), t.avis(:'un_seul', :'a', 5),
  t.avis(:'moyen', :'a', 4), t.avis(:'moyen', :'b', 3.5), t.avis(:'discret', :'a', 5), t.avis(:'discret', :'b', 5), t.avis(:'libre', :'a', 5), t.avis(:'libre', :'b', 5);
-- Un avis du mois d'avant compte toujours : rien ne repart de zéro.
update public.avis set updated_at = now() - interval '70 days' where fiche_id = :'haut';

select t.visiteur();
select t.vaut('select string_agg(rang || insta || nb, '','' order by rang) from public.top_du_mois(''coloc'')', '1haut2,2bien2',
  'en direct : dès 2 avis ; pas avec un seul, ni sous 4 sur 5, ni sans l''accord, ni une fiche que personne ne gère');
select t.vaut('select string_agg(insta, '','' order by rang) from public.top_du_mois(''coloc'', (select min(id) from public.villes))', 'haut,bien', 'une ville a son top dès la première personne');
select t.vaut('select count(*) from public.top_du_mois(''vendeur'')', '0', 'chaque rôle a le sien');
select t.vaut('select count(*) from public.top_du_mois(''coloc'', null, current_date)', '0', 'le palmarès du mois garde ses règles : 5 avis, comptes de 7 jours, pas de notes croisées');
select t.refuse('select * from public.top_du_mois(null)', 'role_requis', 'un rôle est demandé');

select t.membre(:'chef'); select public.exclure_du_top(:'haut', true);
select t.visiteur();
select t.vaut('select string_agg(rang || insta, '','' order by rang) from public.top_du_mois(''coloc'')', '1bien', 'une fiche écartée par l''admin sort aussi du direct');
select t.base(); update public.avis set masque = true where fiche_id = :'bien' and author_id = :'c';
select t.vaut('select count(*) from public.top_du_mois(''coloc'')', '0', 'un avis masqué ne compte pas');
