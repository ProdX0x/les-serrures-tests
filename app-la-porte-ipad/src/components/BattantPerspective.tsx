import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { jeu } from '@/theme';

/**
 * Battant qui pivote sur son gond en vraie perspective, sans 3D native (la rotation 3D ne
 * s'affichait pas sur iPhone) : le battant est découpé en bandes verticales ; chaque bande est
 * placée et réduite comme le ferait une caméra, si bien que le bord libre rapetisse en s'éloignant.
 * Toutes les mesures sont en pixels du cadre 1024 x 1536, puis multipliées par k pour l'écran.
 */
export type Perspective = {
  /** Distance de l'œil à la porte, en pixels du cadre. */
  distance: number;
  /** Point de fuite (position de l'œil) [x, y] dans le cadre. */
  oeil: number[];
  /** Assombrissement maximal du battant de face quand il est ouvert à 90°. */
  ombre: number;
  /** Lueur chaude du couchant sur le bois quand il est ouvert à 90°. */
  chaleur: number;
  couleurChaleur: string;
};

type Props = {
  source: number;
  boite: number[];
  k: number;
  cote: 'g' | 'd';
  /** Angle d'ouverture en degrés, vers l'extérieur (le battant s'éloigne). */
  angle: SharedValue<number>;
  opacite: SharedValue<number>;
  p: Perspective;
  bandes: number;
};

function Bande({
  source,
  boite,
  k,
  cote,
  angle,
  p,
  i,
  n,
}: Omit<Props, 'opacite' | 'bandes'> & { i: number; n: number }) {
  const w = boite[2] - boite[0];
  const h = boite[3] - boite[1];
  const sw = w / n;
  // u = distance au gond, de ua à ub.
  const ua = i * sw;
  const ub = ua + sw;
  // Position de la bande dans l'image (le gond est à gauche pour le battant gauche).
  const srcX = cote === 'g' ? ua : w - ub;
  const gond = cote === 'g' ? boite[0] : boite[2];
  const sens = cote === 'g' ? 1 : -1;
  const srcCx = boite[0] + srcX + sw / 2;
  const srcCy = boite[1] + h / 2;

  // La bande déborde d'1 px de chaque côté pour qu'aucun jour n'apparaisse entre deux bandes.
  const deb = 1 / k;

  const st = useAnimatedStyle(() => {
    const a = (angle.value * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const proj = (u: number) => {
      const sc = p.distance / (p.distance + u * s);
      return { x: p.oeil[0] + (gond + sens * u * c - p.oeil[0]) * sc, sc };
    };
    const A = proj(ua);
    const B = proj(ub);
    const M = proj((ua + ub) / 2);
    const largeur = Math.abs(B.x - A.x);
    const centreX = (A.x + B.x) / 2;
    const centreY = p.oeil[1] + (srcCy - p.oeil[1]) * M.sc;
    return {
      transform: [
        { translateX: (centreX - srcCx) * k },
        { translateY: (centreY - srcCy) * k },
        { scaleX: largeur / sw },
        { scaleY: M.sc },
      ],
    };
  });
  const stOmbre = useAnimatedStyle(() => ({ opacity: p.ombre * Math.sin((angle.value * Math.PI) / 180) }));
  const stChaleur = useAnimatedStyle(() => ({ opacity: p.chaleur * Math.sin((angle.value * Math.PI) / 180) }));
  const teinte = (couleur: string, style: object) => (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image
        source={source}
        tintColor={couleur}
        style={{ position: 'absolute', left: -(srcX - deb) * k, top: 0, width: w * k, height: h * k }}
        contentFit="fill"
      />
    </Animated.View>
  );

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: (boite[0] + srcX - deb) * k,
          top: boite[1] * k,
          width: (sw + 2 * deb) * k,
          height: h * k,
          overflow: 'hidden',
        },
        st,
      ]}>
      <Image
        source={source}
        style={{ position: 'absolute', left: -(srcX - deb) * k, top: 0, width: w * k, height: h * k }}
        contentFit="fill"
      />
      {/* Ombre et lueur : la même image teintée, pour ne toucher que le bois (pas le vide de l'arc). */}
      {teinte(jeu.ombre, stOmbre)}
      {teinte(p.couleurChaleur, stChaleur)}
    </Animated.View>
  );
}

export function BattantPerspective({ opacite, bandes, ...props }: Props) {
  const st = useAnimatedStyle(() => ({ opacity: opacite.value }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, st]}>
      {Array.from({ length: bandes }, (_, i) => (
        <Bande key={i} {...props} i={i} n={bandes} />
      ))}
    </Animated.View>
  );
}
