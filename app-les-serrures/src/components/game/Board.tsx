import {
  BlurMask,
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Image,
  LinearGradient,
  Oval,
  Paint,
  Path,
  RadialGradient,
  Rect,
  RoundedRect,
  Skia,
  vec,
  type SkImage,
} from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  allLit,
  DIRS,
  isLit,
  refuses,
  stepsUntilMoodChange,
  type Dir,
  type GameState,
  type Move,
  type MoveEvent,
  type Shape,
} from '@/domain/engine';
import { colors, motion } from '@/theme';
import { PaintedFrame, useBoardArt, variantAt } from './boardArt';
import { boardLayout } from './boardLayout';
import { archPath, crackPath, shapeKind, shapePath } from './geometry';

export interface BoardEvent {
  kind: MoveEvent;
  nonce: number;
  /** Forme concernée (allumée, poussée, blessée), ou -1. */
  shape: number;
  /** Direction du geste (null pour « attendre » ou une annulation). */
  dir: Dir | null;
}

/** Ce que le cube a heurté, pour ne faire trembler que cette pièce. */
type Knock =
  | { kind: 'wall'; x: number; y: number }
  | { kind: 'shape'; index: number }
  | { kind: 'door' }
  | { kind: 'edge' }
  | null;

const DIR_VEC: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function knockOf(state: GameState, event: BoardEvent): Knock {
  if (event.kind === 'door') return { kind: 'door' };
  if (event.kind === 'hurt') return event.shape >= 0 ? { kind: 'shape', index: event.shape } : null;
  if (event.kind !== 'blocked' || !event.dir) return null;
  if (event.shape >= 0) return { kind: 'shape', index: event.shape };
  const [dx, dy] = DIR_VEC[event.dir];
  const x = state.cube[0] + dx;
  const y = state.cube[1] + dy;
  if (x < 0 || y < 0 || x >= state.w || y >= state.h) return { kind: 'edge' };
  if (state.walls[y]?.[x]) return { kind: 'wall', x, y };
  return { kind: 'edge' };
}

interface Props {
  state: GameState;
  prev: GameState | null;
  event: BoardEvent;
  width: number;
  height: number;
  hint: Move | null;
}

