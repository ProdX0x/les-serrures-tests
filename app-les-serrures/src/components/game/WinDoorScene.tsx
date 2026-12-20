import {
  Canvas,
  Circle,
  Group,
  Image,
  LinearGradient,
  Mask,
  Oval,
  RadialGradient,
  Rect,
  useImage,
  vec,
  type SkImage,
} from '@shopify/react-native-skia';
import { memo, useEffect } from 'react';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import accueil from '@/data/accueil-calage.json';
import calage from '@/data/victoire-calage.json';
import { colors, palette } from '@/theme';

interface Props {
  width: number;
  height: number;
  /** Progression de l'ouverture, 0 (fermée) → 1 (grande ouverte). */
  open: SharedValue<number>;
}

type BattantKey = keyof typeof calage.battants;

/** Rampe 0 → 1 entre a et b (worklet). */
function ramp(p: number, a: number, b: number) {
  'worklet';
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// poussière lumineuse dans l'ouverture (positions fixes, en pixels de la scène)
const MOTES = Array.from({ length: 16 }, (_, i) => ({
  x: calage.ouverture.x + (((i * 97) % 21) - 10) * (calage.ouverture.rx / 11),
  y: calage.ouverture.y + (((i * 53) % 17) - 8) * (calage.ouverture.ry / 9),
  r: 1.6 + (i % 3) * 0.9,
  speed: 0.6 + (i % 5) * 0.18,
}));

/**
 * Scène peinte de la victoire : la scène d'accueil (porte fermée) se fond dans l'arche ouverte (V2),
 * les battants détourés passent de fermés à entrouverts (V1) puis grands ouverts (V3), la lumière monte.
 * Même repère et même cadrage que l'accueil : la porte reste exactement au même endroit.
 */
function WinDoorSceneImpl({ width, height, open }: Props) {
  const home = useImage(require('@/assets/images/accueil/scene.webp'));
  const fond = useImage(require('@/assets/images/victoire/fond-ouvert.webp'));
  const fermes = useImage(require('@/assets/images/victoire/battants-fermes.webp'));
  const entrouverts = useImage(require('@/assets/images/victoire/battants-ouverts.webp'));
  const grands = useImage(require('@/assets/images/victoire/battants-mi.webp'));
  const lantern = useImage(require('@/assets/images/accueil/lanterne.webp'));
  const ivy = useImage(require('@/assets/images/accueil/lierre.webp'));
  const reduce = useReducedMotion();
  const time = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    time.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false);
  }, [reduce, time]);

  const homeOp = useDerivedValue(() => 1 - ramp(open.value, 0.15, 0.4));
  const fondOp = useDerivedValue(() => ramp(open.value, 0.1, 0.35));
  const fermesOp = useDerivedValue(() => 1 - ramp(open.value, 0.15, 0.4));
  const v1Op = useDerivedValue(() => ramp(open.value, 0.15, 0.4) * (1 - ramp(open.value, 0.55, 0.8)));
  const v3Op = useDerivedValue(() => ramp(open.value, 0.55, 0.8));
  const lightOp = useDerivedValue(() => ramp(open.value, 0.2, 1) * (0.42 + Math.sin(time.value * Math.PI * 2) * 0.08));
  const glowOp = useDerivedValue(() => 0.55 + Math.sin(time.value * Math.PI * 8) * 0.15);
  const moteOp = useDerivedValue(() => ramp(open.value, 0.6, 1));

  if (!home || !fond || !fermes || !entrouverts || !grands || !lantern || !ivy) return null;

  const v = calage.visible;
  const s = Math.min(width / (v.x1 - v.x0), height / (v.y1 - v.y0));
  const sw = accueil.scene.w * s;
  const ox = (width - sw) / 2;
  const oy = (height - (v.y1 - v.y0) * s) / 2 - v.y0 * s;
  const W = accueil.scene.w;
  const H = accueil.scene.h;
  const lw = accueil.lantern.w * accueil.lantern.scale;
  const lh = accueil.lantern.h * accueil.lantern.scale;
  const o = calage.ouverture;

  const battant = (img: SkImage, k: BattantKey, op: SharedValue<number>) => {
    const b = calage.battants[k];
    return (
      <Group opacity={op}>
        <Image image={img} x={b.x} y={b.y} width={b.w} height={b.h} fit="fill" />
      </Group>
    );
  };

  return (
    <Canvas style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Mask
        mode="alpha"
        mask={
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, height)}
              colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
              positions={[0, 0.1, 0.9, 1]}
            />
          </Rect>
        }>
        <Group transform={[{ translateX: ox }, { translateY: oy }, { scale: s }]}>
          <Mask
            mode="alpha"
            mask={
              <Rect x={0} y={0} width={W} height={H}>
                <LinearGradient
                  start={vec(0, 0)}
                  end={vec(W, 0)}
                  colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
                  positions={[0, 0.05, 0.95, 1]}
                />
              </Rect>
            }>
            {/* porte fermée de l'accueil, puis arche ouverte (V2) par-dessus */}
            <Group opacity={homeOp}>
              <Image image={home} x={0} y={0} width={W} height={H} fit="fill" />
            </Group>
            <Group opacity={fondOp}>
              <Image image={fond} x={0} y={0} width={W} height={H} fit="fill" />
            </Group>
          </Mask>

          {/* lumière qui monte dans l'ouverture */}
          <Group opacity={lightOp} blendMode="plus">
            <Oval x={o.x - o.rx} y={o.y - o.ry} width={o.rx * 2} height={o.ry * 2}>
              <RadialGradient
                c={vec(o.x, o.y + o.ry * 0.6)}
                r={o.ry * 1.1}
                colors={[colors.goldHaloStrong, colors.goldHalo, colors.transparent]}
              />
            </Oval>
          </Group>

          {/* battants : fermés → entrouverts (V1) → grands ouverts (V3) */}
          {battant(fermes, 'fermes', fermesOp)}
          {battant(entrouverts, 'ouverts', v1Op)}
          {battant(grands, 'mi', v3Op)}

          {/* poussière lumineuse qui monte doucement */}
          <Group opacity={moteOp} blendMode="plus">
            {MOTES.map((m, i) => (
              <Mote key={i} m={m} time={time} range={o.ry} />
            ))}
          </Group>

          {accueil.ivies.map((p, i) => {
            const w = accueil.ivy.w * p.s;
            const h = accueil.ivy.h * p.s;
            return (
              <Group key={`ivy${i}`} transform={p.flip ? [{ translateX: p.x * 2 + w }, { scaleX: -1 }] : []}>
                <Image image={ivy} x={p.x} y={p.y} width={w} height={h} fit="fill" />
              </Group>
            );
          })}
          {accueil.lanterns.map((p, i) => (
            <Group key={`lan${i}`} transform={p.flip ? [{ translateX: p.x * 2 + lw }, { scaleX: -1 }] : []}>
              <Image image={lantern} x={p.x} y={p.y} width={lw} height={lh} fit="fill" />
            </Group>
          ))}
          <Group opacity={glowOp} blendMode="plus">
            {accueil.lanterns.map((p, i) => (
              <Circle key={`glow${i}`} cx={p.gx} cy={p.gy} r={accueil.glowR}>
                <RadialGradient c={vec(p.gx, p.gy)} r={accueil.glowR} colors={[colors.goldHalo, colors.transparent]} />
              </Circle>
            ))}
          </Group>
        </Group>
      </Mask>
    </Canvas>
  );
}

function Mote({
  m,
  time,
  range,
}: {
  m: { x: number; y: number; r: number; speed: number };
  time: SharedValue<number>;
  range: number;
}) {
  const transform = useDerivedValue(() => {
    const k = (time.value * m.speed + m.x * 0.001) % 1;
    return [{ translateY: -k * range * 0.5 }, { translateX: Math.sin(k * Math.PI * 2) * 6 }];
  });
  const op = useDerivedValue(() => {
    const k = (time.value * m.speed + m.x * 0.001) % 1;
    return Math.sin(k * Math.PI);
  });
  return (
    <Group transform={transform} opacity={op}>
      <Circle cx={m.x} cy={m.y} r={m.r} color={palette.gold100} />
    </Group>
  );
}

export const WinDoorScene = memo(WinDoorSceneImpl);
