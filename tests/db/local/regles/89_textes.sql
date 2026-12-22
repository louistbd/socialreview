-- Textes piégés, noms invisibles, pseudos de l'équipe.
select t.compte('membre') as m \gset
select t.membre(:'m');
create function pg_temp.nommer(n text, x text default 'x') returns uuid language sql as $$
  select public.noter_v4(null, n, 'essai', null, true, 4, x, 'coloc', '{}') $$;
select t.refuse(format('select pg_temp.nommer(%L)', chr(c)), '%fiches_nom_check%', 'nom invisible refusé : U+' || to_hex(c))
from unnest(array[8203, 8206, 1564, 12644, 160, 10240, 173, 65279]) c;
select t.refuse(format('select pg_temp.nommer(%L)', 'A' || repeat(chr(789), 9)), 'texte_interdit', 'pile d''accents refusée');
select t.passe(format('select pg_temp.nommer(%L)', n), 'nom accepté : ' || n)
from unnest(array['Zoé', 'O''Brien-Nguyễn', 'محمد', '李', 'E' || chr(769) || 'lodie', 'Alex 🙂']) n;
select t.refuse($$select pg_temp.nommer('Al', repeat('12 a ', 1000000))$$, '%avis_texte_check%', 'texte de 5 Mo refusé');
select t.vaut($$select clock_timestamp() - now() < interval '3 seconds'$$, 'true', 'sans l''analyser');
select t.passe(format('select pg_temp.nommer(''Al'', %L)', 'bon ' || chr(8238) || 'coloc' || chr(8236) || ' ' || chr(10) || 'oui'), 'avis avec caractères de direction');
select t.vaut($$select texte from public.avis limit 1$$, 'bon coloc ' || chr(10) || 'oui', 'ils sont ôtés, le reste ne bouge pas');
select t.base();
select t.refuse(format('select t.compte(%L)', p), 'pseudo_reserve', 'pseudo réservé : ' || p)
from unnest(array['Avise', 'av1se', 'Admin', '4dmin_2', 'moderation', 'Mod.erateur', 'support_avise', 'EquipeAvise', 'avise.officiel']) p;
select t.passe(format('select t.compte(%L)', p), 'pseudo libre : ' || p)
from unnest(array['badminton', 'moderato', 'avisee', 'supporter', 'ravise']) p;
