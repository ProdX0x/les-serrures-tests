import {
  BlurMask,
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Image,
  Line,
  Oval,
  Path,
  RoundedRect,
  Skia,
  vec,
  type SkImage,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors } from '@/theme';
import { useBoardArt, variantAt, type BoardArt } from '../game/boardArt';
import { shapeKind, shapePath } from '../game/geometry';

/** Durée d'une boucle de démonstration. */
const LOOP_MS = 2600;
const CELLS = 4;

/**
 * Petite scène muette qui rejoue une règle en boucle : 4 cases, le cube, une ou deux formes.
 * Avec « Réduire les animations », seule l'image finale est montrée.
 */
export function RuleVignette({ rule, width }: { rule: number; width: number }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1, false);
  }, [reduce, p]);

  const art = useBoardArt();
  const c = Math.min(width / CELLS, 64);
  const ox = (width - c * CELLS) / 2;
  const h = c;
  return (
    <Canvas style={{ width, height: h }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Group transform={[{ translateX: ox }]}>
        {Array.from({ length: CELLS }, (_, i) =>
          art.dalles ? (
            <PaintedTile key={i} x={i * c} c={c} image={art.dalles[variantAt(i, rule, art.dalles.length)]} />
          ) : (
            <RoundedRect key={i} x={i * c + 2} y={2} width={c - 4} height={c - 4} r={c * 0.14} color={colors.tile} />
          ),
        )}
        <Scene rule={rule} c={c} p={p} art={art} />
      </Group>
    </Canvas>
  );
}

/** Dalle peinte, la même que sur le plateau, avec un joint fin. */
function PaintedTile({ x, c, image }: { x: number; c: number; image: SkImage }) {
  const g = Math.max(0.6, c * 0.012);
  const w = c - g * 2;
  const clip = useMemo(() => Skia.RRectXY(Skia.XYWHRect(x + g, g, w, w), c * 0.03, c * 0.03), [x, g, w, c]);
  return (
    <Group clip={clip}>
      <Image
        image={image}
        x={x + g - c * 0.025}
        y={g - c * 0.025}
        width={w + c * 0.05}
        height={w + c * 0.05}
        fit="fill"
      />
    </Group>
  );
}

/** Interpolation bornée de a à b quand p va de t0 à t1. */
function seg(p: number, t0: number, t1: number) {
  'worklet';
  return Math.min(1, Math.max(0, (p - t0) / (t1 - t0)));
}

/** Petit aller-retour du cube contre ce qu'il heurte, centré sur t. */
function nudge(p: number, t: number) {
  'worklet';
  const d = Math.abs(p - t);
  return d < 0.06 ? 1 - d / 0.06 : 0;
}

interface SceneProps {
  c: number;
  p: SharedValue<number>;
  art: BoardArt;
}

function Scene({ rule, ...props }: SceneProps & { rule: number }) {
  switch (rule) {
    case 1:
      return <Light {...props} />;
    case 2:
      return <Respect {...props} />;
    case 3:
      return <Link {...props} />;
    case 4:
      return <Anchor {...props} />;
    default:
      return <All {...props} />;
  }
}

function Cube({ c, x, image }: { c: number; x: SharedValue<number>; image: SkImage | null }) {
  const s = c * 0.26;
  const transform = useDerivedValue(() => [{ translateX: x.value * c + c / 2 }, { translateY: c / 2 }]);
  if (image) {
    const w = c * 0.72;
    const h = w * (image.height() / image.width());
    return (
      <Group transform={transform}>
        <Oval x={-c * 0.3} y={c * 0.21} width={c * 0.62} height={c * 0.16} color={colors.contactShadow}>
          <BlurMask blur={c * 0.025} style="normal" />
        </Oval>
        <Image image={image} x={-w / 2} y={c * 0.36 - h} width={w} height={h} fit="fill" />
      </Group>
    );
  }
  return (
    <Group transform={transform}>
      <RoundedRect x={-s} y={-s} width={s * 2} height={s * 2} r={s * 0.3} color={colors.cubeLeft} />
      <RoundedRect x={-s} y={-s} width={s * 2} height={s * 1.2} r={s * 0.3} color={colors.cubeTop} />
    </Group>
  );
}

