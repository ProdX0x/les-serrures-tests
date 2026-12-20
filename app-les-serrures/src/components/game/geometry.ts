import { Skia, type SkPath } from '@shopify/react-native-skia';

export type ShapeKind = 'circle' | 'triangle' | 'square' | 'diamond' | 'hexagon';

const KINDS: ShapeKind[] = ['circle', 'triangle', 'square', 'diamond', 'hexagon'];

export function shapeKind(index: number): ShapeKind {
  return KINDS[index % KINDS.length];
}

/** Contour d'une forme centrée en (0,0), de rayon r. */
export function shapePath(kind: ShapeKind, r: number): SkPath {
  const p = Skia.PathBuilder.Make();
  switch (kind) {
    case 'circle':
      p.addCircle(0, 0, r);
      break;
    case 'triangle': {
      const h = r * 1.08;
      p.moveTo(0, -h);
      p.lineTo(h * 0.95, h * 0.72);
      p.lineTo(-h * 0.95, h * 0.72);
      p.close();
      break;
    }
    case 'square':
      p.addRRect(Skia.RRectXY(Skia.XYWHRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7), r * 0.12, r * 0.12));
      break;
    case 'diamond':
      p.moveTo(0, -r * 1.1);
      p.lineTo(r * 1.05, 0);
      p.lineTo(0, r * 1.1);
      p.lineTo(-r * 1.05, 0);
      p.close();
      break;
    case 'hexagon':
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        if (i === 0) p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      p.close();
      break;
  }
  return p.build();
}

/** Porte en arc (haut arrondi), dans un rectangle. */
export function archPath(x: number, y: number, w: number, h: number): SkPath {
  const p = Skia.PathBuilder.Make();
  const r = w / 2;
  p.moveTo(x, y + h);
  p.lineTo(x, y + r);
  p.arcToOval(Skia.XYWHRect(x, y, w, w), 180, 180, false);
  p.lineTo(x + w, y + h);
  p.close();
  return p.build();
}

/** Fissures d'un bloc de pierre, déterminées par sa position (toujours les mêmes). */
export function crackPath(x: number, y: number, s: number, seed: number): SkPath {
  const p = Skia.PathBuilder.Make();
  let n = seed * 9301 + 49297;
  const rnd = () => {
    n = (n * 9301 + 49297) % 233280;
    return n / 233280;
  };
  const sx = x + s * (0.2 + rnd() * 0.3);
  const sy = y + s * (0.15 + rnd() * 0.2);
  p.moveTo(sx, sy);
  let cx = sx;
  let cy = sy;
  for (let i = 0; i < 3; i++) {
    cx += s * (0.08 + rnd() * 0.15);
    cy += s * (0.1 + rnd() * 0.12);
    p.lineTo(cx, cy);
  }
  p.moveTo(x + s * (0.6 + rnd() * 0.2), y + s * 0.62);
  p.lineTo(x + s * (0.75 + rnd() * 0.1), y + s * (0.78 + rnd() * 0.1));
  return p.build();
}
