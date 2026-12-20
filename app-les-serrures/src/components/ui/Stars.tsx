import { Image, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';

const FULL = require('@/assets/images/plateau/etoile.webp');
const EMPTY = require('@/assets/images/plateau/etoile-vide.webp');
const OUTLINE = require('@/assets/images/plateau/etoile-contour.webp');

/** Une étoile peinte, proportions de l'image source (192 × 182). « Contour » : encore à gagner. */
export function StarImage({ on, size, outline }: { on: boolean; size: number; outline?: boolean }) {
  const src = on ? (outline ? OUTLINE : FULL) : EMPTY;
  return <Image source={src} style={{ width: size, height: size * (182 / 192) }} resizeMode="contain" />;
}

/**
 * Trois étoiles. Pendant la partie (potential), celles encore à gagner sont vides au contour doré
 * et celles déjà perdues sont éteintes ; elles ne se remplissent qu'à la victoire.
 */
export function Stars({ count, size = 20, potential }: { count: number; size?: number; potential?: boolean }) {
  return (
    <View style={styles.row} accessible={false}>
      {[0, 1, 2].map((i) => (
        <StarImage key={i} on={i < count} size={size} outline={potential} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' } });
