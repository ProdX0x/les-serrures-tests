import { BlurMask, Canvas, Group, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { useDerivedValue, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { isLit, type Shape } from '@/domain/engine';
import { colors, palette } from '@/theme';
import { shapeKind, shapePath } from './geometry';

/**
 * La plaque de la porte : une serrure par forme du plateau.
 * Chaque forme allumée sur le plateau allume sa serrure ici, pour relier le geste au but.
 */
function LockPlateImpl({
  shapes,
  width,
  height,
  blink = 0,
}: {
  shapes: Shape[];
  width: number;
  height: number;
  /** Change de valeur quand la porte refuse : les serrures encore éteintes clignotent. */
  blink?: number;
}) {
  const b = useSharedValue(0);
  useEffect(() => {
    if (!blink) return;
    b.value = withSequence(
      withTiming(1, { duration: 120 }),
      withTiming(0, { duration: 160 }),
      withTiming(1, { duration: 120 }),
      withTiming(0, { duration: 220 }),
    );
  }, [blink, b]);
  const offOpacity = useDerivedValue(() => 0.5 + b.value * 0.5);
  const blinkOn = useDerivedValue(() => b.value * 0.8);
  const n = shapes.length;
  const slot = Math.min(height * 0.9, (width * 0.8) / Math.max(n, 1));
  const pw = slot * n + slot * 0.6;
  const px = (width - pw) / 2;
  const r = slot * 0.24;
  const paths = useMemo(() => shapes.map((_, i) => shapePath(shapeKind(i), r)), [shapes.length, r]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Canvas style={{ width, height }}>
      <RoundedRect x={px} y={height * 0.06} width={pw} height={height * 0.88} r={height * 0.44}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[palette.bronze500, palette.bronze900]} />
      </RoundedRect>
      <RoundedRect
        x={px + 3}
        y={height * 0.06 + 3}
        width={pw - 6}
        height={height * 0.88 - 6}
        r={height * 0.44 - 3}
        color={colors.backgroundDeep}
      />
      {shapes.map((f, i) => {
        const lit = isLit(f);
        const c = f.linked ? colors.shapeLinked : lit ? colors.shapeOn : colors.shapeOff;
        return (
          <Group key={i} transform={[{ translateX: px + slot * 0.3 + slot * (i + 0.5) }, { translateY: height / 2 }]}>
            {lit ? (
              <Path
                path={paths[i]}
                color={f.linked ? colors.tealHalo : colors.goldHaloStrong}
                style="stroke"
                strokeWidth={r * 0.6}>
                <BlurMask blur={r * 0.5} style="normal" />
              </Path>
            ) : null}
            <Path
              path={paths[i]}
              color={c}
              style="stroke"
              strokeWidth={Math.max(2, r * 0.22)}
              strokeJoin="round"
              opacity={lit ? 1 : offOpacity}
            />
            {lit ? null : (
              <Path
                path={paths[i]}
                color={colors.shapeOn}
                style="stroke"
                strokeWidth={Math.max(2, r * 0.22)}
                strokeJoin="round"
                opacity={blinkOn}
              />
            )}
          </Group>
        );
      })}
    </Canvas>
  );
}

export const LockPlate = memo(LockPlateImpl);
