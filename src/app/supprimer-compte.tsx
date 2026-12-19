import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { CONTACT } from '@/lib/textes';

// Page publique, sans compte : l'URL de suppression de compte demandée par Google Play.
// Les durées reprennent la section 9 des mentions légales (pôle Juridique).
const TEXTE = `Dans l'appli, ouvre **Moi**, puis **Supprimer mon compte**, et confirme.

Ce qui est effacé tout de suite :
- ton compte et ton pseudo ;
- tes avis, tes réponses, tes votes « Utile » et tes blocages.

Ce qui reste :
- une fiche que tu as créée sur quelqu'un reste, sans tes avis ;
- tes signalements et contestations sont gardés jusqu'à leur traitement.

Tu n'as plus accès à l'appli ? Écris à ${CONTACT} depuis l'adresse de ton compte, en demandant la suppression. On la fait et on te confirme par courriel.`;

export default function SupprimerCompte() {
  return (
    <Ecran titre="Supprimer ton compte">
      <Markdown texte={TEXTE} />
    </Ecran>
  );
}
