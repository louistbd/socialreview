-- Signalements, masquage, contestations, expulsion.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('chef', true) as chef,
       t.compte('sig1') as s1, t.compte('sig2') as s2, t.compte('sig3') as s3 \gset
select t.fiche('prise', :'proprio') as prise \gset
select t.avis(:'prise', :'auteur') as avis \gset
create function pg_temp.signaler(p_qui uuid, p_avis uuid, p_motif public.motif_signalement default 'faux') returns void language plpgsql as $$
begin
  perform t.membre(p_qui);
  insert into public.signalements (avis_id, motif, reporter_id) values (p_avis, p_motif, p_qui);
  perform t.base();
end $$;
create function pg_temp.masque(p uuid) returns boolean language sql as 'select masque from public.avis where id = p';

select pg_temp.signaler(:'s1', :'avis'), pg_temp.signaler(:'s1', :'avis'), pg_temp.signaler(:'s1', :'avis');
select t.vaut(format('select count(*) from public.signalements where avis_id = %L', :'avis'), '1', 'le même signalement envoyé trois fois ne compte qu''une fois');
select pg_temp.signaler(:'s1', :'avis', 'danger');
select t.vaut(format('select count(*) from public.signalements where avis_id = %L', :'avis'), '2', 'un autre motif (danger) passe toujours');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'une seule personne ne masque pas un avis');
select pg_temp.signaler(:'s2', :'avis');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'deux non plus');
select pg_temp.signaler(:'s3', :'avis');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'true', 'trois personnes masquent l''avis');

select t.membre(:'s1');
select t.vaut('select count(*) from public.signalements', '0', 'on ne relit pas les signalements');
select t.membre(:'proprio');
select t.vaut('select count(*) from public.signalements', '0', 'la personne notée non plus');
select t.membre(:'auteur');
select t.vaut('select count(*) from public.signalements', '0', 'l''auteur non plus');

-- Décision de l'admin
select t.base();
select id as sig from public.signalements where avis_id = :'avis' and motif = 'faux' limit 1 \gset
select t.membre(:'chef');
select t.passe(format('select public.traiter_signalement(%L, false)', :'sig'), 'l''admin garde l''avis');
select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'l''avis gardé redevient visible');
select t.vaut(format('select count(*) from public.signalements where avis_id = %L and statut = ''rejete'' and traite_le is not null', :'avis'), '3', 'ses signalements sont traités et datés, sauf le danger');
select pg_temp.signaler(:'s1', :'avis'), pg_temp.signaler(:'s2', :'avis'), pg_temp.signaler(:'s3', :'avis');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'la décision de l''admin tient face aux mêmes signaleurs');
select t.vaut(format('select count(*) from public.signalements where avis_id = %L and statut = ''en_attente'' and motif = ''faux''', :'avis'), '3', 'leurs nouveaux signalements arrivent quand même dans la file');
-- L'avis a changé depuis la décision : on recompte tout le monde.
update public.signalements set traite_le = now() - interval '2 days' where statut = 'rejete';
update public.avis set updated_at = now() - interval '1 day' where id = :'avis';
delete from public.signalements where statut = 'en_attente';
select pg_temp.signaler(:'s1', :'avis'), pg_temp.signaler(:'s2', :'avis'), pg_temp.signaler(:'s3', :'avis');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'true', 'un avis modifié depuis la décision peut être masqué de nouveau');
-- Des signaleurs partis ne comptent plus
select t.membre(:'s3');
select t.passe('select public.supprimer_mon_compte()', 'un signaleur supprime son compte');
select t.base();
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'le masquage suit les signalements qui restent');

