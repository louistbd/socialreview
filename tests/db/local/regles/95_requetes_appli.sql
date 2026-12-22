-- Les lectures et écritures de l'appli, avec leurs colonnes exactes (src/lib, src/app), passent toujours.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('chef', true) as chef \gset
select t.fiche('prise', :'proprio') as f \gset
select t.avis(:'f', :'auteur') as a \gset
create temp table requetes (qui text, quoi text, q text);
grant select on requetes to public;
insert into requetes values
  ('tous', 'fiches', 'select f.id, f.nom, f.insta, f.region, f.recuperee, v.id, v.nom, v.region, v.pays from public.fiches f left join public.villes v on v.id = f.ville_id where f.recuperee'),
  ('tous', 'avis d''une fiche', 'select a.id, a.note, a.texte, a.created_at, a.author_id, a.fiche_id, a.masque, p.pseudo, a.role, a.relation, a.qualites, a.visible_le, nb_utiles(a), mon_utile(a), compte_recent(a), r.texte from public.avis a join public.profiles p on p.id = a.author_id left join public.reponses r on r.avis_id = a.id'),
  ('tous', 'statistiques', 'select * from public.fiche_stats'),
  ('tous', 'palmarès', 'select mois, rang, role from public.palmares'),
  ('tous', 'à la une', 'select * from public.a_la_une()'),
  ('tous', 'top', 'select * from public.top_du_mois(''coloc'')'),
  ('tous', 'villes', 'select * from public.chercher_villes(''Mont'')'),
  ('tous', 'qualités', format('select * from public.qualites_de(%L)', :'f')),
  ('membre', 'ma fiche', 'select id, nom, insta, region, recuperee, dans_le_top from public.fiches where id in (select public.mes_fiches())'),
  ('membre', 'mon profil', 'select id, pseudo, public.admin_moi() from public.profiles'),
  ('membre', 'mes demandes', 'select id, code, statut, fiche_id from public.claims'),
  ('membre', 'mes blocages', 'select b.bloque_id, p.pseudo from public.blocages b join public.profiles p on p.id = b.bloque_id'),
  ('admin', 'signalements', 'select s.id, s.motif, s.detail, s.conteste, s.priorite, s.motif_contestation, s.statut, p.pseudo from public.signalements s join public.profiles p on p.id = s.reporter_id'),
  ('admin', 'liens', 'select l.id, l.insta, l.statut, p.pseudo from public.liens l join public.profiles p on p.id = l.propose_par'),
  ('admin', 'expulsions', 'select user_id, created_at, pseudo from public.expulsions'),
  ('admin', 'archives', 'select id, type, objet_id, contenu, signalement, retire_le from public.archives');
select t.visiteur();
select t.passe(q, 'sans compte : ' || quoi) from requetes where qui = 'tous';
select t.vaut('select count(*) > 0 from (' || q || ') x', 'true', 'et le résultat n''est pas vide : ' || quoi) from requetes where quoi in ('fiches', 'avis d''une fiche', 'statistiques');
select t.membre(:'proprio');
select t.passe(q, 'membre : ' || quoi) from requetes where qui in ('tous', 'membre');
select t.membre(:'chef');
select t.passe(q, 'admin : ' || quoi) from requetes;
