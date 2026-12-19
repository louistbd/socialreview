import { router } from 'expo-router';
import { Markdown } from '@/components/Markdown';
import { Ecran, Groupe, Ligne } from '@/components/ui';
import { MENTIONS } from '@/lib/textes';

export default function Legal() {
  return (
    <Ecran titre="Confidentialité et mentions légales">
      <Markdown texte={MENTIONS} />
      <Groupe>
        <Ligne titre="Supprimer ton compte" detail="Comment faire, et ce qui est effacé." onPress={() => router.push('/supprimer-compte')} />
      </Groupe>
    </Ecran>
  );
}
