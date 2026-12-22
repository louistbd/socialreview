-- Récupération d'une fiche, liens entre un nom et un @Insta.
select t.compte('auteur') as auteur, t.compte('membre') as membre, t.compte('autre') as autre, t.compte('chef', true) as chef \gset
select t.fiche('avec_insta') as f1, t.fiche('cible') as cible \gset
insert into public.fiches (nom, region, adulte) values ('Nom Seul', 'Bretagne', true) returning id as nom_seul \gset
select t.avis(:'f1', :'membre') as mon_avis, t.avis(:'f1', :'auteur') as son_avis \gset

select t.membre(:'membre');
select t.passe(format('select public.demander_claim(%L, ''autre_compte'')', :'f1'), 'un membre demande une fiche');
select t.vaut(format('select insta from public.claims where fiche_id = %L', :'f1'), null, 'la preuve se fait sur l''@ de la fiche, pas sur un autre');
select t.vaut(format('select public.demander_claim(%L) = code from public.claims where fiche_id = %L', :'f1', :'f1'), 'true', 'redemander redonne le même code');
select t.refuse(format('select public.demander_claim(%L)', :'nom_seul'), 'insta_requis', 'une fiche sans @ en exige un');
select id as claim from public.claims where fiche_id = :'f1' \gset
select t.membre(:'autre');
select t.vaut('select count(*) from public.claims', '0', 'on ne voit ni les demandes ni les codes des autres');
select t.refuse(format('select public.valider_claim(%L, true)', :'claim'), 'interdit', 'on ne valide pas une demande');
select public.demander_claim(:'f1');
select t.membre(:'chef');
select t.passe(format('select public.valider_claim(%L, true)', :'claim'), 'l''admin valide');
select t.base();
select t.vaut(format('select owner_id from public.fiches where id = %L', :'f1'), :'membre', 'la fiche va à la bonne personne');
select t.vaut(format('select count(*) from public.avis where id = %L', :'mon_avis'), '0', 'son avis sur elle-même disparaît');
select t.vaut(format('select string_agg(statut::text, '','') from public.claims where fiche_id = %L and user_id = %L', :'f1', :'autre'), 'rejete', 'les autres demandes tombent');
select t.vaut(format('select dans_le_top from public.fiches where id = %L', :'f1'), 'false', 'le top reste désactivé');
select t.membre(:'autre');
select t.refuse(format('select public.demander_claim(%L)', :'f1'), 'non_recuperable', 'une fiche récupérée ne se reprend pas');

-- Une validation porte toujours sur l'@ que l'admin a vérifié.
select public.demander_claim(:'nom_seul', 'le_mien') as code1 \gset
select id as claim2 from public.claims where fiche_id = :'nom_seul' \gset
select t.vaut(format('select public.demander_claim(%L, ''Le_Mien'') = %L', :'nom_seul', :'code1'), 'true', 'le même @ garde le même code');
select public.demander_claim(:'nom_seul', 'cible') as code2 \gset
select t.vaut(format('select %L <> %L', :'code1', :'code2'), 'true', 'un autre @ donne un autre code');
select t.vaut(format('select count(*) from public.claims where fiche_id = %L and statut = ''en_attente''', :'nom_seul'), '1', 'une seule demande en attente');
select t.membre(:'chef');
select t.refuse(format('select public.valider_claim(%L, true)', :'claim2'), 'introuvable', 'la demande remplacée ne se valide plus');
select t.base();
select t.vaut(format('select owner_id from public.fiches where id = %L', :'cible'), null, 'la fiche de cet @ n''a pas bougé');

-- Liens
select t.membre(:'autre');
select t.noter('un_insta', :'nom_seul');
select t.vaut('select count(*) from public.liens', '0', 'un membre ne lit pas les liens proposés');
select t.vaut(format('select insta from public.fiches where id = %L', :'nom_seul'), null, 'un lien proposé ne change pas la fiche');
select t.base();
select id as lien from public.liens where fiche_id = :'nom_seul' \gset
select t.membre(:'autre');
select t.refuse(format('select public.valider_lien(%L, true)', :'lien'), 'interdit', 'on ne valide pas un lien');

-- Suppression de sa fiche
select t.membre(:'membre');
select t.passe(format('select public.supprimer_ma_fiche(%L)', :'f1'), 'la personne supprime sa fiche');
select t.membre(:'auteur');
select t.refuse($$select t.noter('avec_insta')$$, 'fiche_bloquee', 'elle ne peut pas être recréée');
