-- Les retours : écrits par un membre, lus par l'admin seulement.
select t.compte('amie') as amie, t.compte('autre') as autre, t.compte('chef', true) as chef \gset
select t.visiteur();
select t.refuse('select public.envoyer_retour(''x'')', 'permission denied%', 'sans compte : non');
select t.membre(:'amie');
select t.passe(format('select public.envoyer_retour(%L, %L, %L)', E'  Salut\u202e\u200b\nça marche \U0001F600 ', '/fiche/abc?x=1#access_token=SECRET', repeat('a', 300)), 'un retour part');
select t.passe(format('select public.envoyer_retour(%L, %L, %L)', E'Salut\nça marche \U0001F600', '/fiche/abc', null), 'double appui');
select t.refuse('select * from public.retours', 'permission denied%', 'on ne lit pas la table, même la sienne');
select t.vaut('select count(id) from public.retours', '0', 'l''appli peut demander si la table existe : toujours vide');
select t.refuse('select user_id from public.retours', 'permission denied%', 'jamais de qui');
select t.refuse('insert into public.retours (user_id, texte) values (auth.uid(), ''x'')', 'permission denied%', 'ni n''y écrit');
select t.refuse('select * from public.lister_retours()', 'interdit', 'la liste est pour l''admin');
select t.refuse('select public.marquer_retour_lu(gen_random_uuid())', 'interdit', 'marquer lu aussi');
select t.refuse(format('select public.envoyer_retour(%L)', x), 'texte_requis', 'texte vide') from unnest(array[null, '', E' \n\t', E'\u200b\u202e']) x;
select t.refuse('select public.envoyer_retour(repeat(''é'', 2001))', 'texte_trop_long', '2001 caractères : non');
select t.passe('select public.envoyer_retour(repeat(''é'', 2000))', '2000 : oui');
select t.vaut('select (public.mes_donnees() -> ''retours'' -> 0 ->> ''texte'') || jsonb_array_length(public.mes_donnees() -> ''retours'')', E'Salut\nça marche \U0001F6002', 'mes données : mes retours');
select t.vaut('select public.mes_donnees() -> ''retours'' -> 0 ? ''user_id''', 'false', 'sans identifiant en double');
select t.passe(format('select public.envoyer_retour(%L)', 'n' || i), 'retour ' || i) from generate_series(3, 20) i;
select t.refuse('select public.envoyer_retour(''de trop'')', 'rate limit (retour)', 'le 21e du jour : non');
select t.membre(:'autre');
select t.passe('select public.envoyer_retour(''un autre'')', 'un autre compte n''est pas bloqué');
select t.vaut('select jsonb_array_length(public.mes_donnees() -> ''retours'')', '1', 'chacun ne voit que les siens');

select t.membre(:'chef');
select t.vaut('select count(*) from public.lister_retours()', '21', 'l''admin lit tout');
select t.vaut('select count(id) from public.retours', '0', 'la table, même pour l''admin : vide');
select id as un from public.lister_retours() where texte like 'Salut%' \gset
select t.vaut(format('select pseudo || ecran || length(appareil) || (lu_le is null) from public.lister_retours() where id = %L', :'un'), 'amie/fiche/abc100true', 'pseudo, chemin sans jeton, appareil coupé');
select t.passe(format('select public.marquer_retour_lu(%L)', :'un'), 'marquer lu');
select t.passe(format('select public.marquer_retour_lu(%L)', :'un'), 'deux fois : sans effet');
select t.refuse('select public.marquer_retour_lu(gen_random_uuid())', 'introuvable', 'un retour inconnu');
select t.vaut('select id from public.lister_retours() offset 20', :'un', 'les lus passent à la fin');
select public.expulser(:'autre');
select t.membre(:'autre'); select t.refuse('select public.envoyer_retour(''encore'')', 'expulse', 'compte exclu : non');

select t.base();
update public.retours set created_at = now() - interval '11 months' where texte = 'n3';
update public.retours set created_at = now() - interval '13 months' where texte in ('n4', 'n5');
select private.purger();
select t.vaut('select string_agg(texte, '','' order by texte) from public.retours where texte in (''n3'', ''n4'', ''n5'')', 'n3', 'effacés après 12 mois');
select t.membre(:'amie'); select t.passe('select public.supprimer_mon_compte()', 'le compte part');
select t.base(); select t.vaut(format('select count(*) from public.retours where user_id = %L', :'amie'), '0', 'ses retours aussi');
