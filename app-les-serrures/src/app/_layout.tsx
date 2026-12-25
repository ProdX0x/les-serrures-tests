import '@/i18n';
import { Cinzel_600SemiBold, Cinzel_700Bold, useFonts } from '@expo-google-fonts/cinzel';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Backdrop } from '@/components/ui/Backdrop';
import { AppText } from '@/components/ui/AppText';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors, spacing, useIsTablet } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ Cinzel_700Bold, Cinzel_600SemiBold });
  const ready = loaded || !!error; // sans la police, on garde la police système : jamais d'écran bloqué
  // iPad : le carnet s'ouvre en grande feuille (pageSheet), le petit volet était trop étroit
  const wideSheet = useIsTablet() && Platform.OS === 'ios';

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="play/[id]" options={{ animation: 'fade', gestureEnabled: true }} />
        <Stack.Screen name="worlds" options={{ animation: 'default' }} />
        <Stack.Screen name="journal" options={{ animation: 'default' }} />
        <Stack.Screen
          name="memories"
          options={{
            presentation: wideSheet ? 'pageSheet' : 'formSheet',
            sheetAllowedDetents: [0.75, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: colors.surface },
          }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}

/** Écran d'erreur rassurant : jamais de message technique. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.error}>
      <Backdrop />
      <AppText variant="title" color="title" align="center">
        {t('error.title')}
      </AppText>
      <AppText align="center" color="textMuted">
        {t('error.body')}
      </AppText>
      <PrimaryButton label={t('error.retry')} onPress={() => void retry()} size="medium" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, padding: spacing.xxl },
});
