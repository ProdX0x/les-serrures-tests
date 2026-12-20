import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Mask,
  Oval,
  Path,
  RadialGradient,
  Rect,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, palette } from '@/theme';

interface Props {
  width: number;
  height: number;
  /** Une entrée par serrure : allumée ou non. */
  locks: boolean[];
  /** Ouverture des battants, de 0 (fermée) à 1 (grande ouverte). */
  open: SharedValue<number>;
}

/**
 * La grande porte de pierre et de bronze, dessinée par le téléphone (aucune image).
 * Sert à l'accueil et à la cérémonie d'ouverture.
 */
function DoorSceneImpl({ width, height, locks, open }: Props) {
  const reduce = useReducedMotion();
  const flicker = useSharedValue(0.5);
  useEffect(() => {
    if (reduce) return;
    flicker.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduce, flicker]);

  // Géométrie : la porte occupe ~58 % de la largeur, centrée.
  const W = width;
  const H = height;
  const dw = Math.min(W * 0.56, (H * 0.8) / 1.45);
  const dh = dw * 1.45;
  const dx = (W - dw) / 2;
  const dy = Math.max(H * 0.1, H - dh - H * 0.1);
  const archR = dw / 2;
  const floorY = dy + dh;

  const g = useMemo(() => buildGeometry(W, H, dx, dy, dw, dh, archR), [W, H, dx, dy, dw, dh, archR]);

  const leftT = useDerivedValue(() => [
    { translateX: dx },
    { scaleX: 1 - open.value * 0.82 },
    { skewY: open.value * 0.12 },
    { translateX: -dx },
  ]);
  const rightT = useDerivedValue(() => [
    { translateX: dx + dw },
    { scaleX: 1 - open.value * 0.82 },
    { skewY: -open.value * 0.12 },
    { translateX: -(dx + dw) },
  ]);
  const lightOp = useDerivedValue(() => open.value);
  const raysOp = useDerivedValue(() => open.value * (0.55 + flicker.value * 0.25));
  const lanternOp = useDerivedValue(() => 0.6 + flicker.value * 0.4);
  const ringsOp = useDerivedValue(() => 1 - open.value);

  const ringR = dw * 0.085;
  const ringGap = dh * 0.17;
  const ringsTop = dy + archR + dh * 0.12;

  return (
    <Canvas style={{ width: W, height: H }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* mur de pierre, fondu en haut et en bas dans le fond de l'écran */}
      <Mask
        mode="alpha"
        mask={
          <Rect x={0} y={0} width={W} height={H}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, H)}
              colors={[colors.transparent, palette.black, palette.black, colors.transparent]}
              positions={[0, 0.25, 0.8, 1]}
            />
          </Rect>
        }>
        <Group opacity={0.55}>
          {g.bricks.map((b) => (
            <RoundedRect key={b.k} x={b.x} y={b.y} width={b.w} height={b.h} r={3} color={b.c} />
          ))}
        </Group>
      </Mask>
      {/* halo général derrière la porte */}
      <Circle cx={W / 2} cy={dy + dh * 0.55} r={dw * 1.1}>
        <RadialGradient c={vec(W / 2, dy + dh * 0.55)} r={dw * 1.1} colors={[colors.goldHalo, colors.transparent]} />
      </Circle>

      {/* sol */}
      <Rect x={0} y={floorY} width={W} height={H - floorY}>
        <LinearGradient start={vec(0, floorY)} end={vec(0, H)} colors={[palette.stone700, colors.transparent]} />
      </Rect>
      {g.steps.map((s) => (
        <Group key={s.k}>
          <RoundedRect x={s.x} y={s.y} width={s.w} height={s.h} r={4}>
            <LinearGradient
              start={vec(0, s.y)}
              end={vec(0, s.y + s.h)}
              colors={[palette.stone300, palette.stone500, palette.stone700]}
            />
          </RoundedRect>
        </Group>
      ))}

      {/* ouverture lumineuse (derrière les battants) */}
      <Path path={g.opening} color={palette.night900} />
      <Group opacity={lightOp}>
        <Path path={g.opening}>
          <RadialGradient
            c={vec(W / 2, dy + dh * 0.62)}
            r={dh * 0.75}
            colors={[palette.gold100, palette.gold300, palette.bronze500]}
          />
        </Path>
      </Group>
      <Group opacity={raysOp}>
        <Path path={g.rays}>
          <LinearGradient start={vec(0, dy)} end={vec(0, H)} colors={[colors.goldHaloStrong, colors.transparent]} />
          <BlurMask blur={10} style="normal" />
        </Path>
      </Group>

      {/* battants */}
      <Group clip={g.opening}>
        <Group transform={leftT}>
          <Leaf x={dx} y={dy} w={dw / 2} h={dh} r={archR} side="left" />
        </Group>
        <Group transform={rightT}>
          <Leaf x={dx + dw / 2} y={dy} w={dw / 2} h={dh} r={archR} side="right" />
        </Group>
      </Group>

      {/* serrures-anneaux sur la jointure */}
      <Group opacity={ringsOp}>
        {locks.map((on, i) => {
          const cy = ringsTop + i * ringGap;
          return (
            <Group key={i}>
              {on ? (
                <Circle
                  cx={W / 2}
                  cy={cy}
                  r={ringR}
                  color={colors.goldHaloStrong}
                  style="stroke"
                  strokeWidth={ringR * 0.7}>
                  <BlurMask blur={ringR * 0.6} style="normal" />
                </Circle>
              ) : null}
              <Circle
                cx={W / 2}
                cy={cy}
                r={ringR}
                color={on ? palette.gold300 : palette.bronze700}
                style="stroke"
                strokeWidth={ringR * 0.32}
              />
              <Circle
                cx={W / 2}
                cy={cy}
                r={ringR * 0.84}
                color={on ? palette.gold100 : palette.bronze900}
                style="stroke"
                strokeWidth={1}
                opacity={0.7}
              />
            </Group>
          );
        })}
      </Group>

      {/* arc de pierre et piliers */}
      {g.pillars.map((p) => (
        <RoundedRect key={p.k} x={p.x} y={p.y} width={p.w} height={p.h} r={3}>
          <LinearGradient
            start={vec(p.x, 0)}
            end={vec(p.x + p.w, 0)}
            colors={[palette.stone300, palette.stone500, palette.stone700]}
          />
        </RoundedRect>
      ))}
      {g.voussoirs.map((v) => (
        <Group key={v.k}>
          <Path path={v.path}>
            <LinearGradient
              start={vec(v.cx, v.cy - 20)}
              end={vec(v.cx, v.cy + 20)}
              colors={[palette.stone300, palette.stone500]}
            />
          </Path>
          <Path path={v.path} color={palette.stone700} style="stroke" strokeWidth={1.2} />
        </Group>
      ))}
      <Path path={g.archInner} color={palette.bronze300} style="stroke" strokeWidth={2} opacity={0.8} />

      {/* lierre */}
      {g.leaves.map((l) => (
        <Group key={l.k} transform={[{ translateX: l.x }, { translateY: l.y }, { rotate: l.a }]}>
          <Oval
            x={-l.s}
            y={-l.s * 0.45}
            width={l.s * 2}
            height={l.s * 0.9}
            color={l.dark ? palette.leaf700 : palette.leaf500}
          />
        </Group>
      ))}

      {/* lanternes */}
      {g.lanterns.map((l) => (
        <Group key={l.k}>
          <Group opacity={lanternOp}>
            <Circle cx={l.x} cy={l.y} r={l.s * 2.6}>
              <RadialGradient c={vec(l.x, l.y)} r={l.s * 2.6} colors={[colors.goldHaloStrong, colors.transparent]} />
            </Circle>
          </Group>
          <RoundedRect
            x={l.x - l.s * 0.55}
            y={l.y - l.s * 0.8}
            width={l.s * 1.1}
            height={l.s * 1.6}
            r={l.s * 0.2}
            color={palette.gold300}
          />
          <RoundedRect
            x={l.x - l.s * 0.55}
            y={l.y - l.s * 0.8}
            width={l.s * 1.1}
            height={l.s * 1.6}
            r={l.s * 0.2}
            color={palette.bronze900}
            style="stroke"
            strokeWidth={2}
          />
          <Rect
            x={l.x - l.s * 0.7}
            y={l.y - l.s * 1.0}
            width={l.s * 1.4}
            height={l.s * 0.25}
            color={palette.bronze900}
          />
          <Rect x={l.x - 1} y={l.y - l.s * 0.8} width={2} height={l.s * 1.6} color={palette.bronze900} />
        </Group>
      ))}
    </Canvas>
  );
}

