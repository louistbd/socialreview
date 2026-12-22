-- Qui lit quoi : fiches non récupérées, délai de 24 h, avis masqués, avis sans rôle, blocages, réponses.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('membre') as membre, t.compte('chef', true) as chef \gset
select t.fiche('libre') as libre, t.fiche('prise', :'proprio') as prise \gset
select t.avis(:'libre', :'auteur') as a_libre, t.avis(:'prise', :'auteur') as a_prise,
       t.avis(:'prise', :'auteur', 1.5, 'proprio') as a_bas \gset
select t.avis(:'prise', :'membre') as a_masque, t.avis(:'prise', :'membre', 4, null) as a_sans_role \gset
update public.avis set masque = true where id = :'a_masque';
insert into public.reponses (avis_id, texte) values (:'a_prise', 'Merci'), (:'a_masque', 'Réponse masquée'), (:'a_libre', 'Reste');

select t.visiteur();
select t.vaut($$select string_agg(insta, ',' order by insta) from public.fiches where insta in ('libre', 'prise')$$, 'prise', 'sans compte : seulement les fiches récupérées');
select t.vaut(format('select count(*) from public.avis where fiche_id = %L', :'libre'), '0', 'sans compte : aucun avis d''une fiche non récupérée');
select t.vaut(format('select string_agg(id::text, '','') from public.avis where fiche_id = %L', :'prise'), :'a_prise', 'sans compte : ni avis en attente, ni masqué, ni sans rôle');
select t.vaut(format('select string_agg(avis_id::text, '','') from public.reponses where avis_id in (%L, %L, %L)', :'a_prise', :'a_masque', :'a_libre'), :'a_prise', 'sans compte : la réponse suit la visibilité de son avis');
select t.vaut(format('select nb from public.fiche_stats where fiche_id = %L', :'prise'), '1', 'sans compte : les statistiques ne comptent que les avis visibles');
select t.vaut(format('select sum(nb) from public.stats_par_role(%L)', :'prise'), '1', 'sans compte : les statistiques par rôle aussi');
select t.vaut(format('select sum(nb) from public.repartition_de(%L)', :'prise'), '1', 'sans compte : la répartition des notes aussi');
select t.vaut(format('select count(*) from public.stats_par_role(%L)', :'libre'), '0', 'sans compte : aucune statistique d''une fiche non récupérée');
select t.vaut($$select count(*) from public.a_la_une() where insta in ('libre', 'prise')$$, '0', 'à la une : seulement les fiches qui ont activé le top');

select t.membre(:'membre');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a_libre'), '1', 'un membre lit les avis des fiches non récupérées');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a_bas'), '0', 'un membre ne lit pas un avis pendant ses 24 h');
select t.vaut(format('select count(*) from public.avis where id in (%L, %L)', :'a_masque', :'a_sans_role'), '2', 'l''auteur lit ses avis masqués et sans rôle');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'a_masque'), '0', 'la réponse à un avis masqué est masquée, même pour l''auteur');
select t.membre(:'auteur');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a_bas'), '1', 'l''auteur lit son avis en attente');
select t.vaut(format('select count(*) from public.avis where id in (%L, %L)', :'a_masque', :'a_sans_role'), '0', 'un membre ne lit ni avis masqué ni avis sans rôle');
select t.refuse(format('select public.utile(%L, true)', :'a_masque'), 'introuvable', 'on ne vote pas sur un avis masqué');
select t.membre(:'proprio');
select t.vaut(format('select count(*) from public.avis where id in (%L, %L, %L)', :'a_bas', :'a_masque', :'a_sans_role'), '0', 'la personne notée ne lit pas non plus ces avis');
select t.refuse(format('insert into public.reponses (avis_id, texte) values (%L, ''x'')', :'a_bas'), '%row-level security%', 'on ne répond pas à un avis en attente');
select t.refuse(format('select public.utile(%L, true)', :'a_bas'), 'introuvable', 'on ne vote pas sur un avis en attente');
select t.membre(:'chef');
select t.vaut(format('select count(*) from public.avis where id in (%L, %L, %L)', :'a_bas', :'a_masque', :'a_sans_role'), '3', 'l''admin lit tout');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'a_masque'), '1', 'l''admin lit la réponse à un avis masqué');

-- Le délai : modifier la note
select t.membre(:'auteur');
select t.passe(format('select t.noter(null, %L, 1)', :'prise'), 'l''auteur baisse sa note sous 2,5');
select t.vaut(format('select visible_le > now() + interval ''23 hours'' from public.avis where id = %L', :'a_prise'), 'true', 'une note baissée à 2 ou moins attend 24 h');
select t.membre(:'membre');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a_prise'), '0', 'l''avis baissé n''est plus lisible des autres');
select t.membre(:'auteur');
select t.noter(null, :'prise', 4);

-- Blocage par la personne notée : ses anciens avis disparaissent pour elle seule (décision du 2026-12-18)
select t.membre(:'proprio');
select t.passe(format('insert into public.blocages (bloqueur_id, bloque_id) values (%L, %L)', :'proprio', :'auteur'), 'la personne notée bloque un auteur');
select t.vaut(format('select count(*) from public.avis where author_id = %L', :'auteur'), '0', 'elle ne voit plus les anciens avis de cet auteur');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'a_prise'), '0', 'ni leurs réponses');
select t.vaut(format('select count(*) from public.fiche_stats where fiche_id = %L', :'prise'), '0', 'ni leur note dans ses statistiques');
select t.membre(:'membre');
select t.vaut(format('select count(*) from public.avis where id = %L', :'a_prise'), '1', 'les autres membres voient toujours cet avis');
select t.vaut(format('select count(*) from public.blocages'), '0', 'on ne voit pas les blocages des autres');
select t.membre(:'auteur');
select t.refuse(format('select t.noter(null, %L, 5)', :'prise'), 'bloque', 'l''auteur bloqué ne modifie plus son avis');
select t.refuse(format('select t.noter(null, %L, 5, ''equipe'')', :'prise'), 'bloque', 'l''auteur bloqué n''écrit plus sur cette fiche');
