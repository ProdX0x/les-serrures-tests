import levels from '@/data/levels.json';
import { apply, bfs, hint, openLocks, prep, solveur, type LevelData } from '@/domain/engine';

const portes = levels as unknown as LevelData[];
const ouverte = (o: boolean[]) => o.every(Boolean);

describe('règles de base', () => {
  const L = prep({ name: 't', K: 8, locks: [2, 1], links: [[0, 2, 3]], start: [0, 0, 0], min: 0 });

  it('crée un anneau par encoche, serrure par serrure', () => {
    expect(L.rings).toEqual([
      { lock: 0, k: 0 },
      { lock: 0, k: 1 },
      { lock: 1, k: 0 },
    ]);
  });

  it('un geste tourne son anneau et entraîne la courroie', () => {
    expect(apply(L, [0, 0, 0], 0, 1)).toEqual([1, 0, 3]);
    expect(apply(L, [0, 0, 0], 1, 1)).toEqual([0, 1, 0]);
  });

  it('tourne modulo K dans les deux sens', () => {
    expect(apply(L, [0, 0, 0], 0, -1)).toEqual([7, 0, 5]);
    expect(apply(L, [7, 0, 5], 0, 1)).toEqual([0, 0, 0]);
  });

  it('une serrure ne s’ouvre que si toutes ses encoches sont en haut', () => {
    expect(openLocks(L, [0, 0, 0])).toEqual([true, true]);
    expect(openLocks(L, [0, 1, 0])).toEqual([false, true]);
    expect(openLocks(L, [0, 0, 4])).toEqual([true, false]);
  });
});

describe('les 36 portes', () => {
  it('il y a 36 portes bien formées', () => {
    expect(portes).toHaveLength(36);
    for (const d of portes) {
      const n = d.locks.reduce((a, b) => a + b, 0);
      expect(d.start).toHaveLength(n);
      for (const [a, b] of d.links) {
        expect(a).toBeGreaterThanOrEqual(0);
        expect(b).toBeLessThan(n);
        expect(a).not.toBe(b);
      }
      expect(d.start.every((x) => Number.isInteger(x) && x >= 0 && x < d.K)).toBe(true);
    }
  });

  it.each(portes.map((d, i) => [i + 1, d] as const))(
    'porte %i : fermée au départ, le solveur l’ouvre en « min » gestes',
    (_n, d) => {
      const L = prep(d);
      expect(ouverte(openLocks(L, d.start))).toBe(false);
      const coup = solveur(L);
      let s = d.start;
      let gestes = 0;
      for (let g = coup(s); g; g = coup(s)) {
        s = apply(L, s, g.i, g.dir);
        gestes++;
        expect(gestes).toBeLessThanOrEqual(d.min);
      }
      expect(ouverte(openLocks(L, s))).toBe(true);
      expect(gestes).toBe(d.min);
    },
  );

  it.each(portes.map((d, i) => [i + 1, d] as const).filter(([, d]) => Math.pow(d.K, d.start.length) <= 40_000))(
    'porte %i : « min » est bien le plus court (exploration complète)',
    (_n, d) => {
      const L = prep(d);
      const dist = bfs(L);
      const code = d.start.reduce((c, x) => c * d.K + x, 0);
      expect(dist[code]).toBe(d.min);
      // L'indice rapproche toujours de l'ouverture.
      let s = d.start;
      for (let g = hint(L, s, dist); g; g = hint(L, s, dist)) s = apply(L, s, g.i, g.dir);
      expect(ouverte(openLocks(L, s))).toBe(true);
    },
  );
});

describe('indice', () => {
  it.each(portes.map((d, i) => [i + 1, d] as const))('porte %i : l’indice est instantané (moins de 50 ms)', (_n, d) => {
    const t0 = performance.now();
    const coup = solveur(prep(d));
    coup(d.start);
    expect(performance.now() - t0).toBeLessThan(50);
  });

  it.each([12, 13])('porte %i (courroies non réversibles) : l’indice suit toujours le plus court chemin', (n) => {
    const d = portes[n - 1];
    const L = prep(d);
    const dist = bfs(L);
    const coup = solveur(L);
    let graine = 7;
    const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) {
      let s = d.start;
      for (let g = 0; g < 25; g++) s = apply(L, s, Math.floor(hasard() * s.length), hasard() < 0.5 ? 1 : -1);
      const attendu = dist[s.reduce((c, x) => c * d.K + x, 0)];
      let gestes = 0;
      for (let g = coup(s); g; g = coup(s)) {
        s = apply(L, s, g.i, g.dir);
        gestes++;
      }
      expect(ouverte(openLocks(L, s))).toBe(true);
      expect(gestes).toBe(attendu);
    }
  });
});
