import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { CHARTE } from '@/lib/textes';

export default function Charte() {
  return (
    <Ecran titre="Charte de la communauté">
      <Markdown texte={CHARTE} />
    </Ecran>
  );
}
