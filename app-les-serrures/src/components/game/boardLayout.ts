/**
 * Géométrie du plateau, partagée par le dessin (Board.tsx) et le toucher (play/[id].tsx).
 * Une seule source : si le cadre change, le dessin et les cases touchées bougent ensemble.
 */

/** Marge autour des cases (cadre), en fraction du plus petit côté de la zone. */
export const BOARD_PAD_RATIO = 0.06;

export interface BoardLayout {
  /** Marge entre le bord du cadre et la première case. */
  pad: number;
  /** Côté d'une case, en points entiers. */
  cell: number;
  /** Taille du cadre complet (cases + marges). */
  frameW: number;
  frameH: number;
  /** Coin haut-gauche du cadre dans la zone. */
  frameX: number;
  frameY: number;
  /** Coin haut-gauche de la première case dans la zone. */
  originX: number;
  originY: number;
}

export function boardLayout(width: number, height: number, cols: number, rows: number): BoardLayout {
  const pad = Math.round(Math.min(width, height) * BOARD_PAD_RATIO);
  const cell = Math.max(1, Math.floor(Math.min((width - pad * 2) / cols, (height - pad * 2) / rows)));
  const frameW = cell * cols + pad * 2;
  const frameH = cell * rows + pad * 2;
  const frameX = (width - frameW) / 2;
  const frameY = (height - frameH) / 2;
  return { pad, cell, frameW, frameH, frameX, frameY, originX: frameX + pad, originY: frameY + pad };
}

/** Case touchée à la position (x, y) de la zone, ou null hors des cases. */
export function cellAt(l: BoardLayout, cols: number, rows: number, x: number, y: number): [number, number] | null {
  const cx = Math.floor((x - l.originX) / l.cell);
  const cy = Math.floor((y - l.originY) / l.cell);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return null;
  return [cx, cy];
}
