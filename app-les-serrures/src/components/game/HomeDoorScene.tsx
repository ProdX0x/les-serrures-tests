import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  Image,
  LinearGradient,
  Mask,
  RadialGradient,
  Rect,
  useImage,
  vec,
} from '@shopify/react-native-skia';
import { memo, useEffect } from 'react';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import calage from '@/data/accueil-calage.json';
import { colors, palette } from '@/theme';

interface Props {
  width: number;
  height: number;
  /** Une entrée par serrure : allumée ou non. */
  locks: boolean[];
}

/**
 * Accueil illustré : la scène peinte (mur, arche, porte, marches), puis les lanternes et le lierre
 * détourés, et par-dessus ce que le code anime (lueur des lanternes, trois anneaux).
 * Toutes les positions viennent de src/data/accueil-calage.json, en pixels de la scène.
 */
function HomeDoorSceneImpl({ width, height, locks }: Props) {
  const scene = useImage(require('@/assets/images/accueil/scene.webp'));
  const lantern = useImage(require('@/assets/images/accueil/lanterne.webp'));
  const ivy = useImage(require('@/assets/images/accueil/lierre.webp'));
  const reduce = useReducedMotion();
  const flicker = useSharedValue(0.5);
  useEffect(() => {
    if (reduce) return;
    flicker.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduce, flicker]);
  const glowOp = useDerivedValue(() => 0.55 + flicker.value * 0.3);

  if (!scene || !lantern || !ivy) return null;

  // Échelle : toute la zone utile (porte, piliers, lanternes, marches) doit tenir dans le cadre.
  const v = calage.visible;
  const s = Math.min(width / (v.x1 - v.x0), height / (v.y1 - v.y0));
  const sw = calage.scene.w * s;
  const ox = (width - sw) / 2;
  const oy = (height - (v.y1 - v.y0) * s) / 2 - v.y0 * s;

  const lw = calage.lantern.w * calage.lantern.scale;
  const lh = calage.lantern.h * calage.lantern.scale;

  return (
    <Canvas style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* fondu en haut et en bas du cadre, pour que la scène se fonde dans le fond de l'écran */}
      <Mask
        mode="alpha"
        mask={
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, height)}
              colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
              positions={[0, 0.16, 0.93, 1]}
            />
          </Rect>
        }>
        <Group transform={[{ translateX: ox }, { translateY: oy }, { scale: s }]}>
          {/* scène peinte, fondue sur les bords dans le fond de l'écran */}
          <Mask
            mode="alpha"
            mask={
              <Group>
                <Rect x={0} y={0} width={calage.scene.w} height={calage.scene.h}>
                  <LinearGradient
                    start={vec(0, 0)}
                    end={vec(calage.scene.w, 0)}
                    colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
                    positions={[0, 0.05, 0.95, 1]}
                  />
                </Rect>
              </Group>
            }>
            <Mask
              mode="alpha"
              mask={
                <Rect x={0} y={0} width={calage.scene.w} height={calage.scene.h}>
                  <LinearGradient
                    start={vec(0, 0)}
                    end={vec(0, calage.scene.h)}
                    colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
                    positions={[0, 0.06, 0.92, 1]}
                  />
                </Rect>
              }>
              <Image image={scene} x={0} y={0} width={calage.scene.w} height={calage.scene.h} fit="fill" />
            </Mask>
          </Mask>

          {/* lierre */}
          {calage.ivies.map((p, i) => {
            const w = calage.ivy.w * p.s;
            const h = calage.ivy.h * p.s;
            return (
              <Group key={`ivy${i}`} transform={p.flip ? [{ translateX: p.x * 2 + w }, { scaleX: -1 }] : []}>
                <Image image={ivy} x={p.x} y={p.y} width={w} height={h} fit="fill" />
              </Group>
            );
          })}

          {/* lanternes */}
          {calage.lanterns.map((p, i) => (
            <Group key={`lan${i}`} transform={p.flip ? [{ translateX: p.x * 2 + lw }, { scaleX: -1 }] : []}>
              <Image image={lantern} x={p.x} y={p.y} width={lw} height={lh} fit="fill" />
            </Group>
          ))}

          {/* lueur vivante des lanternes (s'ajoute à la lumière peinte) */}
          <Group opacity={glowOp} blendMode="plus">
            {calage.lanterns.map((p, i) => (
              <Circle key={`glow${i}`} cx={p.gx} cy={p.gy} r={calage.glowR}>
                <RadialGradient c={vec(p.gx, p.gy)} r={calage.glowR} colors={[colors.goldHalo, colors.transparent]} />
              </Circle>
            ))}
          </Group>

          {/* les trois serrures-anneaux sur la jointure */}
          {locks.map((on, i) => {
            const cy = calage.rings.y[i] ?? calage.rings.y[calage.rings.y.length - 1];
            const r = calage.rings.r;
            const cx = calage.rings.x;
            return (
              <Group key={`ring${i}`}>
                <Circle cx={cx} cy={cy + 3} r={r} color={colors.shadow} style="stroke" strokeWidth={r * 0.3}>
                  <BlurMask blur={4} style="normal" />
                </Circle>
                {on ? (
                  <Group blendMode="plus">
                    <Circle cx={cx} cy={cy} r={r} color={colors.goldHalo} style="stroke" strokeWidth={r * 0.8}>
                      <BlurMask blur={r * 0.55} style="normal" />
                    </Circle>
                    <Circle cx={cx} cy={cy} r={r} color={colors.goldHaloStrong} style="stroke" strokeWidth={r * 0.32}>
                      <BlurMask blur={r * 0.18} style="normal" />
                    </Circle>
                  </Group>
                ) : null}
                <Circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  color={on ? palette.gold300 : palette.bronze700}
                  style="stroke"
                  strokeWidth={r * 0.16}
                />
                {on ? (
                  <Circle cx={cx} cy={cy} r={r} color={palette.gold100} style="stroke" strokeWidth={r * 0.06} />
                ) : null}
              </Group>
            );
          })}
        </Group>
      </Mask>
    </Canvas>
  );
}

export const HomeDoorScene = memo(HomeDoorSceneImpl);
