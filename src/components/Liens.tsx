import { router } from 'expo-router';
import { CONTACT } from '@/lib/textes';
import { Groupe, Ligne } from './ui';

// Les pages d'explication et les textes juridiques, au même endroit dans Moi (sans compte) et dans Réglages.
// `retrait` : sans compte, la voie pour faire retirer une fiche.
export const APropos = ({ retrait }: { retrait?: boolean }) => (
  <Groupe>
    {retrait && <Ligne titre="Une fiche parle de moi" detail="La faire corriger ou retirer, sans compte." onPress={() => router.push('/retrait')} />}
    <Ligne titre="Comment ça marche" onPress={() => router.push('/bienvenue')} />
    <Ligne titre="Charte de la communauté" onPress={() => router.push('/charte')} />
    <Ligne titre="Confidentialité et mentions légales" onPress={() => router.push('/legal')} />
    <Ligne titre="Conditions d'utilisation" onPress={() => router.push('/conditions')} />
    {!CONTACT.startsWith('[') && <Ligne titre="Nous écrire" detail={CONTACT} />}
  </Groupe>
);
