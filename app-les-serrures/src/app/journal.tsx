import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Backdrop } from '@/components/ui/Backdrop';
import { Icon } from '@/components/ui/Icon';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { WORLD_IDS } from '@/data';
import { useProgress } from '@/state/store';
import { colors, radii, spacing } from '@/theme';

export default function Journal() {
  const { t } = useTranslation();
  const progress = useProgress();
  const reduce = useReducedMotion();
  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t('journal.title')} />
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {progress.keys.length === 0 ? (
            <AppText color="textMuted" align="center" style={styles.empty}>
              {t('journal.empty')}
            </AppText>
          ) : null}
          {WORLD_IDS.map((w, i) => {
            const found = progress.keys.includes(w);
            return (
              <Animated.View
                key={w}
                entering={reduce ? undefined : FadeInDown.delay(i * 70)}
                style={[styles.card, found && styles.found]}>
                <View style={styles.head}>
                  <Icon name={found ? 'key' : 'lock'} size={18} color={found ? 'accent' : 'textFaint'} />
                  <AppText variant="heading" color={found ? 'title' : 'textFaint'} style={styles.flex}>
                    {found ? t(`key.${w}.title`) : t('journal.locked')}
                  </AppText>
                </View>
                {found ? <AppText color="textMuted">{t(`key.${w}.text`)}</AppText> : null}
                <AppText variant="caption" color="textFaint">
                  {t('worlds.world', { n: w })} · {t(`world.${w}.name`)}
                </AppText>
              </Animated.View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: spacing.lg },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  empty: { marginVertical: spacing.lg },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  found: { borderColor: colors.accent },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
});
