import { SymbolView } from 'expo-symbols';
import { Platform } from 'react-native';
import type { ComponentProps } from 'react';
import { colors } from '@/theme';

/** Icônes natives : SF Symbols sur iOS, Material Symbols sur Android. */
export const ICONS = {
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  back: { ios: 'chevron.backward', android: 'arrow_back', web: 'arrow_back' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' },
  hint: { ios: 'lightbulb.fill', android: 'lightbulb', web: 'lightbulb' },
  wait: { ios: 'hourglass', android: 'hourglass_empty', web: 'hourglass_empty' },
  restart: { ios: 'arrow.counterclockwise', android: 'restart_alt', web: 'restart_alt' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  key: { ios: 'key.fill', android: 'key', web: 'key' },
  book: { ios: 'book.closed.fill', android: 'menu_book', web: 'menu_book' },
  map: { ios: 'square.grid.3x3.fill', android: 'grid_view', web: 'grid_view' },
  sun: { ios: 'sun.max.fill', android: 'light_mode', web: 'light_mode' },
  flame: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  next: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  left: { ios: 'chevron.left', android: 'keyboard_arrow_left', web: 'keyboard_arrow_left' },
  right: { ios: 'chevron.right', android: 'keyboard_arrow_right', web: 'keyboard_arrow_right' },
  triUp: { ios: 'arrowtriangle.up.fill', android: 'arrow_drop_up', web: 'arrow_drop_up' },
  triDown: { ios: 'arrowtriangle.down.fill', android: 'arrow_drop_down', web: 'arrow_drop_down' },
  triLeft: { ios: 'arrowtriangle.left.fill', android: 'arrow_left', web: 'arrow_left' },
  triRight: { ios: 'arrowtriangle.right.fill', android: 'arrow_right', web: 'arrow_right' },
  speakerOn: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  speakerOff: { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' },
} as const satisfies Record<string, ComponentProps<typeof SymbolView>['name']>;

export type IconName = keyof typeof ICONS;

/**
 * Les triangles Material (arrow_drop_*, arrow_left/right) n'occupent qu'un tiers de leur boîte,
 * alors que les triangles SF Symbols la remplissent : on les agrandit sur Android pour garder le même poids visuel.
 */
const ANDROID_SCALE: Partial<Record<IconName, number>> = {
  triUp: 2.8,
  triDown: 2.8,
  triLeft: 2.8,
  triRight: 2.8,
};

export function Icon({
  name,
  size = 22,
  color = 'text',
}: {
  name: IconName;
  size?: number;
  color?: keyof typeof colors;
}) {
  const scale = Platform.OS === 'android' ? (ANDROID_SCALE[name] ?? 1) : 1;
  return <SymbolView name={ICONS[name]} size={size * scale} tintColor={colors[color]} />;
}
