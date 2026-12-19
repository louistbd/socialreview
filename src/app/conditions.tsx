import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { CONDITIONS } from '@/lib/textes';

export default function Conditions() {
  return (
    <Ecran titre="Conditions d’utilisation">
      <Markdown texte={CONDITIONS} />
    </Ecran>
  );
}
