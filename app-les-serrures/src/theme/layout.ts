import { useWindowDimensions } from 'react-native';

/**
 * Grand écran (iPad, tablette Android) : le plus petit côté atteint 600 pt.
 * Le contenu reste dans une colonne centrée (largeur de lecture confortable, comme les apps Apple),
 * le décor occupe tout l'écran, et les textes grandissent un peu pour la distance de lecture.
 */
export const TABLET_MIN_SIDE = 600;
export const COLUMN_MAX = 760;
export const TABLET_TEXT_SCALE = 1.15;

export function isTabletSize(width: number, height: number): boolean {
  return Math.min(width, height) >= TABLET_MIN_SIDE;
}

export function useIsTablet(): boolean {
  const { width, height } = useWindowDimensions();
  return isTabletSize(width, height);
}

/** Style de la colonne de contenu : pleine largeur sur téléphone, centrée et bornée sur tablette. */
export const column = { width: '100%', maxWidth: COLUMN_MAX, alignSelf: 'center' } as const;
