import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Pressy } from '@/components/ui/Pressy';
import { openPrivacyPolicy } from '@/services/links';
import { resetProgress, updateSettings, useSettings, type Settings } from '@/state/store';
import { colors, column, palette, radii, spacing, touch } from '@/theme';

export default function SettingsSheet() {
  const { t } = useTranslation();
  const s = useSettings();
  const row = (key: keyof Settings, label: string, hint?: string) => (
    <View style={styles.row}>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={s[key]}
        onValueChange={(v) => updateSettings({ [key]: v })}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={palette.white}
        accessibilityLabel={label}
        testID={`switch-${key}`}
      />
    </View>
  );
  return (
    // volet à la hauteur de son contenu : plus de ligne coupée en bas (iPhone, iPad)
    <View style={[styles.sheet, styles.content]}>
      <AppText variant="title" color="title">
        {t('settings.title')}
      </AppText>
      <View style={styles.group}>
        {row('sound', t('settings.sound'), t('settings.soundHint'))}
        <View style={styles.sep} />
        {row('haptics', t('settings.haptics'))}
        <View style={styles.sep} />
        {row('dpad', t('settings.dpad'), t('settings.dpadHint'))}
      </View>
      <Pressy
        style={styles.action}
        accessibilityRole="button"
        onPress={() =>
          Alert.alert(t('settings.reset'), t('settings.resetConfirm'), [
            { text: t('settings.cancel'), style: 'cancel' },
            { text: t('settings.resetDo'), style: 'destructive', onPress: resetProgress },
          ])
        }>
        <AppText variant="bodyStrong" color="danger">
          {t('settings.reset')}
        </AppText>
      </Pressy>
      <Pressy
        style={styles.action}
        accessibilityRole="link"
        accessibilityHint={t('settings.privacyHint')}
        onPress={openPrivacyPolicy}
        testID="privacy">
        <AppText variant="bodyStrong" color="title">
          {t('settings.privacy')}
        </AppText>
      </Pressy>
      <AppText variant="caption" color="textMuted" align="center">
        {t('settings.about')}
      </AppText>
      <AppText variant="caption" color="textFaint" align="center">
        {t('settings.version', { v: Constants.expoConfig?.version ?? '1.0.0' })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: colors.surface },
  content: { padding: spacing.xl, gap: spacing.lg, ...column },
  group: { borderRadius: radii.lg, backgroundColor: colors.surfaceRaised, paddingHorizontal: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.comfortable + 8,
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  flex: { flex: 1 },
  action: {
    minHeight: touch.comfortable,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
