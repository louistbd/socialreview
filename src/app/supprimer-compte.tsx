import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { CONTACT } from '@/lib/textes';

// Page publique, sans compte : l'URL de suppression de compte demandée par Google Play.
// Texte du pôle Juridique (docs/juridique/relecture-interface.md), à garder tel quel.
const TEXTE = `Dans l'appli Avisé ou sur le site, ouvre **Moi**, puis **Supprimer mon compte**, et confirme.

Ce qui est effacé tout de suite :
- ton compte, ton pseudo et ton adresse courriel ;
- tes avis, tes réponses, tes votes « Utile », tes blocages, tes signalements et tes contestations ;
- ta fiche, si tu l'avais récupérée : elle et ses avis sont effacés. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.

Ce qui reste :
- une fiche que tu as créée sur quelqu'un d'autre reste, sans tes avis ;
- si la modération avait retiré un de tes avis, sa copie est gardée 1 an dans une archive que seule l'administration peut lire, puis effacée ;
- si ton compte avait été expulsé, ton adresse courriel reste dans la liste qui empêche de se réinscrire.

Tu n'as plus accès à l'appli ? Écris à ${CONTACT} depuis l'adresse de ton compte, en demandant la suppression. On la fait et on te le confirme par courriel dans les 30 jours.`;

export default function SupprimerCompte() {
  return (
    <Ecran titre="Supprimer ton compte Avisé">
      <Markdown texte={TEXTE} />
    </Ecran>
  );
}