-- Contestation
select t.membre(:'s1');
select t.refuse(format('select public.contester(%L, ''faux'', null)', :'avis'), 'interdit', 'seule la personne notée conteste');
select t.refuse(format('insert into public.signalements (avis_id, motif, reporter_id, conteste) values (%L, ''faux'', %L, true)', :'avis', :'s1'), 'permission denied%', 'pas de fausse contestation par signalement');
select t.membre(:'proprio');
select t.passe(format('select public.contester(%L, ''prive'', null)', :'avis'), 'la personne notée conteste');
select t.passe(format('select public.contester(%L, ''faux'', ''Détail'')', :'avis'), 'et corrige sa contestation');
select t.base();
select t.vaut(format('select string_agg(motif_contestation, '','') from public.signalements where conteste and avis_id = %L', :'avis'), 'faux', 'une seule contestation en attente par avis');
select t.vaut(format('select pg_temp.masque(%L)', :'avis'), 'false', 'une contestation ne masque pas');

-- Réponse retirée par l'admin
insert into public.reponses (avis_id, texte) values (:'avis', 'Réponse') on conflict do nothing;
select t.membre(:'s1');
select t.vaut(format('with d as (delete from public.reponses where avis_id = %L returning 1) select count(*) from d', :'avis'), '0', 'un membre ne retire pas une réponse');
select t.membre(:'chef');
select t.vaut(format('with d as (delete from public.reponses where avis_id = %L returning 1) select count(*) from d', :'avis'), '1', 'l''admin peut retirer une réponse sans retirer l''avis');
select t.refuse(format('insert into public.reponses (avis_id, texte) values (%L, ''x'')', :'avis'), '%row-level security%', 'mais il n''écrit pas à la place de la personne');

-- Expulsion : l'auteur
select t.base();
insert into public.reponses (avis_id, texte) values (:'avis', 'Réponse') on conflict do nothing;
select t.membre(:'chef');
select t.refuse(format('select public.expulser(%L)', :'chef'), 'interdit', 'on n''expulse pas un admin');
select t.passe(format('select public.expulser(%L)', :'auteur'), 'l''admin expulse un auteur');
select t.membre(:'s1');
select t.vaut(format('select count(*) from public.avis where id = %L', :'avis'), '0', 'ses avis sont masqués');
select t.membre(:'auteur');
select t.refuse(format('select t.noter(null, %L)', :'prise'), 'expulse', 'un compte expulsé ne note plus');
select t.refuse(format('select public.utile(%L, true)', :'avis'), 'expulse', 'ne vote plus');
select t.refuse(format('select public.demander_claim(%L)', :'prise'), 'expulse', 'ne récupère plus de fiche');
select t.refuse(format('insert into public.signalements (fiche_id, motif, reporter_id) values (%L, ''faux'', %L)', :'prise', :'auteur'), '%row-level security%', 'ne signale plus');
select t.refuse(format('insert into public.blocages (bloqueur_id, bloque_id) values (%L, %L)', :'auteur', :'proprio'), '%row-level security%', 'ne bloque plus');
select t.vaut('with d as (delete from public.avis returning 1) select count(*) from d', '0', 'n''efface pas ses avis un par un');
select t.passe('select public.supprimer_mon_compte()', 'mais garde le droit de supprimer son compte');
select t.base();
select t.vaut(format('select pseudo from public.expulsions where user_id = %L', :'auteur'), 'auteur', 'l''expulsion survit à la suppression du compte');
select t.refuse($$insert into auth.users (email, raw_user_meta_data) values ('Auteur+2@example.com', '{"pseudo": "auteur2", "majeur": true, "charte": true}')$$, 'email_banni', 'son e-mail ne sert plus à s''inscrire');
-- Expulsion : la personne notée
select t.avis(:'prise', :'s1') as avis2 \gset
insert into public.reponses (avis_id, texte) values (:'avis2', 'Réponse');
select t.membre(:'s2');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'avis2'), '1', 'une réponse se lit');
select t.membre(:'chef');
select public.expulser(:'proprio');
select t.membre(:'s2');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'avis2'), '0', 'les réponses d''un compte expulsé sont masquées');
select t.membre(:'chef');
select t.vaut(format('select count(*) from public.reponses where avis_id = %L', :'avis2'), '1', 'l''admin les lit encore');