export const DoorScene = memo(DoorSceneImpl);

function Leaf({
  x,
  y,
  w,
  h,
  r,
  side,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  side: 'left' | 'right';
}) {
  const planks = 3;
  const bands = [0.38, 0.62, 0.86];
  const rivets = useMemo(() => {
    const out: { k: string; x: number; y: number }[] = [];
    bands.forEach((b, bi) => {
      for (let i = 0; i < 4; i++) out.push({ k: `${bi}-${i}`, x: x + (w / 5) * (i + 0.8), y: y + h * b + h * 0.018 });
    });
    return out;
  }, [x, y, w, h]); // eslint-disable-line react-hooks/exhaustive-deps
  const seam = side === 'left' ? x + w - 1.5 : x;
  return (
    <Group>
      <Rect x={x} y={y} width={w} height={h}>
        <LinearGradient
          start={vec(x, 0)}
          end={vec(x + w, 0)}
          colors={
            side === 'left'
              ? [palette.bronze900, palette.bronze700, palette.bronze500]
              : [palette.bronze500, palette.bronze700, palette.bronze900]
          }
        />
      </Rect>
      {Array.from({ length: planks - 1 }, (_, i) => (
        <Rect
          key={i}
          x={x + (w / planks) * (i + 1)}
          y={y}
          width={1.2}
          height={h}
          color={palette.bronze900}
          opacity={0.6}
        />
      ))}
      {bands.map((b) => (
        <Rect key={b} x={x} y={y + h * b} width={w} height={h * 0.036}>
          <LinearGradient
            start={vec(0, y + h * b)}
            end={vec(0, y + h * (b + 0.036))}
            colors={[palette.bronze300, palette.bronze700]}
          />
        </Rect>
      ))}
      {rivets.map((rv) => (
        <Circle key={rv.k} cx={rv.x} cy={rv.y} r={Math.max(1.5, w * 0.025)} color={palette.gold300} />
      ))}
      <Rect x={seam} y={y + r * 0.2} width={1.5} height={h} color={palette.night900} opacity={0.8} />
    </Group>
  );
}

