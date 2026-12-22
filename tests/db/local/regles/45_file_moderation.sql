-- Ce que la modération doit toujours retrouver, même si l'avis change ou disparaît.
select t.compte('auteur') as auteur, t.compte('proprio') as proprio, t.compte('chef', true) as chef,
       t.compte('sig1') as s1, t.compte('sig2') as s2 \gset
select t.fiche('prise', :'proprio') as f, t.fiche('libre') as f2 \gset
select t.avis(:'f', :'auteur') as a, t.avis(:'f2', :'auteur') as b, t.avis(:'f2', :'s1') as c, t.avis(:'f2', :'s2') as d \gset
create function pg_temp.signaler(p_qui uuid, p_avis uuid, p_motif public.motif_signalement) returns void language plpgsql as $$
begin
  perform t.membre(p_qui);
  insert into public.signalements (avis_id, motif, detail, reporter_id) values (p_avis, p_motif, p_motif::text, p_qui);
  perform t.base();
end $$;
create function pg_temp.attente(p_fiche uuid, p_avis uuid) returns text language sql as $$
  select string_agg(coalesce(motif_contestation, motif::text), ',' order by coalesce(motif_contestation, motif::text))
  from public.signalements where statut = 'en_attente' and (fiche_id = p_fiche or avis_id = p_avis)
$$;

-- La copie du contenu signalé
select pg_temp.signaler(:'s1', :'a', 'faux'), pg_temp.signaler(:'s2', :'a', 'danger');
select t.membre(:'proprio');
select public.contester(:'a', 'prive', null);
select t.membre(:'auteur');
select t.noter(null, :'f', 5);
select public.noter_v4(:'f', null, null, null, true, 5, 'Texte changé', 'coloc', '{}');
select t.membre(:'chef');
select t.vaut(format('select string_agg(distinct avis_signale ->> ''texte'', '','') from public.signalements where avis_id = %L', :'a'), 'Texte de test', 'le signalement garde le texte signalé, même si l''avis change');
select t.membre(:'s1');
select t.refuse(format('insert into public.signalements (avis_id, motif, reporter_id, avis_signale) values (%L, ''faux'', %L, ''{}'')', :'a', :'s1'), 'permission denied%', 'le signaleur n''écrit pas cette copie');

-- Rejeter un signalement ne ferme ni un danger ni une contestation
select t.base();
select id as sig from public.signalements where avis_id = :'a' and motif = 'faux' \gset
select t.membre(:'chef');
select public.traiter_signalement(:'sig', false);
select t.vaut(format('select pg_temp.attente(null, %L)', :'a'), 'danger,prive', 'rejeter un signalement laisse le danger et la contestation dans la file');
select id as sig from public.signalements where avis_id = :'a' and conteste \gset
select public.traiter_signalement(:'sig', false);
select t.vaut(format('select pg_temp.attente(null, %L)', :'a'), 'danger', 'garder un avis contesté laisse le danger dans la file');

-- L'avis disparaît : le danger reste, rattaché à la fiche
select t.base();
select pg_temp.signaler(:'s1', :'a', 'mineur');
select t.membre(:'auteur');
delete from public.avis where id = :'a';
select t.base();
select t.vaut(format('select pg_temp.attente(%L, null)', :'f'), 'danger', 'l''auteur supprime son avis : le danger signalé reste dans la file');
select t.vaut(format('select avis_signale ->> ''texte'' from public.signalements where fiche_id = %L', :'f'), 'Texte de test', 'avec le texte signalé');
select pg_temp.signaler(:'s2', :'b', 'danger');
select t.membre(:'auteur');
select t.passe('select public.supprimer_mon_compte()', 'l''auteur supprime son compte');
select t.base();
select t.vaut(format('select pg_temp.attente(%L, null)', :'f2'), 'danger', 'le danger reste aussi');

-- L'admin supprime un avis : ce qu'il a traité est clos, un autre danger reste, l'archive garde tous les signalements
select pg_temp.signaler(:'s2', :'c', 'harcelement'), pg_temp.signaler(:'s2', :'c', 'danger');
select id as sig from public.signalements where avis_id = :'c' and motif = 'harcelement' \gset
select t.membre(:'chef');
select t.passe(format('select public.traiter_signalement(%L, true)', :'sig'), 'l''admin supprime un avis');
select t.vaut(format('select count(*) from public.avis where id = %L', :'c'), '0', 'l''avis est supprimé');
select t.vaut(format('select pg_temp.attente(%L, null)', :'f2'), 'danger,danger', 'le danger non traité reste');
select t.vaut(format('select jsonb_array_length(contenu -> ''signalements'') from public.archives where objet_id = %L', :'c'), '2', 'l''archive garde tous ses signalements');
select t.vaut(format('select signalement ->> ''motif'' from public.archives where objet_id = %L', :'c'), 'harcelement', 'et celui qui a mené au retrait');
select t.base();
select pg_temp.signaler(:'s1', :'d', 'danger');
select id as sig from public.signalements where avis_id = :'d' \gset
select t.membre(:'chef');
select public.traiter_signalement(:'sig', true);
select t.vaut(format('select count(*) from public.signalements where id = %L and statut = ''en_attente''', :'sig'), '0', 'un danger traité ne revient pas');

-- Supprimer une fiche ou un compte marche toujours
select t.membre(:'s2');
select t.passe('select public.supprimer_mon_compte()', 'un signaleur peut partir');
select t.base();
select t.avis(:'f', :'s1') as e \gset
select pg_temp.signaler(:'s1', :'e', 'danger');
select t.membre(:'s1');
select t.passe('select public.supprimer_mon_compte()', 'même s''il a signalé son propre avis');
select t.base();
select t.compte('sig3') as s3 \gset
select t.avis(:'f', :'s3') as g \gset
select pg_temp.signaler(:'s3', :'g', 'danger');
select t.membre(:'proprio');
select t.passe(format('select public.supprimer_ma_fiche(%L)', :'f'), 'une fiche avec un danger signalé peut être supprimée');

-- Le filtre lit le texte comme une personne
select t.membre(:'s3');
select t.refuse(format('select public.noter_v4(%L, null, null, null, true, 4, %L, ''coloc'', ''{}'')', :'f2', x), msg, quoi) from (values
  (E'con\u200Bnard', 'texte_interdit', 'filtre : caractère invisible'),
  ('𝐜𝐨𝐧𝐧𝐚𝐫𝐝', 'texte_interdit', 'filtre : lettres décoratives'),
  ('sale   ordure', 'texte_interdit', 'filtre : espaces répétés'),
  ('５１４ ５５５ ０１９９', 'info_privee', 'filtre : chiffres pleine largeur')) x(x, msg, quoi);
select t.passe(format('select public.noter_v4(%L, null, null, null, true, 4, %L, ''coloc'', ''{}'')', :'f2', E'Bon coloc 👩\u200D💻, côté cour'), 'filtre : un émoji composé passe');
select t.vaut(format('select texte from public.avis where fiche_id = %L and author_id = %L', :'f2', :'s3'), E'Bon coloc 👩\u200D💻, côté cour', 'filtre : le texte publié n''est pas modifié');
select t.refuse(format('select public.noter_v4(null, %L, ''spoof'', null, true, 4, null, ''coloc'', ''{}'')', E'Marie\u202Eeiram'), 'texte_interdit', 'nom de fiche : pas de caractère qui renverse l''affichage');
