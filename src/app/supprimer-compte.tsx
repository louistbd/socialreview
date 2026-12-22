import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { SUPPRIMER_COMPTE } from '@/lib/textes';

// Page publique, sans compte : l'URL de suppression de compte demandée par Google Play.
export default function SupprimerCompte() {
  return (
    <Ecran titre="Supprimer ton compte Avisé">
      <Markdown texte={SUPPRIMER_COMPTE} />
    </Ecran>
  );
}