function buildGeometry(W: number, H: number, dx: number, dy: number, dw: number, dh: number, archR: number) {
  // briques du mur
  const bricks: { k: string; x: number; y: number; w: number; h: number; c: string }[] = [];
  const bh = Math.max(18, H / 26);
  const bwid = bh * 2.3;
  const tones = [palette.night600, palette.night700, palette.night500];
  for (let row = 0, y = 0; y < dy + dh; row++, y += bh) {
    const off = row % 2 ? bwid / 2 : 0;
    for (let x = -off, i = 0; x < W; x += bwid, i++) {
      bricks.push({
        k: `${row}-${i}`,
        x: x + 1.5,
        y: y + 1.5,
        w: bwid - 3,
        h: bh - 3,
        c: tones[(row * 7 + i * 3) % 3],
      });
    }
  }

  // ouverture (forme de la porte)
  const op = Skia.PathBuilder.Make();
  op.moveTo(dx, dy + dh);
  op.lineTo(dx, dy + archR);
  op.arcToOval(Skia.XYWHRect(dx, dy, dw, dw), 180, 180, false);
  op.lineTo(dx + dw, dy + dh);
  op.close();
  const opening = op.build();

  const inner = Skia.PathBuilder.Make();
  inner.moveTo(dx - 2, dy + dh);
  inner.lineTo(dx - 2, dy + archR);
  inner.arcToOval(Skia.XYWHRect(dx - 2, dy - 2, dw + 4, dw + 4), 180, 180, false);
  inner.lineTo(dx + dw + 2, dy + dh);
  const archInner = inner.build();

  // claveaux de l'arc
  const thick = dw * 0.16;
  const cx = dx + dw / 2;
  const cy = dy + archR;
  const n = 9;
  const voussoirs = Array.from({ length: n }, (_, i) => {
    const a0 = Math.PI + (Math.PI / n) * i + 0.012;
    const a1 = Math.PI + (Math.PI / n) * (i + 1) - 0.012;
    const r0 = archR + 2;
    const r1 = archR + thick * (i === Math.floor(n / 2) ? 1.25 : 1);
    const p = Skia.PathBuilder.Make();
    p.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
    p.lineTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1);
    p.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
    p.lineTo(cx + Math.cos(a1) * r0, cy + Math.sin(a1) * r0);
    p.close();
    const am = (a0 + a1) / 2;
    return {
      k: `v${i}`,
      path: p.build(),
      cx: cx + (Math.cos(am) * (r0 + r1)) / 2,
      cy: cy + (Math.sin(am) * (r0 + r1)) / 2,
    };
  });

  // piliers (blocs empilés)
  const pillars: { k: string; x: number; y: number; w: number; h: number }[] = [];
  const pw = thick * 1.05;
  const blocks = 5;
  const ph = (dh - archR) / blocks;
  for (let i = 0; i < blocks; i++) {
    pillars.push({ k: `pl${i}`, x: dx - pw - 2, y: cy + i * ph + 1, w: pw, h: ph - 2 });
    pillars.push({ k: `pr${i}`, x: dx + dw + 2, y: cy + i * ph + 1, w: pw, h: ph - 2 });
  }

  // marches
  const floorY = dy + dh;
  const steps = [
    { k: 's1', x: dx - pw * 1.6, y: floorY, w: dw + pw * 3.2, h: H * 0.02 },
    { k: 's2', x: dx - pw * 2.6, y: floorY + H * 0.02, w: dw + pw * 5.2, h: H * 0.022 },
  ];

  // rayons de lumière
  const rays = Skia.PathBuilder.Make();
  const spread = [-0.9, -0.45, 0, 0.45, 0.9];
  spread.forEach((s) => {
    rays.moveTo(cx + s * dw * 0.12, dy + archR * 0.6);
    rays.lineTo(cx + s * dw * 1.2 - dw * 0.12, H);
    rays.lineTo(cx + s * dw * 1.2 + dw * 0.12, H);
    rays.close();
  });

  // lierre (grappes de feuilles sur les côtés de l'arc)
  const leaves: { k: string; x: number; y: number; a: number; s: number; dark: boolean }[] = [];
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const vineAt = (side: -1 | 1) => {
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const ang = side < 0 ? Math.PI + t * 0.9 : -t * 0.9;
      const rr = archR + thick * (0.6 + rnd() * 0.9);
      const x = t < 0.55 ? cx + Math.cos(ang) * rr : cx + side * (archR + thick * (0.4 + rnd()));
      const y = t < 0.55 ? cy + Math.sin(ang) * rr : cy + (t - 0.5) * dh * 1.1;
      leaves.push({ k: `${side}-${i}`, x, y, a: rnd() * Math.PI, s: dw * (0.04 + rnd() * 0.03), dark: rnd() > 0.5 });
    }
  };
  vineAt(-1);
  vineAt(1);

  const ls = dw * 0.07;
  const lanterns = [
    { k: 'll', x: Math.max(ls * 1.4, dx - pw * 1.9), y: cy + dh * 0.12, s: ls },
    { k: 'lr', x: Math.min(W - ls * 1.4, dx + dw + pw * 1.9), y: cy + dh * 0.12, s: ls },
  ];

  return { bricks, opening, archInner, voussoirs, pillars, steps, rays: rays.build(), leaves, lanterns };
}