function Shape({
  c,
  index,
  x,
  lit,
  linked,
}: {
  c: number;
  index: number;
  x: number | SharedValue<number>;
  lit: SharedValue<number>;
  linked?: SharedValue<number>;
}) {
  const r = c * 0.26;
  const path = useMemo(() => shapePath(shapeKind(index), r), [index, r]);
  const transform = useDerivedValue(() => {
    const v = typeof x === 'number' ? x : x.value;
    return [{ translateX: v * c + c / 2 }, { translateY: c / 2 }];
  });
  const litOpacity = useDerivedValue(() => lit.value * (1 - (linked?.value ?? 0)));
  const linkOpacity = useDerivedValue(() => linked?.value ?? 0);
  return (
    <Group transform={transform}>
      <Path path={path} color={colors.shapeOff} style="stroke" strokeWidth={Math.max(2, r * 0.2)} opacity={0.7} />
      <Group opacity={litOpacity}>
        <Path path={path} color={colors.goldHaloStrong} style="stroke" strokeWidth={r * 0.45}>
          <BlurMask blur={r * 0.5} style="normal" />
        </Path>
        <Path path={path} color={colors.goldHalo} />
        <Path path={path} color={colors.shapeOn} style="stroke" strokeWidth={Math.max(2, r * 0.2)} />
      </Group>
      <Group opacity={linkOpacity}>
        <Path path={path} color={colors.tealHalo} />
        <Path path={path} color={colors.shapeLinked} style="stroke" strokeWidth={Math.max(2, r * 0.2)} />
      </Group>
    </Group>
  );
}

/** 1. Allumer : le cube avance, se heurte à la forme, qui s'allume puis se vide de son temps. */
function Light({ c, p, art }: SceneProps) {
  const x = useDerivedValue(() => seg(p.value, 0.05, 0.3) + nudge(p.value, 0.38) * 0.18);
  const lit = useDerivedValue<number>(() => (p.value > 0.38 ? 1 : 0));
  const r = c * 0.4;
  const arc = useDerivedValue(() => {
    const left = p.value > 0.38 ? 1 - seg(p.value, 0.42, 0.98) : 0;
    const b = Skia.PathBuilder.Make();
    if (left > 0) b.addArc(Skia.XYWHRect(2.5 * c - r, c / 2 - r, r * 2, r * 2), -90, 360 * left);
    return b.build();
  });
  return (
    <>
      <Path path={arc} color={colors.shapeOn} style="stroke" strokeWidth={2} strokeCap="round" />
      <Shape c={c} index={0} x={2} lit={lit} />
      <Cube c={c} x={x} image={art.cube} />
    </>
  );
}

/** 2. Respecter : la forme refuse (anneau rouge, 3 points), le cube attend, elle se calme, puis s'allume. */
function Respect({ c, p, art }: SceneProps) {
  const x = useDerivedValue(() => 1 + nudge(p.value, 0.78) * 0.18);
  const lit = useDerivedValue<number>(() => (p.value > 0.78 ? 1 : 0));
  const refusing = useDerivedValue<number>(() => (p.value < 0.62 ? 1 : 0));
  const dots = [0, 1, 2];
  const ring = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.addCircle(2.5 * c, c / 2, c * 0.38);
    return b.build();
  }, [c]);
  return (
    <>
      <Group opacity={refusing}>
        <Path path={ring} color={colors.shapeRefuse} style="stroke" strokeWidth={2}>
          <DashPathEffect intervals={[5, 4]} />
        </Path>
      </Group>
      {dots.map((d) => (
        <Dot key={d} c={c} d={d} p={p} />
      ))}
      <Shape c={c} index={1} x={2} lit={lit} />
      <Cube c={c} x={x} image={art.cube} />
    </>
  );
}

function Dot({ c, d, p }: { c: number; d: number; p: SharedValue<number> }) {
  // un point s'éteint à chaque pas d'attente
  const o = useDerivedValue<number>(() => (p.value < 0.15 + d * 0.16 ? 1 : 0));
  return (
    <Group opacity={o}>
      <Circle cx={2.5 * c + (d - 1) * c * 0.14} cy={c * 0.9} r={c * 0.04} color={colors.shapeRefuse} />
    </Group>
  );
}

