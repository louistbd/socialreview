import { NativeTabs } from 'expo-router/native-tabs';
import { C, F } from '@/components/ui';
import { nbCourt, useNouveauxAvis } from '@/components/useNouveauxAvis';

// Téléphone : les onglets natifs (SDK 58). Le web a sa propre barre (_layout.web.tsx).
// Noter n'est pas un onglet (Apple HIG : une barre d'onglets navigue, elle n'agit pas) : c'est un bouton
// ambre sur l'accueil et sur chaque fiche, et un « + » en haut des écrans principaux.
export default function Onglets() {
  const nouveaux = useNouveauxAvis();
  return (
    <NativeTabs
      tintColor={C.texte} backgroundColor={C.barre} indicatorColor={C.haute} rippleColor={C.haute}
      iconColor={{ default: C.faible, selected: C.texte }}
      labelStyle={{ default: { color: C.faible, fontFamily: F.moyen }, selected: { color: C.texte, fontFamily: F.demi } }}
      badgeBackgroundColor={C.ambre} badgeTextColor={C.surAmbre}
      minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="top">
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} md="emoji_events" />
        <NativeTabs.Trigger.Label>Top</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="chercher">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Chercher</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="moi">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>Moi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={!nouveaux}>{nbCourt(nouveaux)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