function BoardImpl({ state, prev, event, width, height, hint }: Props) {
  const reduce = useReducedMotion();
  const { pad, cell, frameW: bw, frameH: bh, frameX: ox, frameY: oy } = boardLayout(width, height, state.w, state.h);

  // t : progression de l'animation du dernier geste (0 → 1)
  const t = useSharedValue(1);
  const pulse = useSharedValue(0);
  // tremblement de la seule pièce heurtée, élan du cube vers l'obstacle, éclat si « Réduire les animations »
  const knock = useSharedValue(0);
  const bump = useSharedValue(0);
  const flash = useSharedValue(0);
  const breathe = useSharedValue(0);

  const hit = useMemo(() => knockOf(state, event), [event.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (reduce) {
      t.value = 1;
      if (hit) {
        flash.value = 1;
        flash.value = withTiming(0, { duration: motion.normal + 200 });
      }
      return;
    }
    t.value = 0;
    t.value = withTiming(1, { duration: motion.tap + 20, easing: Easing.out(Easing.cubic) });
    if (event.kind === 'light' || event.kind === 'link' || event.kind === 'win') {
      pulse.value = 0;
      pulse.value = withTiming(1, { duration: motion.normal + 120, easing: Easing.out(Easing.quad) });
    }
    if (hit) {
      knock.value = withSequence(
        withTiming(1, { duration: 40 }),
        withTiming(-1, { duration: 60 }),
        withTiming(0.5, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      );
      if (event.dir && event.kind !== 'hurt') {
        bump.value = withSequence(
          withTiming(1, { duration: 70, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 130, easing: Easing.inOut(Easing.quad) }),
        );
      }
    }
  }, [event.nonce, event.kind, event.dir, hit, reduce, t, pulse, knock, bump, flash]);

  useEffect(() => {
    if (reduce) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduce, breathe]);

  const art = useBoardArt();
  const static_ = useMemo(() => buildStatic(state, cell), [state.w, state.h, state.walls, cell]); // eslint-disable-line react-hooks/exhaustive-deps

  const doorOpenable = allLit(state);
  const cubeFrom = prev && prev.status !== 'hurt' ? prev.cube : state.cube;
  const knockX = useDerivedValue(() => [{ translateX: knock.value * cell * 0.07 }]);
  const still: { translateX: number }[] = [{ translateX: 0 }];
  const bumpVec: [number, number] = event.dir && event.kind !== 'hurt' && hit ? DIR_VEC[event.dir] : [0, 0];
  // centre de la case heurtée (éclat en mode « Réduire les animations »)
  const flashCell: [number, number] | null = !hit
    ? null
    : hit.kind === 'door'
      ? state.door
      : hit.kind === 'wall'
        ? [hit.x, hit.y]
        : hit.kind === 'shape'
          ? [state.shapes[hit.index]?.x ?? 0, state.shapes[hit.index]?.y ?? 0]
          : null;
  // épaisseur de la bande métallique du cadre peint
  const band = pad * 0.66;
  const inner = useMemo(
    () => Skia.RRectXY(Skia.XYWHRect(band, band, bw - band * 2, bh - band * 2), cell * 0.12, cell * 0.12),
    [band, bw, bh, cell],
  );

  return (
    <Canvas style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Group transform={[{ translateX: ox }, { translateY: oy }]}>
        {/* cadre de bronze */}
        <RoundedRect x={-3} y={-3} width={bw + 6} height={bh + 6} r={cell * 0.32} color={colors.shadow}>
          <BlurMask blur={14} style="normal" />
        </RoundedRect>
        {art.cadre ? (
          <>
            <RoundedRect
              x={pad * 0.2}
              y={pad * 0.2}
              width={bw - pad * 0.4}
              height={bh - pad * 0.4}
              r={cell * 0.22}
              color={colors.backgroundDeep}
            />
            {/* cadre peint (bronze et or), en 9 morceaux */}
            <PaintedFrame w={bw} h={bh} band={band} art={art.cadre} />
          </>
        ) : (
          <>
            <RoundedRect x={0} y={0} width={bw} height={bh} r={cell * 0.28}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(bw, bh)}
                colors={[colors.doorMetal, colors.doorWood, colors.doorMetal, colors.doorWoodDark]}
              />
            </RoundedRect>
            <RoundedRect
              x={pad * 0.35}
              y={pad * 0.35}
              width={bw - pad * 0.7}
              height={bh - pad * 0.7}
              r={cell * 0.22}
              color={colors.backgroundDeep}
            />
            <RoundedRect
              x={pad * 0.35}
              y={pad * 0.35}
              width={bw - pad * 0.7}
              height={bh - pad * 0.7}
              r={cell * 0.22}
              color={colors.goldHalo}
              style="stroke"
              strokeWidth={1.5}
            />
          </>
        )}

        <Group>
          <Group transform={[{ translateX: pad }, { translateY: pad }]}>
            {/* dalles */}
            {art.dalles ? (
              <Rect x={0} y={0} width={state.w * cell} height={state.h * cell} color={colors.grout} />
            ) : null}
            {(art.dalles ? static_.floor : static_.tiles).map((r) =>
              art.dalles ? (
                <TileRelief
                  key={r.key}
                  x={r.x}
                  y={r.y}
                  cell={cell}
                  image={art.dalles[variantAt(r.x / cell, r.y / cell, art.dalles.length)]}
                />
              ) : (
                <Group key={r.key}>
                  <RoundedRect x={r.x + 2} y={r.y + 2} width={cell - 4} height={cell - 4} r={cell * 0.14}>
                    <LinearGradient
                      start={vec(r.x, r.y)}
                      end={vec(r.x, r.y + cell)}
                      colors={[colors.tileLight, colors.tile]}
                    />
                  </RoundedRect>
                  <RoundedRect
                    x={r.x + 2.5}
                    y={r.y + 2.5}
                    width={cell - 5}
                    height={cell - 5}
                    r={cell * 0.14}
                    color={colors.tileEdge}
                    style="stroke"
                    strokeWidth={1}
                  />
                </Group>
              ),
            )}

            {/* profondeur sombre juste derrière le cadre, puis son bord intérieur lumineux */}
            {art.cadre ? (
              <Group transform={[{ translateX: -pad }, { translateY: -pad }]}>
                <Group clip={inner}>
                  <RoundedRect
                    x={band}
                    y={band}
                    width={bw - band * 2}
                    height={bh - band * 2}
                    r={cell * 0.12}
                    color={colors.frameDepth}
                    style="stroke"
                    strokeWidth={pad * 0.3}>
                    <BlurMask blur={pad * 0.12} style="normal" />
                  </RoundedRect>
                </Group>
                <RoundedRect
                  x={band + 0.75}
                  y={band + 0.75}
                  width={bw - band * 2 - 1.5}
                  height={bh - band * 2 - 1.5}
                  r={cell * 0.12}
                  color={colors.frameRim}
                  style="stroke"
                  strokeWidth={1.5}
                />
              </Group>
            ) : null}

            {/* fils de lumière entre formes reliées */}
            <Links state={state} cell={cell} breathe={breathe} />

            {/* porte */}
            <Group
              transform={hit?.kind === 'door' ? knockX : still}
              origin={vec(state.door[0] * cell + cell / 2, state.door[1] * cell + cell / 2)}>
              <DoorTile
                x={state.door[0] * cell}
                y={state.door[1] * cell}
                cell={cell}
                open={doorOpenable}
                breathe={breathe}
                won={state.status === 'win'}
                image={art.porte}
              />
            </Group>

            {/* murs : blocs de pierre */}
            {static_.walls.map((r) => (
              <Group
                key={r.key}
                transform={hit?.kind === 'wall' && hit.x * cell === r.x && hit.y * cell === r.y ? knockX : still}>
                {art.blocs ? (
                  <StoneBlock
                    x={r.x}
                    y={r.y}
                    cell={cell}
                    image={art.blocs[variantAt(r.x / cell, r.y / cell, art.blocs.length)]}
                  />
                ) : (
                  <>
                    <RoundedRect
                      x={r.x + 3}
                      y={r.y + 6}
                      width={cell - 6}
                      height={cell - 6}
                      r={cell * 0.1}
                      color={colors.shadow}>
                      <BlurMask blur={4} style="normal" />
                    </RoundedRect>
                    <RoundedRect x={r.x + 3} y={r.y + 2} width={cell - 6} height={cell - 6} r={cell * 0.1}>
                      <LinearGradient
                        start={vec(r.x, r.y)}
                        end={vec(r.x + cell, r.y + cell)}
                        colors={[colors.wallTop, colors.wall, colors.wallShadow]}
                      />
                    </RoundedRect>
                    <Path
                      path={r.crack}
                      color={colors.wallShadow}
                      style="stroke"
                      strokeWidth={1.4}
                      strokeCap="round"
                      strokeJoin="round"
                    />
                  </>
                )}
              </Group>
            ))}

            {/* indice : la case où aller */}
            {hint ? <HintMark state={state} cell={cell} hint={hint} breathe={breathe} /> : null}

            {/* formes */}
            {state.shapes.map((f, i) => (
              <ShapeNode
                key={i}
                index={i}
                shape={f}
                from={prev?.shapes[i] ?? f}
                state={state}
                cell={cell}
                t={t}
                pulse={pulse}
                popped={event.shape === i}
                breathe={breathe}
                hurt={state.status === 'hurt' && state.hurt === i}
                knock={hit?.kind === 'shape' && hit.index === i ? knock : null}
              />
            ))}

            {/* éclat sur la pièce heurtée, à la place du tremblement */}
            {reduce && flashCell ? (
              <RoundedRect
                x={flashCell[0] * cell + 3}
                y={flashCell[1] * cell + 3}
                width={cell - 6}
                height={cell - 6}
                r={cell * 0.14}
                color={colors.goldHalo}
                opacity={flash}
              />
            ) : null}

            {/* le cube */}
            {state.status !== 'win' ? (
              <Cube
                fromX={cubeFrom[0]}
                fromY={cubeFrom[1]}
                toX={state.cube[0]}
                toY={state.cube[1]}
                cell={cell}
                t={t}
                image={art.cube}
                bump={bump}
                bumpX={bumpVec[0]}
                bumpY={bumpVec[1]}
              />
            ) : null}
          </Group>
        </Group>
      </Group>
    </Canvas>
  );
}

