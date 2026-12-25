import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeDoorScene } from '@/components/game/HomeDoorScene';
import { AppText } from '@/components/ui/AppText';
import { Backdrop } from '@/components/ui/Backdrop';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EMBLEMS, StarPlate } from '@/components/ui/Painted';
import { Pressy } from '@/components/ui/Pressy';
import { RoundButton } from '@/components/ui/RoundButton';
import { Title } from '@/components/ui/Title';
import { LEVELS, WORLD_IDS } from '@/data';
import { currentStreak, localDateString, nextLevelId } from '@/domain/progress';
import { playSound } from '@/services/sound';
import { useProgress } from '@/state/store';
import { colors, fonts, spacing, touch, column } from '@/theme';

export default function Home() {
  const { t } = useTranslation();
  const progress = useProgress();
  const reduce = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [lit, setLit] = useState(reduce ? 3 : 0);

  // Les trois serrures s'allument une à une à l'arrivée.
  useEffect(() => {
    if (reduce) return;
    const timers = [400, 750, 1100].map((ms, i) =>
      setTimeout(() => {
        setLit(i + 1);
        playSound('light');
      }, ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  const started = Object.keys(progress.levels).length > 0;
  const today = localDateString(new Date());
  const dailyDone = progress.daily.done.includes(today);
  const streak = currentStreak(progress, today);
  const opened = LEVELS.filter((l) => (progress.levels[l.id]?.stars ?? 0) > 0).length;
  const locks = useMemo(() => [0, 1, 2].map((i) => i < lit), [lit]);

  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <StarPlate height={touch.min - 4} style={styles.starsChip}>
            <View
              style={styles.starsInner}
              accessible
              accessibilityLabel={t('home.opened', { count: opened, total: LEVELS.length })}
              testID="opened">
              <Icon name="key" size={16} color="star" />
              <AppText variant="label" color="title" style={styles.starsText}>
                {opened} / {LEVELS.length}
              </AppText>
            </View>
          </StarPlate>
          <RoundButton
            icon="settings"
            label={t('home.settings')}
            onPress={() => router.push('/settings')}
            size={touch.min + 4}
            testID="settings"
          />
        </View>

        <Title text={t('app.name')} />

        <View
          style={styles.door}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {size.w > 0 ? <HomeDoorScene width={size.w} height={size.h} locks={locks} /> : null}
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label={started ? t('home.continue') : t('home.play')}
            icon="play"
            onPress={() => router.push({ pathname: '/play/[id]', params: { id: nextLevelId(LEVELS, progress) } })}
            testID="play"
          />
          <AppText variant="label" color="title" align="center">
            {t('home.summary', { worlds: WORLD_IDS.length, levels: LEVELS.length })}
          </AppText>
          <View style={styles.row}>
            <Chip
              emblem="daily"
              label={dailyDone ? t('home.dailyDone') : t('home.daily')}
              sub={streak > 0 ? t('home.streak', { count: streak }) : undefined}
              onPress={() => router.push({ pathname: '/play/[id]', params: { id: `daily-${today}` } })}
              testID="daily"
            />
            <Chip emblem="worlds" label={t('home.worlds')} onPress={() => router.push('/worlds')} testID="worlds" />
            <Chip emblem="journal" label={t('home.journal')} onPress={() => router.push('/journal')} testID="journal" />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Chip({
  emblem,
  label,
  sub,
  onPress,
  testID,
}: {
  emblem: keyof typeof EMBLEMS;
  label: string;
  sub?: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <View style={styles.flex}>
      <Pressy
        onPress={onPress}
        outerStyle={styles.grow}
        style={styles.chip}
        accessibilityRole="button"
        accessibilityLabel={sub ? `${label}, ${sub}` : label}
        testID={testID}>
        <Image
          source={EMBLEMS[emblem].src}
          style={{ height: 52, width: (52 * EMBLEMS[emblem].w) / EMBLEMS[emblem].h }}
          resizeMode="contain"
        />
        <AppText
          variant="caption"
          color="title"
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={styles.chipText}>
          {label}
        </AppText>
        {sub ? (
          <AppText variant="caption" color="accent" align="center" numberOfLines={1}>
            {sub}
          </AppText>
        ) : null}
      </Pressy>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: spacing.xl, ...column },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xs },
  starsChip: { alignSelf: 'center' },
  starsInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  starsText: { fontFamily: fonts.title },
  door: { flex: 1, marginHorizontal: -spacing.xl, minHeight: 200 },
  actions: { gap: spacing.md, paddingBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1, flexBasis: 0, minWidth: 0 },
  grow: { flexGrow: 1 },
  chipText: { fontFamily: fonts.titleRegular, fontSize: 15, lineHeight: 19 },
  chip: {
    flex: 1,
    minHeight: touch.comfortable + 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    gap: 2,
  },
});
