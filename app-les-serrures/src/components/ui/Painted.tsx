import { useState, type ReactNode } from 'react';
import {
  Image,
  PixelRatio,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { haptic } from '@/services/haptics';
import { playSound } from '@/services/sound';
import { colors, fonts, palette } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

/**
 * Boutons peints (prototypes de Stéphane, 20/12) : plaque d'émail turquoise, plaque sombre,
 * touche de pierre sertie, médaillon de bronze, cartouche. Chaque pièce a ses 3 états peints
 * (repos, enfoncé, désactivé) ; textes et icônes sont ajoutés par le code.
 */
type State = 'repos' | 'enfonce' | 'off';
type Img = { src: ImageSourcePropType; w: number; h: number };
const set = (repos: number, enfonce: number, off: number, w: number, h: number): Record<State, Img> => ({
  repos: { src: repos, w, h },
  enfonce: { src: enfonce, w, h },
  off: { src: off, w, h },
});

const ART = {
  email: set(
    require('@/assets/images/boutons/plaque-email-repos.webp'),
    require('@/assets/images/boutons/plaque-email-enfonce.webp'),
    require('@/assets/images/boutons/plaque-email-off.webp'),
    993,
    218,
  ),
  court: set(
    require('@/assets/images/boutons/plaque-court-repos.webp'),
    require('@/assets/images/boutons/plaque-court-enfonce.webp'),
    require('@/assets/images/boutons/plaque-court-off.webp'),
    671,
    202,
  ),
  sombre: set(
    require('@/assets/images/boutons/plaque-sombre-repos.webp'),
    require('@/assets/images/boutons/plaque-sombre-enfonce.webp'),
    require('@/assets/images/boutons/plaque-sombre-off.webp'),
    673,
    192,
  ),
  touche: set(
    require('@/assets/images/boutons/touche-repos.webp'),
    require('@/assets/images/boutons/touche-enfonce.webp'),
    require('@/assets/images/boutons/touche-off.webp'),
    348,
    240,
  ),
  medaillon: set(
    require('@/assets/images/boutons/medaillon-repos.webp'),
    require('@/assets/images/boutons/medaillon-enfonce.webp'),
    require('@/assets/images/boutons/medaillon-off.webp'),
    198,
    200,
  ),
};
const CARTOUCHE: Img = { src: require('@/assets/images/boutons/cartouche.webp'), w: 1381, h: 180 };
const CADRE_CLE: Img = { src: require('@/assets/images/boutons/cadre-cle.webp'), w: 756, h: 300 };
const PASTILLE: Img = { src: require('@/assets/images/boutons/pastille-etoiles.webp'), w: 1159, h: 150 };
export const EMBLEMS = {
  daily: { src: require('@/assets/images/boutons/embleme-porte-du-jour.webp'), w: 162, h: 200 },
  worlds: { src: require('@/assets/images/boutons/embleme-mondes.webp'), w: 270, h: 200 },
  journal: { src: require('@/assets/images/boutons/embleme-carnet.webp'), w: 191, h: 200 },
} as const;

/**
 * Image étirée en largeur sans déformer ses bouts : bout gauche, milieu étiré, bout droit.
 * cap = largeur de chaque bout, en fraction de la largeur naturelle (à la hauteur voulue).
 */
export function Slice3({ img, width, height, cap }: { img: Img; width: number; height: number; cap: number }) {
  const natural = (img.w * height) / img.h;
  // bouts arrondis au pixel près, pour qu'aucune ligne ne sépare les morceaux
  const c = PixelRatio.roundToNearestPixel(Math.min(width / 2, natural * cap));
  const mid = Math.max(0, width - c * 2);
  // le milieu montre seulement la bande centrale de l'image [c, natural - c], étirée sur mid :
  // aux deux raccords, le pixel affiché est exactement celui du bout voisin.
  const k = mid / Math.max(1, natural - c * 2);
  const full = { width: natural, height };
  const seam = 0.5; // léger recouvrement contre les fentes d'arrondi
  return (
    <View style={{ width, height }} pointerEvents="none">
      <View style={{ position: 'absolute', left: c - seam, width: mid + seam * 2, height, overflow: 'hidden' }}>
        <Image
          source={img.src}
          style={{ position: 'absolute', left: -c * k + seam, width: natural * k, height }}
          resizeMode="stretch"
        />
      </View>
      <View style={{ position: 'absolute', left: 0, width: c, height, overflow: 'hidden' }}>
        <Image source={img.src} style={full} resizeMode="stretch" />
      </View>
      <View style={{ position: 'absolute', right: 0, width: c, height, overflow: 'hidden' }}>
        <Image source={img.src} style={[full, { position: 'absolute', right: 0 }]} resizeMode="stretch" />
      </View>
    </View>
  );
}

function useWidth(initial = 0) {
  const [w, setW] = useState(initial);
  return [w, (e: { nativeEvent: { layout: { width: number } } }) => setW(e.nativeEvent.layout.width)] as const;
}

interface PressProps {
  onPress: () => void;
  disabled?: boolean;
  label: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

function press(onPress: () => void) {
  return () => {
    haptic('tap');
    playSound('tap');
    onPress();
  };
}

/** Plaque étirable : émail turquoise (action principale) ou sombre (secondaire). */
export function PlateButton({
  tone,
  height,
  icon,
  iconAfter,
  text,
  big,
  onPress,
  disabled,
  label,
  testID,
  style,
}: PressProps & {
  tone: 'email' | 'court' | 'sombre';
  height: number;
  icon?: IconName;
  iconAfter?: boolean;
  text: string;
  big?: boolean;
}) {
  const [w, onLayout] = useWidth();
  const ink = tone === 'sombre' ? 'title' : 'text';
  return (
    <Pressable
      onPress={press(onPress)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      hitSlop={4}
      onLayout={onLayout}
      style={[{ height }, style]}>
      {({ pressed }) => {
        const st: State = disabled ? 'off' : pressed ? 'enfonce' : 'repos';
        return (
          <>
            {w > 0 ? (
              <View style={[StyleSheet.absoluteFill, !disabled && styles.drop]}>
                <Slice3 img={ART[tone][st]} width={w} height={height} cap={tone === 'sombre' ? 0.24 : 0.3} />
              </View>
            ) : null}
            <View style={[styles.content, { transform: [{ translateY: pressed ? 1.5 : 0 }] }, disabled && styles.dim]}>
              {icon && !iconAfter ? <Icon name={icon} size={big ? 24 : 18} color={ink} /> : null}
              <AppText
                variant="button"
                color={ink}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.engraved, big ? styles.big : styles.small]}>
                {text}
              </AppText>
              {icon && iconAfter ? <Icon name={icon} size={big ? 24 : 18} color={ink} /> : null}
            </View>
          </>
        );
      }}
    </Pressable>
  );
}

/** Touche de pierre sertie de bronze (croix de direction). */
export function StoneKey({
  icon,
  width,
  height,
  onPress,
  disabled,
  label,
  testID,
  style,
}: PressProps & { icon: IconName; width: number; height: number }) {
  return (
    <Pressable
      onPress={press(onPress)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      hitSlop={4}
      style={[{ width, height }, style]}>
      {({ pressed }) => (
        <>
          <Image
            source={ART.touche[disabled ? 'off' : pressed ? 'enfonce' : 'repos'].src}
            style={[StyleSheet.absoluteFill, { width, height }]}
            resizeMode="stretch"
          />
          <View style={[styles.content, { transform: [{ translateY: pressed ? 1.5 : 0 }] }]}>
            <Icon name={icon} size={22} color="title" />
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Médaillon rond de bronze (retour, son, réglages). */
export function Medallion({
  icon,
  size,
  onPress,
  disabled,
  label,
  testID,
  style,
}: PressProps & { icon: IconName; size: number }) {
  return (
    <Pressable
      onPress={press(onPress)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      hitSlop={6}
      style={[{ width: size, height: size }, style]}>
      {({ pressed }) => (
        <>
          <Image
            source={ART.medaillon[disabled ? 'off' : pressed ? 'enfonce' : 'repos'].src}
            style={[StyleSheet.absoluteFill, { width: size, height: size }]}
            resizeMode="stretch"
          />
          <View style={[styles.content, { transform: [{ translateY: pressed ? 1 : 0 }] }]}>
            <Icon name={icon} size={Math.round(size * 0.4)} color="title" />
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Cartouche de bronze (barre de titre, barre de message). */
export function Cartouche({
  height,
  children,
  style,
}: {
  height: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[{ minHeight: height, justifyContent: 'center' }, style]}>
      {box.w > 0 ? (
        <View style={StyleSheet.absoluteFill}>
          <Slice3 img={CARTOUCHE} width={box.w} height={Math.max(height, box.h)} cap={0.08} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Cadre peint de la carte « Clé trouvée » : bouts arrondis gardés, hauteur suivant le texte. */
export function KeyFrame({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[styles.keyFrame, style]}>
      {box.w > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Slice3 img={CADRE_CLE} width={box.w} height={box.h} cap={0.24} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Pastille de bronze du compteur d'étoiles (accueil). */
export function StarPlate({ height, children, style }: { height: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [w, setW] = useState(0);
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ height, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, styles.starPlate, style]}>
      {w > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Slice3 img={PASTILLE} width={w} height={height} cap={0.06} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  keyFrame: { paddingHorizontal: 54, paddingVertical: 26, gap: 6 },
  starPlate: { paddingHorizontal: 18, gap: 6, minWidth: 84 },
  content: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  drop: {
    shadowColor: palette.black,
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  dim: { opacity: 0.45 },
  engraved: {
    fontFamily: fonts.title,
    textShadowColor: colors.shadow,
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1.5 },
  },
  big: { fontSize: 24, lineHeight: 30 },
  small: { fontSize: 17, lineHeight: 22 },
});