export const Board = memo(BoardImpl);

function buildStatic(state: GameState, cell: number) {
  const tiles: { key: string; x: number; y: number }[] = [];
  const floor: { key: string; x: number; y: number }[] = [];
  const walls: { key: string; x: number; y: number; crack: ReturnType<typeof crackPath> }[] = [];
  for (let y = 0; y < state.h; y++)
    for (let x = 0; x < state.w; x++) {
      floor.push({ key: `f${x},${y}`, x: x * cell, y: y * cell });
      if (state.walls[y][x])
        walls.push({
          key: `w${x},${y}`,
          x: x * cell,
          y: y * cell,
          crack: crackPath(x * cell + 3, y * cell + 2, cell - 6, x * 7 + y * 13 + 1),
        });
      else tiles.push({ key: `t${x},${y}`, x: x * cell, y: y * cell });
    }
  return { tiles, walls, floor };
}

/**
 * Une dalle du sol : carrée, presque jointive (joint fin et régulier), texture d'ardoise,
 * biseau à peine marqué. Pas de tranche ni d'élévation : le sol se lit comme une surface continue.
 */
function TileRelief({ x, y, cell, image }: { x: number; y: number; cell: number; image: SkImage }) {
  const g = Math.max(0.6, cell * 0.009); // demi-joint (joint ≈ 1 à 1,5 pt)
  const w = cell - g * 2;
  const r = cell * 0.02;
  const fx = x + g;
  const fy = y + g;
  const clip = useMemo(() => Skia.RRectXY(Skia.XYWHRect(fx, fy, w, w), r, r), [fx, fy, w, r]);
  return (
    <Group>
      <Group clip={clip}>
        <Image
          image={image}
          x={fx - cell * 0.025}
          y={fy - cell * 0.025}
          width={w + cell * 0.05}
          height={w + cell * 0.05}
          fit="fill"
        />
      </Group>
      <RoundedRect x={fx + 0.5} y={fy + 0.5} width={w - 1} height={w - 1} r={r} style="stroke" strokeWidth={1}>
        <LinearGradient
          start={vec(0, fy)}
          end={vec(0, fy + w)}
          colors={[colors.tileBevelLight, colors.transparent, colors.transparent, colors.tileBevelDark]}
          positions={[0, 0.1, 0.9, 1]}
        />
      </RoundedRect>
    </Group>
  );
}

