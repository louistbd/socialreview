import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Retours haptiques : seulement sur téléphone (sur le web, la vibration d'un ordinateur n'a pas de sens).
const natif = Platform.OS !== 'web';
const silence = () => {};

export const haptique = {
  choix: () => { if (natif) Haptics.selectionAsync().catch(silence); },
  leger: () => { if (natif) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(silence); },
  succes: () => { if (natif) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(silence); },
  erreur: () => { if (natif) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(silence); },
};
