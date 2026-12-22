import { router, Stack } from 'expo-router';
import { Ecran, Vide } from '@/components/ui';

// Une adresse qui n'existe pas (lien coupé, faute de frappe) : sans ce fichier, expo-router affiche une page en anglais.
export default function Introuvable() {
  return (
    <Ecran>
      <Stack.Screen options={{ title: 'Page introuvable' }} />
      <Vide icone="chercher" titre="Cette page n'existe pas" texte="Le lien est peut-être coupé ou mal recopié." action="Aller à l'accueil" onAction={() => router.replace('/')} />
    </Ecran>
  );
}
