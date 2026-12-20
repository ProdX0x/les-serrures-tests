import { LEVELS } from '@/data';
import { boardLayout, cellAt } from '../boardLayout';

// Zones de plateau typiques (points) : petit iPhone, iPhone standard, grand iPhone.
const AREAS = [
  { w: 343, h: 300 },
  { w: 370, h: 420 },
  { w: 408, h: 520 },
];

const sizes = [...new Set(LEVELS.map((l) => `${l.map[0].length}x${l.map.length}`))].map((s) =>
  s.split('x').map(Number),
);

describe('boardLayout / cellAt', () => {
  it.each(AREAS)('le centre de chaque case renvoie cette case ($w×$h)', ({ w, h }) => {
    for (const [cols, rows] of sizes) {
      const l = boardLayout(w, h, cols, rows);
      expect(l.frameW).toBeLessThanOrEqual(w + 0.001);
      expect(l.frameH).toBeLessThanOrEqual(h + 0.001);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const px = l.originX + (x + 0.5) * l.cell;
          const py = l.originY + (y + 0.5) * l.cell;
          expect(cellAt(l, cols, rows, px, py)).toEqual([x, y]);
        }
    }
  });

  it('hors des cases (cadre ou vide) ne renvoie rien', () => {
    const l = boardLayout(370, 420, 5, 5);
    expect(cellAt(l, 5, 5, l.originX - 1, l.originY + 10)).toBeNull();
    expect(cellAt(l, 5, 5, l.originX + 5 * l.cell + 1, l.originY + 10)).toBeNull();
  });

  it('reproduit exactement le calcul historique (marge 6 %)', () => {
    const w = 370;
    const h = 420;
    const pad = Math.round(Math.min(w, h) * 0.06);
    const cell = Math.floor(Math.min((w - pad * 2) / 7, (h - pad * 2) / 6));
    const l = boardLayout(w, h, 7, 6);
    expect(l.pad).toBe(pad);
    expect(l.cell).toBe(cell);
    expect(l.originX).toBe((w - (cell * 7 + pad * 2)) / 2 + pad);
  });
});