/**
 * Roche obstacle posée sur sa dalle : nettement plus haute que le sol, face avant visible,
 * arête du haut éclairée, ombre de contact courte et sombre sur la dalle.
 */
function StoneBlock({ x, y, cell, image }: { x: number; y: number; cell: number; image: SkImage }) {
  const i = cell * 0.06;
  const w = cell - i * 2;
  const top = w * (image.height() / image.width());
  const front = cell * 0.1; // face avant ajoutée sous la pierre peinte
  const bottom = y + cell - i * 0.6;
  const faceY = bottom - front;
  const rr = cell * 0.09;
  return (
    <Group>
      {/* ombre de contact : courte, dense, collée au pied */}
      <RoundedRect
        x={x + i - cell * 0.02}
        y={bottom - cell * 0.12}
        width={w + cell * 0.04}
        height={cell * 0.17}
        r={cell * 0.06}
        color={colors.contactShadow}>
        <BlurMask blur={cell * 0.02} style="normal" />
      </RoundedRect>
      {/* face avant : la même pierre, décalée vers le bas et assombrie (tranche de la roche) */}
      <Group layer={<Paint />}>
        <Image image={image} x={x + i} y={faceY - top + front} width={w} height={top} fit="fill" />
        <Rect x={x + i} y={faceY - top} width={w} height={top + front} blendMode="srcATop">
          <LinearGradient
            start={vec(0, faceY - cell * 0.05)}
            end={vec(0, bottom)}
            colors={[colors.rockFaceTop, colors.rockFaceBottom]}
          />
        </Rect>
      </Group>
      <Image image={image} x={x + i} y={faceY - top} width={w} height={top} fit="fill" />
      {/* arête haute éclairée */}
      <RoundedRect
        x={x + i + 2}
        y={faceY - top + 1.5}
        width={w - 4}
        height={top * 0.5}
        r={rr}
        style="stroke"
        strokeWidth={1.5}>
        <LinearGradient
          start={vec(0, faceY - top)}
          end={vec(0, faceY - top * 0.7)}
          colors={[colors.rockEdge, colors.transparent]}
        />
      </RoundedRect>
    </Group>
  );
}

