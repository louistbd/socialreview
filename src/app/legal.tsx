import { Markdown } from '@/components/Markdown';
import { Ecran } from '@/components/ui';
import { MENTIONS } from '@/lib/textes';

export default function Legal() {
  return (
    <Ecran titre="Confidentialité et mentions légales">
      <Markdown texte={MENTIONS} />
    </Ecran>
  );
}
