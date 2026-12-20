import * as Haptics from 'expo-haptics';

let enabled = true;

export function setHapticsEnabled(on: boolean) {
  enabled = on;
}

export type HapticKind = 'step' | 'light' | 'link' | 'blocked' | 'hurt' | 'win' | 'tap' | 'dead';

/** Retour tactile léger. Le réglage système « Vibrations » est respecté par le téléphone lui-même. */
export function haptic(kind: HapticKind) {
  if (!enabled) return;
  const run = () => {
    switch (kind) {
      case 'step':
      case 'tap':
        return Haptics.selectionAsync();
      case 'light':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      case 'link':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      case 'blocked':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      case 'hurt':
        return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      case 'dead':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      case 'win':
        return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };
  run()?.catch(() => undefined);
}
