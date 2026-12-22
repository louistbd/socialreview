-- Copie de l'avis signalé, et purges sans effet sur la visibilité des avis.
select t.compte('auteur') as auteur, t.compte('partant') as partant, t.compte('chef', true) as chef,
       t.compte('sig1') as s1, t.compte('sig2') as s2, t.compte('sig3') as s3, t.compte('sig4') as s4, t.compte('proprio') as proprio \gset
select t.fiche('cible') as f \gset
select t.avis(:'f', :'auteur') as a, t.avis(:'f', :'auteur', 4, 'equipe') as b, t.avis(:'f', :'partant') as p \gset
create function pg_temp.masque(p uuid) returns boolean language sql as 'select masque from public.avis where id = p';

-- Copie : vidée 90 jours après le traitement, la ligne reste
insert into public.signalements (avis_id, motif, detail, reporter_id) values
  (:'b', 'faux', 'ancien', :'s1'), (:'b', 'faux', 'frais', :'s2'), (:'b', 'faux', 'en attente', :'s3');
update public.signalements set created_at = now() - interval '200 days' where avis_id = :'b';
update public.signalements set statut = 'rejete' where detail in ('ancien', 'frais');
update public.signalements set traite_le = now() - interval '91 days' where detail = 'ancien';
update public.signalements set traite_le = now() - interval '89 days' where detail = 'frais';
select private.purger();
select t.vaut(format('select string_agg(detail, '','' order by detail) from public.signalements where avis_id = %L', :'b'), 'ancien,en attente,frais', 'les trois signalements restent');
select t.vaut(format('select string_agg(detail, '','' order by detail) from public.signalements where avis_id = %L and avis_signale is not null', :'b'), 'en attente,frais', 'la copie est vidée 90 jours après le traitement, pas avant');

-- Le compte de l'auteur part : son identifiant aussi, pas le texte
insert into public.signalements (avis_id, motif, detail, reporter_id) values (:'p', 'danger', 'danger partant', :'s1');
select t.membre(:'partant');
select public.supprimer_mon_compte();
select t.base();
select t.vaut($$select avis_signale ->> 'texte' from public.signalements where detail = 'danger partant'$$, 'Texte de test', 'compte supprimé : le danger garde le texte signalé');
select t.vaut($$select avis_signale ? 'author_id' from public.signalements where detail = 'danger partant'$$, 'false', 'compte supprimé : la copie perd l''identifiant de l''auteur');
select t.vaut($$select avis_signale ? 'author_id' from public.signalements where detail = 'frais'$$, 'true', 'les autres copies ne bougent pas');

-- Un avis masqué par 3 signalements oubliés reste masqué quand la purge les efface
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'faux', :'s1'), (:'a', 'faux', :'s2'), (:'a', 'faux', :'s3');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'true', 'trois signalements masquent l''avis');
update public.signalements set created_at = now() - interval '13 months' where avis_id = :'a';
select private.purger();
select t.vaut(format('select count(*) from public.signalements where avis_id = %L', :'a'), '0', 'la purge efface les signalements jamais traités');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'true', 'la purge ne démasque pas l''avis');
select t.membre(:'s4');
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'faux', :'s4');
select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'true', 'un nouveau signalement ne le démasque pas');
select t.membre(:'s4');
select public.supprimer_mon_compte();
select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'true', 'le départ de ce signaleur non plus');
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'faux', :'s1') returning id as sig \gset
select t.membre(:'chef');
select public.traiter_signalement(:'sig', false);
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'false', 'seule la décision de l''admin le remet en ligne');

-- Purge d'un seul des trois signalements qui masquent un avis
select t.base();
select t.avis(:'f', :'proprio') as d \gset
insert into public.signalements (avis_id, motif, reporter_id) values (:'d', 'faux', :'s1'), (:'d', 'faux', :'s2'), (:'d', 'faux', :'s3');
update public.signalements set created_at = now() - interval '13 months' where avis_id = :'d' and reporter_id = :'s1';
select private.purger();
select t.vaut(format('select count(*) from public.signalements where avis_id = %L', :'d'), '2', 'un seul des trois a expiré');
select t.vaut(format('select pg_temp.masque(%L)', :'d'), 'true', 'l''avis reste masqué');

-- Effacer d'anciens refus ne masque pas un avis que l'admin a gardé, même avec 3 signalements en attente
select t.base();
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'faux', :'s2'), (:'a', 'faux', :'s3');
update public.signalements set statut = 'rejete' where avis_id = :'a' and statut = 'en_attente';
insert into public.signalements (avis_id, motif, reporter_id) values (:'a', 'faux', :'s1'), (:'a', 'faux', :'s2'), (:'a', 'faux', :'s3');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'false', 'l''avis gardé reste visible');
update public.signalements set traite_le = now() - interval '13 months' where avis_id = :'a' and statut = 'rejete';
select private.purger();
select t.vaut(format('select count(*) from public.signalements where avis_id = %L', :'a'), '3', 'les refus anciens sont effacés');
select t.vaut(format('select pg_temp.masque(%L)', :'a'), 'false', 'la purge ne masque pas un avis gardé par l''admin');

-- Contester un avis masqué dont les signalements ont expiré ne le démasque pas : l'admin tranche
select t.fiche('prise', :'proprio') as g \gset
select t.avis(:'g', :'auteur') as c \gset
update public.avis set masque = true where id = :'c';
select t.membre(:'proprio');
select public.contester(:'c', 'faux', 'Détail');
select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'c'), 'true', 'une contestation ne démasque pas l''avis');
