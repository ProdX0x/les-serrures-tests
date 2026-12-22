import { MaterialSymbols_400Regular_Filled } from '@expo-google-fonts/material-symbols/400Regular_Filled';
import { SymbolView } from 'expo-symbols';

// Sur Android, la main pleine vient des Material Symbols « remplis ».
const PLEIN = { name: 'MaterialSymbols_400Regular_Filled', font: MaterialSymbols_400Regular_Filled };
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { colors, jeu } from '@/theme';

/**
 * Petite main qui montre le geste : le bout du doigt glisse le long de l'anneau,
 * dans le sens de rotation voulu (flèche à côté), puis recommence.
 * dir = -1 : sens horaire à l'écran ; dir = 1 : sens antihoraire (mêmes conventions que le jeu).
 */
export function MainGuide({
  cx,
  cy,
  r,
  dir,
  depart = 25,
}: {
  cx: number;
  cy: number;
  r: number;
  dir: 1 | -1;
  depart?: number; // angle de départ du doigt, en degrés (0 = à droite, 90 = en bas)
}) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: reduce ? 2600 : 2200, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cx, cy, r, dir, depart]);

  const sens = dir === -1 ? 1 : -1; // angle croissant = sens horaire à l'écran (y vers le bas)
  const balayage = 70;
  const TAILLE = 58;

  const doigt = useAnimatedStyle(() => {
    // 0-0.1 apparaît, 0.1-0.6 glisse, 0.6-0.72 reste, 0.72-0.85 disparaît, puis pause.
    const v = t.value;
    const p = reduce ? 0.5 : Math.min(1, Math.max(0, (v - 0.1) / 0.5));
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const a = ((depart + sens * balayage * e) * Math.PI) / 180;
    const op = v < 0.1 ? v / 0.1 : v < 0.72 ? 1 : v < 0.85 ? 1 - (v - 0.72) / 0.13 : 0;
    const appui = v > 0.08 && v < 0.75 ? 0.9 : 1;
    return {
      opacity: op,
      transform: [
        { translateX: cx + r * Math.cos(a) },
        { translateY: cy + r * Math.sin(a) },
        { scale: appui },
      ],
    };
  });

  // Flèche du sens de rotation, posée juste à l'extérieur de l'anneau, au milieu du balayage.
  // Si elle sortirait de l'écran (grand anneau), elle passe à l'intérieur de l'anneau.
  const am = ((depart + (sens * balayage) / 2) * Math.PI) / 180;
  const { width: W } = useWindowDimensions();
  const dehors = cx + (r + 46) * Math.cos(am);
  const rf = dehors > W - 24 || dehors < 24 ? r - 50 : r + 46;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.fleche,
          { left: cx + rf * Math.cos(am) - 20, top: cy + rf * Math.sin(am) - 20 },
        ]}>
        <SymbolView
          name={dir === -1 ? { ios: 'arrow.clockwise', android: 'rotate_right', web: 'rotate_right' } : { ios: 'arrow.counterclockwise', android: 'rotate_left', web: 'rotate_left' }}
          size={34}
          tintColor={jeu.lueur}
          fallback={<View style={styles.flecheWeb} />}
        />
      </View>
      <Animated.View style={[styles.porteur, doigt]}>
        {/* Point d'appui sous le bout du doigt */}
        <View style={styles.appui} />
        <View style={[styles.main, { width: TAILLE, height: TAILLE }]}>
          <SymbolView
            name={{ ios: 'hand.point.up.left.fill', android: 'pan_tool_alt', web: 'pan_tool_alt' }}
            weight={{ ios: 'regular', android: PLEIN }}
            size={TAILLE}
            tintColor={colors.ivoireClair}
            fallback={<View style={styles.mainWeb} />}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  porteur: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  appui: {
    position: 'absolute',
    left: -15,
    top: -15,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,246,232,0.35)',
    borderWidth: 2,
    borderColor: 'rgba(255,246,232,0.9)',
  },
  // Le bout de l'index du symbole est en haut à gauche : on le pose sur le point d'appui.
  main: {
    position: 'absolute',
    left: -14,
    top: -6,
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 2, height: 4 },
  },
  mainWeb: { width: 40, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,246,232,0.85)', marginLeft: 6 },
  fleche: { position: 'absolute', width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  flecheWeb: { width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: '#FFCF6E' },
});