function Cube({
  fromX,
  fromY,
  toX,
  toY,
  cell,
  t,
  image,
  bump,
  bumpX,
  bumpY,
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  cell: number;
  t: SharedValue<number>;
  image: SkImage | null;
  bump: SharedValue<number>;
  bumpX: number;
  bumpY: number;
}) {
  const transform = useDerivedValue(() => {
    const k = t.value;
    const b = bump.value * cell * 0.14;
    const x = (fromX + (toX - fromX) * k) * cell + cell / 2 + bumpX * b;
    const y = (fromY + (toY - fromY) * k) * cell + cell / 2 + bumpY * b;
    const hop = Math.sin(k * Math.PI) * cell * 0.08;
    return [{ translateX: x }, { translateY: y - hop }];
  });
  // l'ombre reste au sol pendant le petit saut, et rétrécit un peu
  const ground = useDerivedValue(() => {
    const k = t.value;
    const b = bump.value * cell * 0.14;
    const x = (fromX + (toX - fromX) * k) * cell + cell / 2 + bumpX * b;
    const y = (fromY + (toY - fromY) * k) * cell + cell / 2 + bumpY * b;
    return [{ translateX: x }, { translateY: y }, { scale: 1 - Math.sin(k * Math.PI) * 0.15 }];
  });
  const s = cell * 0.3;
  const top = useMemo(
    () =>
      poly([
        [0, -s * 1.05],
        [s, -s * 0.45],
        [0, s * 0.15],
        [-s, -s * 0.45],
      ]),
    [s],
  );
  const left = useMemo(
    () =>
      poly([
        [-s, -s * 0.45],
        [0, s * 0.15],
        [0, s * 1.15],
        [-s, s * 0.55],
      ]),
    [s],
  );
  const right = useMemo(
    () =>
      poly([
        [s, -s * 0.45],
        [0, s * 0.15],
        [0, s * 1.15],
        [s, s * 0.55],
      ]),
    [s],
  );
  return (
    <>
      {image ? (
        <Group transform={ground}>
          {/* reflet turquoise localisé sur la dalle, puis ombre de contact */}
          <Group blendMode="plus">
            <Oval
              x={-cell * 0.4}
              y={cell * 0.22}
              width={cell * 0.8}
              height={cell * 0.2}
              color={colors.tealHalo}
              opacity={0.5}>
              <BlurMask blur={cell * 0.05} style="normal" />
            </Oval>
          </Group>
          <Oval x={-cell * 0.3} y={cell * 0.21} width={cell * 0.62} height={cell * 0.16} color={colors.contactShadow}>
            <BlurMask blur={cell * 0.025} style="normal" />
          </Oval>
        </Group>
      ) : null}
      <Group transform={transform}>
        {image ? null : (
          <Circle cx={0} cy={s * 0.9} r={s * 1.1} color={colors.tealHalo}>
            <BlurMask blur={s * 0.6} style="normal" />
          </Circle>
        )}
        {image ? (
          <Image
            image={image}
            x={-cell * 0.36}
            y={cell * 0.36 - cell * 0.72 * (image.height() / image.width())}
            width={cell * 0.72}
            height={cell * 0.72 * (image.height() / image.width())}
            fit="fill"
          />
        ) : (
          <>
            <Path path={left} color={colors.cubeLeft} />
            <Path path={right} color={colors.cubeRight} />
            <Path path={top} color={colors.cubeTop} />
            <Path path={top} color={colors.glassBorder} style="stroke" strokeWidth={1} />
          </>
        )}
      </Group>
    </>
  );
}

