// Règles du jeu v8 « La porte », reprises telles quelles.
// Une serrure = anneaux concentriques à une encoche. Elle s'ouvre quand toutes ses encoches sont en haut (position 0).
// s[i] = position de l'encoche de l'anneau i, en crans dans le sens antihoraire depuis le haut.
// Courroies [a, b, m] : tourner l'anneau a entraîne l'anneau b de m crans.

export interface LevelData {
  name: string;
  K: number;
  locks: number[];
  links: [number, number, number][];
  start: number[];
  min: number;
}
export interface Ring {
  lock: number;
  k: number; // 0 = anneau intérieur
}
export interface Level extends LevelData {
  rings: Ring[];
  moves: number[][];
}

export function prep(d: LevelData): Level {
  const rings: Ring[] = [];
  d.locks.forEach((n, lock) => {
    for (let k = 0; k < n; k++) rings.push({ lock, k });
  });
  const moves = rings.map((_, i) => {
    const v = new Array(rings.length).fill(0);
    v[i] = 1;
    for (const [a, b, m] of d.links) if (a === i) v[b] += m;
    return v;
  });
  return { ...d, rings, moves };
}

export function apply(L: Level, s: number[], i: number, dir: 1 | -1): number[] {
  const v = L.moves[i];
  return s.map((x, j) => (((x + dir * v[j]) % L.K) + L.K) % L.K);
}

export function openLocks(L: Level, s: number[]): boolean[] {
  const o = L.locks.map(() => true);
  L.rings.forEach((r, i) => {
    if (s[i] !== 0) o[r.lock] = false;
  });
  return o;
}

const enc = (L: Level, s: number[]) => s.reduce((c, x) => c * L.K + x, 0);
function dec(L: Level, c: number): number[] {
  const s = new Array(L.rings.length);
  for (let i = s.length - 1; i >= 0; i--) {
    s[i] = c % L.K;
    c = Math.floor(c / L.K);
  }
  return s;
}

/** Distances depuis l'état résolu (chaque geste a son inverse). */
export function bfs(L: Level): Int8Array {
  const n = L.rings.length;
  const N = Math.pow(L.K, n);
  const d = new Int8Array(N).fill(-1);
  d[0] = 0;
  const q = new Int32Array(N);
  let h = 0;
  let t = 0;
  q[t++] = 0;
  while (h < t) {
    const c = q[h++];
    const s = dec(L, c);
    for (let i = 0; i < n; i++)
      for (const dir of [1, -1] as const) {
        const e = enc(L, apply(L, s, i, dir));
        if (d[e] < 0) {
          d[e] = d[c] + 1;
          q[t++] = e;
        }
      }
  }
  return d;
}

/** Le geste qui rapproche de l'ouverture. */
export function hint(L: Level, s: number[], d: Int8Array): { i: number; dir: 1 | -1 } | null {
  const c = d[enc(L, s)];
  for (let i = 0; i < L.rings.length; i++)
    for (const dir of [-1, 1] as const) {
      const e = enc(L, apply(L, s, i, dir));
      if (d[e] >= 0 && d[e] < c) return { i, dir };
    }
  return null;
}
