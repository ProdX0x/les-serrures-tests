import { parseLevel } from '../engine';
import { solve } from '../solver';
import { getLevel } from '@/data';

// Seuil repris de useGame (le hook importe React Native, inutile ici).
const DEAD_CHECK_LIMIT = 60_000;

describe('détection des impasses', () => {
  it('reconnaît la porte bouchée signalée en 4-2 (cercle à gauche, carré dessous)', () => {
    const s = parseLevel(getLevel('4-2')!);
    const pos: [number, number][] = [
      [5, 0],
      [0, 3],
      [6, 1],
    ];
    s.shapes.forEach((f, i) => {
      f.x = pos[i][0];
      f.y = pos[i][1];
    });
    s.cube = [3, 3];
    const r = solve(s, DEAD_CHECK_LIMIT);
    expect(r.path).toBeNull();
    expect(r.truncated).toBe(false);
  });

  it("ne crie jamais à l'impasse au départ d'un niveau", () => {
    for (const id of ['1-1', '2-3', '3-4', '4-2', '5-5']) {
      const r = solve(parseLevel(getLevel(id)!), DEAD_CHECK_LIMIT);
      expect(r.path !== null || r.truncated).toBe(true);
    }
  });
});