function poly(pts: number[][]) {
  const p = Skia.PathBuilder.Make();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.close();
  return p.build();
}

interface ShapeNodeProps {
  index: number;
  shape: Shape;
  from: Shape;
  state: GameState;
  cell: number;
  t: SharedValue<number>;
  pulse: SharedValue<number>;
  popped: boolean;
  breathe: SharedValue<number>;
  hurt: boolean;
  /** Tremblement quand le cube heurte cette forme, sinon null. */
  knock: SharedValue<number> | null;
}

function ShapeNode({ index, shape, from, state, cell, t, pulse, popped, breathe, hurt, knock }: ShapeNodeProps) {
  const r = cell * 0.28;
  const path = useMemo(() => shapePath(shapeKind(index), r), [index, r]);
  const lit = isLit(shape);
  const refusing = refuses(state, shape);
  const color = hurt ? colors.shapeRefuse : shape.linked ? colors.shapeLinked : lit ? colors.shapeOn : colors.shapeOff;
  const glow = shape.linked ? colors.tealHalo : colors.goldHaloStrong;

  const transform = useDerivedValue(() => {
    const k = t.value;
    const x = (from.x + (shape.x - from.x) * k) * cell + cell / 2;
    const y = (from.y + (shape.y - from.y) * k) * cell + cell / 2;
    const pop = popped ? 1 + Math.sin(pulse.value * Math.PI) * 0.22 : 1;
    const jolt = knock ? knock.value * cell * 0.07 : 0;
    return [{ translateX: x + jolt }, { translateY: y }, { scale: pop }];
  });
  const glowOpacity = useDerivedValue(() => (lit ? 0.55 + breathe.value * 0.35 : 0));
  const refuseOpacity = useDerivedValue(() => 0.55 + breathe.value * 0.45);

  // anneau du temps restant (formes allumées non reliées)
  const timerArc = useMemo(() => {
    if (!lit || shape.linked) return null;
    const frac = Math.min(1, shape.timer / (state.T + 1));
    const p = Skia.PathBuilder.Make();
    p.addArc(Skia.XYWHRect(-r * 1.55, -r * 1.55, r * 3.1, r * 3.1), -90, 360 * frac);
    return p.build();
  }, [lit, shape.linked, shape.timer, state.T, r]);

  const ring = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(0, 0, r * 1.42);
    return p.build();
  }, [r]);

  const moodSteps = shape.refuser && !shape.linked ? stepsUntilMoodChange(state, shape) : 0;

  return (
    <Group transform={transform}>
      {lit ? (
        <Group opacity={glowOpacity}>
          <Path path={path} color={glow} style="stroke" strokeWidth={r * 0.45}>
            <BlurMask blur={r * 0.5} style="normal" />
          </Path>
        </Group>
      ) : null}
      {lit ? <Path path={path} color={shape.linked ? colors.tealHalo : colors.goldHalo} /> : null}
      <Path
        path={path}
        color={color}
        style="stroke"
        strokeWidth={Math.max(2, r * 0.2)}
        strokeJoin="round"
        opacity={lit ? 1 : 0.72}
      />
      {timerArc ? (
        <Path
          path={timerArc}
          color={colors.shapeOn}
          style="stroke"
          strokeWidth={Math.max(1.5, r * 0.09)}
          strokeCap="round"
          opacity={0.85}
        />
      ) : null}
      {shape.linked ? <Circle cx={0} cy={0} r={r * 0.16} color={colors.shapeLinked} /> : null}
      {refusing ? (
        <Group opacity={refuseOpacity}>
          <Path path={ring} color={colors.shapeRefuse} style="stroke" strokeWidth={Math.max(2, r * 0.14)}>
            <DashPathEffect intervals={[r * 0.35, r * 0.25]} />
          </Path>
        </Group>
      ) : null}
      {moodSteps > 0 ? (
        <Group>
          {[0, 1, 2].map((k) => (
            <Circle
              key={k}
              cx={(k - 1) * r * 0.42}
              cy={r * 1.72}
              r={Math.max(1.5, r * 0.1)}
              color={refusing ? colors.shapeRefuse : colors.shapeOn}
              opacity={k < moodSteps ? 1 : 0.2}
            />
          ))}
        </Group>
      ) : null}
    </Group>
  );
}

