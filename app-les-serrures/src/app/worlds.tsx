import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Backdrop } from '@/components/ui/Backdrop';
import { Icon } from '@/components/ui/Icon';
import { Pressy } from '@/components/ui/Pressy';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { LEVELS, WORLD_IDS } from '@/data';
import { isLevelOpen, isWorldOpen, levelsOfWorld } from '@/domain/progress';
import { useProgress } from '@/state/store';
import { colors, radii, spacing, touch, column } from '@/theme';

export default function Worlds() {
  const { t } = useTranslation();
  const progress = useProgress();
  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t('worlds.title')} />
        {/* le défilement ne sert qu'en secours (petit écran, texte agrandi) */}
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {WORLD_IDS.map((w) => {
            const open = isWorldOpen(LEVELS, progress, w);
            const ls = levelsOfWorld(LEVELS, w);
            const got = ls.reduce((a, l) => a + (progress.levels[l.id]?.stars ?? 0), 0);
            return (
              <View key={w} style={[styles.card, !open && styles.locked]}>
                <View style={styles.cardHead}>
                  <AppText variant="heading" color={open ? 'title' : 'textFaint'}>
                    {t('worlds.world', { n: w })} · {t(`world.${w}.name`)}
                  </AppText>
                  <View style={styles.count}>
                    <Icon name={open ? 'star' : 'lock'} size={14} color={open ? 'star' : 'textFaint'} />
                    <AppText variant="caption" color={open ? 'text' : 'textFaint'}>
                      {open ? t('worlds.stars', { got, max: ls.length * 3 }) : t('worlds.locked')}
                    </AppText>
                  </View>
                </View>
                {open ? (
                  <View style={styles.grid}>
                    {ls.map((l, i) => {
                      const lo = isLevelOpen(LEVELS, progress, l.id);
                      const st = progress.levels[l.id]?.stars ?? 0;
                      return (
                        <Pressy
                          key={l.id}
                          disabled={!lo}
                          onPress={() => router.push({ pathname: '/play/[id]', params: { id: l.id } })}
                          outerStyle={styles.levelOuter}
                          style={[styles.level, st > 0 && styles.levelDone]}
                          accessibilityRole="button"
                          accessibilityLabel={
                            lo ? t('worlds.levelStars', { n: i + 1, count: st }) : t('worlds.levelLocked', { n: i + 1 })
                          }
                          testID={`level-${l.id}`}>
                          {lo ? (
                            <AppText variant="bodyStrong" color={st > 0 ? 'title' : 'text'}>
                              {i + 1}
                            </AppText>
                          ) : (
                            <Icon name="lock" size={16} color="textFaint" />
                          )}
                          <View style={styles.mini}>
                            {[0, 1, 2].map((k) => (
                              <View key={k} style={[styles.dot, k < st && styles.dotOn]} />
                            ))}
                          </View>
                        </Pressy>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: spacing.lg, ...column },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
    gap: spacing.md,
  },
  locked: { opacity: 0.6 },
  cardHead: { gap: spacing.xs },
  count: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  levelOuter: { width: '14.5%', minWidth: touch.min, aspectRatio: 1 },
  level: {
    flex: 1,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  levelDone: { borderColor: colors.accent },
  mini: { flexDirection: 'row', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.starEmpty },
  dotOn: { backgroundColor: colors.star },
});
