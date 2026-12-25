import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LevelData } from '@/domain/engine';
import { AppText } from '@/components/ui/AppText';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { KeyFrame, PlateButton } from '@/components/ui/Painted';
import { StarImage } from '@/components/ui/Stars';
import { Title } from '@/components/ui/Title';
import { colors, fonts, motion, spacing, touch, column } from '@/theme';
import { WinDoorScene } from './WinDoorScene';

interface Props {
  level: LevelData;
  steps: number;
  stars: 1 | 2 | 3;
  record: 'new' | 'equal' | 'none';
  revealedKey: number | null;
  total: number;
  onNext: (() => void) | null;
  onAgain: () => void;
  onHome: () => void;
}

/** Cérémonie d'ouverture : les battants s'ouvrent, la lumière entre, les étoiles tombent. */
export function WinOverlay({ level, steps, stars, record, revealedKey, total, onNext, onAgain, onHome }: Props) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const open = useSharedValue(reduce ? 1 : 0);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (reduce) return;
    open.value = withDelay(250, withTiming(1, { duration: motion.ceremony + 600, easing: Easing.inOut(Easing.cubic) }));
  }, [reduce, open]);

  const recordText =
    record === 'equal'
      ? t('win.recordEqual')
      : record === 'new'
        ? t('win.recordNew')
        : t('win.recordHint', { min: level.min });
  const delay = (ms: number) => (reduce ? 0 : ms);
  // Marges du système lues par le hook : le composant SafeAreaView, mesuré pendant le fondu d'entrée,
  // renvoyait 0 sur Android (titre sous la barre d'état).
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      entering={reduce ? undefined : FadeIn.duration(motion.normal)}
      style={styles.root}
      accessibilityViewIsModal>
      <View style={[styles.safe, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Animated.View entering={reduce ? undefined : FadeInUp.delay(delay(300))}>
          <Title text={t('win.title')} lines={1} />
        </Animated.View>

        <View
          style={styles.door}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {size.w > 0 ? <WinDoorScene width={size.w} height={size.h} open={open} /> : null}
        </View>

        <View style={styles.bottom}>
          <View style={styles.stars} accessible accessibilityLabel={`${stars} / 3`}>
            {[0, 1, 2].map((i) => (
              <Animated.View key={i} entering={reduce ? undefined : ZoomIn.delay(delay(1500 + i * 180)).springify()}>
                <StarImage on={i < stars} size={i === 1 ? 64 : 54} />
              </Animated.View>
            ))}
          </View>
          <Animated.View entering={reduce ? undefined : FadeIn.delay(delay(1900))}>
            <AppText variant="heading" color="title" align="center">
              {t('win.steps', { count: steps })} · {recordText}
            </AppText>
          </Animated.View>

          {revealedKey ? (
            <Animated.View entering={reduce ? undefined : FadeInUp.delay(delay(2100))}>
              <KeyFrame>
                <View style={styles.keyHead}>
                  <Icon name="key" size={16} color="accent" />
                  <AppText variant="label" color="accent" style={styles.keyTitle}>
                    {t('win.keyFound')}
                  </AppText>
                </View>
                <AppText variant="label" color="title" align="center" style={styles.keyTitle}>
                  {t(`key.${revealedKey}.title`)}
                </AppText>
                <AppText variant="caption" color="text" align="center" style={styles.keyText}>
                  {t(`key.${revealedKey}.text`)}
                </AppText>
              </KeyFrame>
            </Animated.View>
          ) : null}

          <Animated.View entering={reduce ? undefined : FadeInUp.delay(delay(2000))} style={styles.buttons}>
            {onNext ? (
              <PrimaryButton label={t('win.next')} icon="next" iconAfter onPress={onNext} testID="next" />
            ) : (
              <PrimaryButton label={t('win.home')} icon="home" onPress={onHome} testID="home" />
            )}
            <View style={styles.row}>
              <SmallKey icon="restart" label={t('win.again')} onPress={onAgain} testID="again" />
              {onNext ? <SmallKey icon="home" label={t('win.home')} onPress={onHome} testID="home-win" /> : null}
            </View>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

function SmallKey({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <PlateButton
      tone="sombre"
      height={touch.comfortable - 4}
      icon={icon}
      text={label}
      label={label}
      onPress={onPress}
      testID={testID}
      style={styles.small}
    />
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.backgroundDeep },
  safe: { flex: 1, paddingHorizontal: spacing.xl, ...column },
  door: { flex: 1, marginHorizontal: -spacing.xl, minHeight: 160 },
  bottom: { gap: spacing.md, paddingBottom: spacing.md },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: spacing.md },
  keyHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  keyTitle: { fontFamily: fonts.title },
  // texte de la clé lisible : 15 pt (au lieu de 13) et crème plein au lieu de gris
  keyText: { fontSize: 15, lineHeight: 21 },
  buttons: { gap: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  small: { flex: 1, maxWidth: 170 },
});
