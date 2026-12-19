-- Arbitrage du Pilotage : bloquer ne doit pas permettre d'effacer ses mauvais avis. Quand la
-- propriétaire d'une fiche bloque quelqu'un, les avis de cette personne sont cachés pour elle seule
-- (politique de lecture des avis : private.mes_bloques()) et l'auteur ne peut plus écrire sur sa
-- fiche (private.avis_controle). Le masquage pour tous reste limité à 3 signaleurs ou compte expulsé.

drop trigger maj_masque_blocage on public.blocages;
drop function private.maj_masque_blocage();

create or replace function private.doit_masquer(p_avis_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(distinct s.reporter_id) >= 3 from public.signalements s
          where s.avis_id = a.id and s.statut = 'en_attente' and not s.conteste)
      or private.expulse(a.author_id)
  from public.avis a where a.id = p_avis_id
$$;

-- Les avis masqués par un blocage (migration 20261218140000) redeviennent visibles,
-- sauf s'ils remplissent l'une des deux autres règles.
update public.avis a set masque = private.doit_masquer(a.id)
from public.fiches f, public.blocages b
where f.id = a.fiche_id and b.bloqueur_id = f.owner_id and b.bloque_id = a.author_id and a.masque;