function DoorTile({
  x,
  y,
  cell,
  open,
  breathe,
  won,
  image,
}: {
  x: number;
  y: number;
  cell: number;
  open: boolean;
  breathe: SharedValue<number>;
  won: boolean;
  image: SkImage | null;
}) {
  const w = cell * 0.56;
  const h = cell * 0.74;
  const ax = x + (cell - w) / 2;
  const ay = y + (cell - h) / 2 + cell * 0.02;
  const arch = useMemo(() => archPath(ax, ay, w, h), [ax, ay, w, h]);
  const keyhole = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const cx = ax + w / 2;
    const cy = ay + h * 0.55;
    p.addCircle(cx, cy, w * 0.09);
    p.moveTo(cx - w * 0.05, cy);
    p.lineTo(cx - w * 0.08, cy + h * 0.17);
    p.lineTo(cx + w * 0.08, cy + h * 0.17);
    p.lineTo(cx + w * 0.05, cy);
    p.close();
    return p.build();
  }, [ax, ay, w, h]);
  const halo = useDerivedValue(() => (open ? 0.5 + breathe.value * 0.5 : 0));
  const doorShadow = useMemo(() => {
    const dh = cell * 0.86;
    const dw = image ? dh * (image.width() / image.height()) : w;
    return archPath(
      x + (cell - dw) / 2 + cell * 0.015,
      y + cell * 0.07 + cell * 0.035,
      dw - cell * 0.03,
      dh - cell * 0.02,
    );
  }, [x, y, cell, image, w]);
  return (
    <Group>
      <Group opacity={halo}>
        <Circle cx={x + cell / 2} cy={y + cell / 2} r={cell * 0.55}>
          <RadialGradient
            c={vec(x + cell / 2, y + cell / 2)}
            r={cell * 0.55}
            colors={[colors.goldHaloStrong, colors.transparent]}
          />
        </Circle>
      </Group>
      {image ? (
        <Group>
          {/* ombre courte au pied et derrière l'encadrement */}
          <Path path={doorShadow} color={colors.contactShadow}>
            <BlurMask blur={cell * 0.025} style="normal" />
          </Path>
          <Image
            image={image}
            x={x + (cell - cell * 0.86 * (image.width() / image.height())) / 2}
            y={y + cell * 0.07}
            width={cell * 0.86 * (image.width() / image.height())}
            height={cell * 0.86}
            fit="fill"
          />
          {open || won ? (
            <Group blendMode="plus">
              <Circle cx={x + cell / 2} cy={y + cell * 0.47} r={cell * 0.16} color={colors.goldHalo}>
                <BlurMask blur={cell * 0.08} style="normal" />
              </Circle>
            </Group>
          ) : null}
        </Group>
      ) : (
        <>
          <Path path={arch}>
            <LinearGradient
              start={vec(ax, ay)}
              end={vec(ax, ay + h)}
              colors={open || won ? [colors.doorLight, colors.shapeOn] : [colors.doorMetal, colors.doorWood]}
            />
          </Path>
          <Path path={arch} color={colors.shapeOn} style="stroke" strokeWidth={Math.max(1.5, cell * 0.04)} />
          <Path path={keyhole} color={open || won ? colors.doorWood : colors.doorWoodDark} />
          <Rect
            x={ax + w / 2 - 0.5}
            y={ay + w * 0.2}
            width={1}
            height={h * 0.25}
            color={colors.doorWoodDark}
            opacity={0.5}
          />
        </>
      )}
    </Group>
  );
}