/** 3. Relier : le cube pousse une forme allumée contre une autre ; un fil de lumière les unit pour toujours. */
function Link({ c, p, art }: SceneProps) {
  const cube = useDerivedValue(() => seg(p.value, 0.15, 0.45));
  const a = useDerivedValue(() => 1 + seg(p.value, 0.15, 0.45));
  const lit = useSharedValue(1);
  const linked = useDerivedValue(() => seg(p.value, 0.5, 0.62));
  const thread = useDerivedValue(() => linked.value);
  return (
    <>
      <Group opacity={thread}>
        <Line p1={vec(2.5 * c, c / 2)} p2={vec(3.5 * c, c / 2)} color={colors.shapeLinked} strokeWidth={3}>
          <BlurMask blur={2} style="solid" />
        </Line>
      </Group>
      <Shape c={c} index={0} x={a} lit={lit} linked={linked} />
      <Shape c={c} index={2} x={3} lit={lit} linked={linked} />
      <Cube c={c} x={cube} image={art.cube} />
    </>
  );
}

/** 4. Ancrer : le cube pousse deux fois la paire reliée, qui ne bouge plus. */
function Anchor({ c, p, art }: SceneProps) {
  const x = useDerivedValue(() => seg(p.value, 0.05, 0.25) + (nudge(p.value, 0.42) + nudge(p.value, 0.72)) * 0.18);
  const one = useSharedValue(1);
  return (
    <>
      <Line p1={vec(2.5 * c, c / 2)} p2={vec(3.5 * c, c / 2)} color={colors.shapeLinked} strokeWidth={3}>
        <BlurMask blur={2} style="solid" />
      </Line>
      <Shape c={c} index={0} x={2} lit={one} linked={one} />
      <Shape c={c} index={1} x={3} lit={one} linked={one} />
      <Cube c={c} x={x} image={art.cube} />
    </>
  );
}

/** 5. Toutes ensemble : les formes brillent ensemble et la porte s'illumine. */
function All({ c, p, art }: SceneProps) {
  const l0 = useDerivedValue<number>(() => (p.value > 0.15 ? 1 : 0));
  const l1 = useDerivedValue<number>(() => (p.value > 0.3 ? 1 : 0));
  const l2 = useDerivedValue<number>(() => (p.value > 0.45 ? 1 : 0));
  const door = useDerivedValue(() => seg(p.value, 0.55, 0.75));
  const arch = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    const w = c * 0.5;
    const x0 = 3.5 * c - w / 2;
    const y1 = c * 0.82;
    b.moveTo(x0, y1);
    b.lineTo(x0, c * 0.42);
    b.arcToTangent(x0, c * 0.18, 3.5 * c, c * 0.18, w / 2);
    b.arcToTangent(x0 + w, c * 0.18, x0 + w, c * 0.42, w / 2);
    b.lineTo(x0 + w, y1);
    b.close();
    return b.build();
  }, [c]);
  return (
    <>
      <Shape c={c} index={0} x={0} lit={l0} />
      <Shape c={c} index={1} x={1} lit={l1} />
      <Shape c={c} index={2} x={2} lit={l2} />
      {art.porte ? (
        <>
          <Image
            image={art.porte}
            x={3.5 * c - (c * 0.86 * (art.porte.width() / art.porte.height())) / 2}
            y={c * 0.07}
            width={c * 0.86 * (art.porte.width() / art.porte.height())}
            height={c * 0.86}
            fit="fill"
          />
          <Group opacity={door} blendMode="plus">
            <Circle cx={3.5 * c} cy={c * 0.47} r={c * 0.22} color={colors.goldHaloStrong}>
              <BlurMask blur={c * 0.1} style="normal" />
            </Circle>
          </Group>
        </>
      ) : (
        <>
          <Path path={arch} color={colors.doorWood} />
          <Group opacity={door}>
            <Path path={arch} color={colors.doorLight}>
              <BlurMask blur={c * 0.06} style="solid" />
            </Path>
          </Group>
        </>
      )}
    </>
  );
}
