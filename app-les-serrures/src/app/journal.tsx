import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoryBook } from '@/components/journal/MemoryBook';
import { Backdrop } from '@/components/ui/Backdrop';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, spacing, column } from '@/theme';

export default function Journal() {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t('memories.title')} />
        <MemoryBook />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: spacing.lg, ...column },
});
