import '@/i18n';
import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
  useFonts,
} from '@expo-google-fonts/cormorant-garamond';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { preparerDemarrage, policesPretes } from '@/services/demarrage';
import { colors } from '@/theme';

preparerDemarrage();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
  });
  const ready = loaded || !!error;
  useEffect(() => {
    if (ready) policesPretes();
  }, [ready]);
  if (!ready) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.nuit }, animation: 'fade' }}
      >
        {/* Sur l'écran de jeu, glisser le doigt sert aux anneaux : pas de geste « retour » d'iOS
            (sinon l'écran entier suit le doigt vers la droite). Le bouton ← reste là pour revenir. */}
        <Stack.Screen name="porte/[id]" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
      </Stack>
    </>
  );
}
