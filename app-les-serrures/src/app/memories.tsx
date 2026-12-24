import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { MemoryBook } from '@/components/journal/MemoryBook';
import { AppText } from '@/components/ui/AppText';
import { column, fonts, spacing } from '@/theme';

/** Le carnet ouvert en volet depuis le plateau, sans quitter la partie. */
export default function Memories() {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <AppText variant="heading" color="title" accessibilityRole="header" style={styles.title}>
        {t('memories.title')}
      </AppText>
      <MemoryBook />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, ...column },
  title: { fontFamily: fonts.title, marginBottom: spacing.md },
});
