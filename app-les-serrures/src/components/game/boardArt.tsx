import { Group, Image, useImage, type SkImage } from '@shopify/react-native-skia';

/**
 * Images peintes du plateau (dalles, blocs, porte, cube, cadre).
 * Chaque image peut manquer (chargement en cours) : le plateau retombe alors sur le dessin par le code.
 */
export function useBoardArt() {
  const dalles = [
    useImage(require('@/assets/images/plateau/dalle-1.webp')),
    useImage(require('@/assets/images/plateau/dalle-2.webp')),
    useImage(require('@/assets/images/plateau/dalle-3.webp')),
    useImage(require('@/assets/images/plateau/dalle-4.webp')),
  ];
  const blocs = [
    useImage(require('@/assets/images/plateau/bloc-a.webp')),
    useImage(require('@/assets/images/plateau/bloc-b.webp')),
    useImage(require('@/assets/images/plateau/bloc-c.webp')),
  ];
  const porte = useImage(require('@/assets/images/plateau/porte.webp'));
  const cube = useImage(require('@/assets/images/plateau/cube.webp'));
  const coin = useImage(require('@/assets/images/plateau/cadre-coin.webp'));
  const bordH = useImage(require('@/assets/images/plateau/cadre-bord-h.webp'));
  const bordV = useImage(require('@/assets/images/plateau/cadre-bord-v.webp'));
  return {
    dalles: dalles.every(Boolean) ? (dalles as SkImage[]) : null,
    blocs: blocs.every(Boolean) ? (blocs as SkImage[]) : null,
    porte,
    cube,
    cadre: coin && bordH && bordV ? { coin, bordH, bordV } : null,
  };
}

export type BoardArt = ReturnType<typeof useBoardArt>;

/** Variante stable d'une case, toujours la même pour une position donnée. */
export const variantAt = (x: number, y: number, n: number) => (x * 7 + y * 13 + ((x * y) % 5)) % n;

/** Épaisseur de la bande du cadre dans l'image source (px sur 1167). */
const BAND = 45;
const CORNER = 130;

/**
 * Cadre peint, découpé en 9 morceaux : 4 coins (un seul coin, retourné), bords étirés.
 * band : épaisseur voulue de la bande métallique, en points.
 */
export function PaintedFrame({
  w,
  h,
  band,
  art,
}: {
  w: number;
  h: number;
  band: number;
  art: NonNullable<BoardArt['cadre']>;
}) {
  const k = band / BAND;
  const c = CORNER * k;
  const midW = Math.max(0, w - c * 2);
  const midH = Math.max(0, h - c * 2);
  const corner = (sx: 1 | -1, sy: 1 | -1, key: string) => (
    <Group
      key={key}
      transform={[{ translateX: sx === 1 ? 0 : w }, { translateY: sy === 1 ? 0 : h }, { scaleX: sx }, { scaleY: sy }]}>
      <Image image={art.coin} x={0} y={0} width={c} height={c} fit="fill" />
    </Group>
  );
  return (
    <Group>
      {corner(1, 1, 'tl')}
      {corner(-1, 1, 'tr')}
      {corner(1, -1, 'bl')}
      {corner(-1, -1, 'br')}
      <Image image={art.bordH} x={c} y={0} width={midW} height={c} fit="fill" />
      <Group transform={[{ translateY: h }, { scaleY: -1 }]}>
        <Image image={art.bordH} x={c} y={0} width={midW} height={c} fit="fill" />
      </Group>
      <Image image={art.bordV} x={0} y={c} width={c} height={midH} fit="fill" />
      <Group transform={[{ translateX: w }, { scaleX: -1 }]}>
        <Image image={art.bordV} x={0} y={c} width={c} height={midH} fit="fill" />
      </Group>
    </Group>
  );
}
