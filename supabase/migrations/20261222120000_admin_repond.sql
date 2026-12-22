-- La modération publie la réponse d'une personne qui ne peut pas récupérer sa fiche (sans Instagram), reçue par courriel
-- (docs/juridique/liste-publication.md, section B). Seulement sur une fiche non récupérée : dès qu'elle l'est, la
-- personne répond elle-même. Additive : la règle de la propriétaire ne change pas.
create policy "admin répond pour une fiche non récupérée" on public.reponses for all to authenticated
  using ((select private.is_admin()) and exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id is null))
  with check ((select private.is_admin()) and exists (
    select 1 from public.avis a join public.fiches f on f.id = a.fiche_id
    where a.id = avis_id and f.owner_id is null));
