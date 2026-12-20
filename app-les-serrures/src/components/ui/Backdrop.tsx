import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { palette } from '@/theme';

/** Fond nuit commun à tous les écrans (jamais d'écran blanc). */
export function Backdrop() {
  return (
    <LinearGradient
      colors={[palette.night900, palette.night700, palette.night800, palette.night900]}
      locations={[0, 0.35, 0.75, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
}
