import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

/** Titre doré avec filet et petit cadenas, comme sur la maquette. */
export function Title({
  text,
  variant = 'hero',
  lines = 2,
}: {
  text: string;
  variant?: 'hero' | 'title';
  lines?: number;
}) {
  return (
    <View style={styles.wrap} accessibilityRole="header">
      <AppText
        variant={variant}
        color="title"
        align="center"
        style={styles.glow}
        numberOfLines={lines}
        adjustsFontSizeToFit>
        {text}
      </AppText>
      <View style={styles.rule} accessible={false}>
        <View style={styles.line} />
        <Icon name="lock" size={14} color="accent" />
        <View style={styles.line} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xs },
  glow: { textShadowColor: colors.goldHalo, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { width: 64, height: 1.5, backgroundColor: colors.accent, opacity: 0.7 },
});
