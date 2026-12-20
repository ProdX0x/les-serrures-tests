import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { WORLD_IDS } from '@/data';
import { useProgress } from '@/state/store';
import { colors, radii, spacing } from '@/theme';
import { RuleVignette } from './RuleVignette';

/**
 * Le carnet des souvenirs : pour chaque monde, ce que le joueur a compris en jouant
 * (la règle, rejouée en petite scène), puis la clé du livre trouvée en ouvrant la porte.
 * Une page reste voilée tant que la règle n'a pas été vécue : le carnet ne dévoile rien à l'avance.
 */
export function MemoryBook() {
  const { t } = useTranslation();
  const progress = useProgress();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const nothing = progress.rules.length === 0 && progress.keys.length === 0;
  return (
    <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      {nothing ? (
        <AppText color="textMuted" align="center" style={styles.empty}>
          {t('memories.empty')}
        </AppText>
      ) : null}
      {WORLD_IDS.map((w, i) => {
        const learned = progress.rules.includes(w);
        const found = progress.keys.includes(w);
        return (
          <Animated.View
            key={w}
            entering={reduce ? undefined : FadeInDown.delay(i * 70)}
            style={[styles.card, (learned || found) && styles.lit]}
            testID={`memory-${w}`}>
            <AppText variant="heading" color={learned || found ? 'title' : 'textFaint'}>
              {t('worlds.world', { n: w })} · {t(`world.${w}.name`)}
            </AppText>

            <View style={styles.section} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
              <AppText variant="caption" color={learned ? 'accent' : 'textFaint'}>
                {t('memories.learned')}
              </AppText>
              {learned ? (
                <>
                  {width > 0 ? <RuleVignette rule={w} width={width} /> : null}
                  <AppText color="text">{t(`rule.${w}`)}</AppText>
                </>
              ) : (
                <AppText color="textFaint">{t('memories.veiled')}</AppText>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.head}>
                <Icon name={found ? 'key' : 'lock'} size={16} color={found ? 'accent' : 'textFaint'} />
                <AppText variant="caption" color={found ? 'accent' : 'textFaint'}>
                  {t('memories.key')}
                </AppText>
              </View>
              <AppText color={found ? 'title' : 'textFaint'}>
                {found ? t(`key.${w}.title`) : t('journal.locked')}
              </AppText>
              {found ? <AppText color="textMuted">{t(`key.${w}.text`)}</AppText> : null}
            </View>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  empty: { marginVertical: spacing.lg },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.md,
  },
  lit: { borderColor: colors.accent },
  section: { gap: spacing.xs },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
