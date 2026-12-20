import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { spacing, touch } from '@/theme';
import { RoundButton } from './RoundButton';
import { Title } from './Title';

export function ScreenHeader({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <RoundButton
        icon="back"
        label={t('play.back')}
        onPress={() => router.back()}
        size={touch.min + 4}
        testID="back"
      />
      <View style={styles.title}>
        <Title text={title} variant="title" />
      </View>
      <View style={{ width: touch.min + 4 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs, marginBottom: spacing.md },
  title: { flex: 1 },
});
