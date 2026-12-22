-- Limites par compte et par 24 h.
select t.compte('actif') as actif, t.compte('calme') as calme, t.compte('proprio') as proprio \gset
select t.fiche('cible') as cible \gset
insert into public.fiches (nom, region, adulte) values ('Nom Seul', 'Bretagne', true) returning id as nom_seul \gset

select t.membre(:'actif');
select t.noter('fiche_' || i) from generate_series(1, 9) i;
select t.noter(null, :'cible');
select t.refuse($$select t.noter('fiche_11')$$, 'limite_jour', 'pas plus de 10 nouveaux avis');
select t.passe(format('select t.noter(null, %L, 5)', :'cible'), 'modifier un avis ne compte pas');
delete from public.avis where author_id = :'actif';
select t.refuse($$select t.noter('fiche_12')$$, 'limite_jour', 'supprimer ses avis ne remet pas le compteur à zéro');
select t.vaut($$select count(*) from public.fiches where insta = 'fiche_12'$$, '0', 'et aucune fiche n''est créée');
select t.base();
update private.actions set fait_le = now() - interval '25 hours';
select t.membre(:'actif');
select t.passe($$select t.noter('fiche_13')$$, 'le lendemain, on peut de nouveau noter');

select t.base();
select t.fiche('objet_' || i) from generate_series(1, 21) i;
select t.membre(:'calme');
insert into public.signalements (fiche_id, motif, reporter_id) select id, 'faux', :'calme' from public.fiches where insta ~ '^objet_' order by insta limit 20;
select t.refuse(format('insert into public.signalements (fiche_id, motif, reporter_id) select id, ''mineur'', %L from public.fiches where insta = ''objet_1''', :'calme'), '%rate limit%', 'pas plus de 20 signalements');
select t.passe(format('insert into public.signalements (fiche_id, motif, reporter_id) select id, ''danger'', %L from public.fiches where insta = ''objet_1''', :'calme'), 'un danger passe toujours');

select public.demander_claim(id) from public.fiches where insta ~ '^objet_' order by insta limit 5;
select t.refuse(format('select public.demander_claim(%L)', :'cible'), '%rate limit%', 'pas plus de 5 récupérations');
select t.passe($$select public.demander_claim(fiche_id) from public.claims limit 1$$, 'revoir un code déjà donné ne compte pas');

select t.noter(null, :'nom_seul');
select t.noter('lien_' || i, :'nom_seul') from generate_series(1, 5) i;
select t.refuse(format('select t.noter(''lien_6'', %L)', :'nom_seul'), '%rate limit%', 'pas plus de 5 liens proposés');

select t.base();
select t.compte('cb_' || i) from generate_series(1, 51) i;
select t.membre(:'calme');
insert into public.blocages (bloqueur_id, bloque_id) select :'calme', id from public.profiles where pseudo ~ '^cb_' order by pseudo limit 50;
select t.refuse(format('insert into public.blocages (bloqueur_id, bloque_id) values (%L, %L)', :'calme', :'proprio'), '%rate limit%', 'pas plus de 50 blocages');

select t.membre(:'actif');
select id as a from public.avis where author_id = :'calme' limit 1 \gset
select t.passe(format('select public.utile(%L, true)', :'a'), 'on vote');
select t.base();
insert into private.actions (user_id, action) select :'actif', 'vote' from generate_series(1, 199);
select t.membre(:'actif');
select t.refuse(format('select public.utile(%L, true)', :'a'), '%rate limit%', 'pas plus de 200 votes');
select t.refuse('select * from private.actions', 'permission denied%', 'le compteur est fermé aux membres');
select t.refuse(format('select private.limiter(%L, ''avis'', 1)', :'calme'), 'permission denied%', 'et la fonction aussi');