function Links({ state, cell, breathe }: { state: GameState; cell: number; breathe: SharedValue<number> }) {
  const path = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const L = state.shapes;
    let any = false;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i];
        const b = L[j];
        if (a.linked && b.linked && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) {
          p.moveTo(a.x * cell + cell / 2, a.y * cell + cell / 2);
          p.lineTo(b.x * cell + cell / 2, b.y * cell + cell / 2);
          any = true;
        }
      }
    return any ? p.build() : null;
  }, [state.shapes, cell]);
  const op = useDerivedValue(() => 0.5 + breathe.value * 0.4);
  if (!path) return null;
  return (
    <Group opacity={op}>
      <Path path={path} color={colors.shapeLinked} style="stroke" strokeWidth={cell * 0.12} strokeCap="round">
        <BlurMask blur={cell * 0.08} style="normal" />
      </Path>
      <Path path={path} color={colors.shapeLinked} style="stroke" strokeWidth={cell * 0.03} strokeCap="round" />
    </Group>
  );
}

function HintMark({
  state,
  cell,
  hint,
  breathe,
}: {
  state: GameState;
  cell: number;
  hint: Move;
  breathe: SharedValue<number>;
}) {
  const [dx, dy] = hint === 'wait' ? [0, 0] : DIRS[hint];
  const x = (state.cube[0] + dx) * cell;
  const y = (state.cube[1] + dy) * cell;
  const op = useDerivedValue(() => 0.45 + breathe.value * 0.55);
  const arrow = useMemo(
    () => (hint === 'wait' ? null : hintArrow(x + cell / 2, y + cell / 2, dx, dy, cell)),
    [hint, x, y, cell, dx, dy],
  );
  return (
    <Group opacity={op}>
      <RoundedRect
        x={x + 4}
        y={y + 4}
        width={cell - 8}
        height={cell - 8}
        r={cell * 0.16}
        color={colors.shapeLinked}
        style="stroke"
        strokeWidth={3}
      />
      <RoundedRect x={x + 4} y={y + 4} width={cell - 8} height={cell - 8} r={cell * 0.16} color={colors.tealHalo} />
      {arrow ? (
        <Group>
          <Path path={arrow} color={colors.shadow} style="stroke" strokeWidth={cell * 0.07} strokeJoin="round" />
          <Path path={arrow} color={colors.shapeOn} />
        </Group>
      ) : null}
    </Group>
  );
}

/** Flèche dorée au centre de la case conseillée, pointée dans le sens du pas (plus visible que la case seule). */
function hintArrow(cx: number, cy: number, dx: number, dy: number, size: number) {
  // pointe, puis les deux ailes, dans le repère du sens (dx, dy) ; (-dy, dx) = perpendiculaire
  const tip = size * 0.32;
  const back = size * 0.16;
  const wing = size * 0.24;
  return poly([
    [cx + dx * tip, cy + dy * tip],
    [cx - dx * back - dy * wing, cy - dy * back + dx * wing],
    [cx - dx * back * 0.1, cy - dy * back * 0.1],
    [cx - dx * back + dy * wing, cy - dy * back - dx * wing],
  ]);
}
