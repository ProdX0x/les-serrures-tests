import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import type { Dir } from '@/domain/engine';
import { StoneKey } from '@/components/ui/Painted';
import { touch } from '@/theme';

const KEY_W = 78;
const KEY_H = touch.comfortable;
const GAP = 10;
const ICON: Record<Dir, 'triUp' | 'triDown' | 'triLeft' | 'triRight'> = {
  up: 'triUp',
  down: 'triDown',
  left: 'triLeft',
  right: 'triRight',
};

/**
 * Croix de direction : 4 touches vert d'eau en relief, disposées en losange comme sur la maquette
 * (gauche et droite décalées d'une demi-touche). Chaque touche garde au moins 56 pt de haut.
 */
export function DPad({ onMove }: { onMove: (d: Dir) => void }) {
  const { t } = useTranslation();
  const pos: Record<Dir, { left: number; top: number }> = {
    up: { left: KEY_W + GAP, top: 0 },
    left: { left: 0, top: KEY_H * 0.8 },
    right: { left: (KEY_W + GAP) * 2, top: KEY_H * 0.8 },
    down: { left: KEY_W + GAP, top: KEY_H * 1.6 },
  };
  return (
    <View style={styles.wrap}>
      <View style={styles.pad}>
        {(['up', 'left', 'right', 'down'] as const).map((d) => (
          <StoneKey
            key={d}
            icon={ICON[d]}
            width={KEY_W}
            height={KEY_H}
            label={t(`play.move.${d}`)}
            onPress={() => onMove(d)}
            testID={`dpad-${d}`}
            style={[styles.key, pos[d]]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginTop: 10 },
  pad: { width: KEY_W * 3 + GAP * 2, height: KEY_H * 2.6 },
  key: { position: 'absolute' },
});
