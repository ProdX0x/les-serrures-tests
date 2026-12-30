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
  /** Courroies cachées : les liens existent mais ne sont pas dessinés (portes 17 et plus). */
  cachees?: boolean;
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

/**
 * Inverse, modulo K, de la matrice des gestes (colonne i = effet d'un cran de l'anneau i),
 * ou null si elle n'est pas inversible. Les gestes s'additionnent et commutent :
 * quand la matrice est inversible, il existe un seul nombre de crans (modulo K) par anneau
 * qui ouvre la porte, et la solution la plus courte s'en déduit sans exploration.
 */
function inverseModK(L: Level): number[][] | null {
  const n = L.rings.length;
  const K = L.K;
  const m = (x: number) => ((x % K) + K) % K;
  // A[j][i] = moves[i][j], augmentée de l'identité.
  const A = Array.from({ length: n }, (_, j) => [
    ...L.moves.map((v) => m(v[j])),
    ...Array.from({ length: n }, (_, c) => (c === j ? 1 : 0)),
  ]);
  const inv = (a: number) => {
    for (let x = 1; x < K; x++) if ((a * x) % K === 1) return x;
    return -1;
  };
  for (let col = 0; col < n; col++) {
    let p = -1;
    for (let r = col; r < n; r++)
      if (inv(A[r][col]) > 0) {
        p = r;
        break;
      }
    if (p < 0) return null;
    [A[col], A[p]] = [A[p], A[col]];
    const f = inv(A[col][col]);
    A[col] = A[col].map((x) => m(x * f));
    for (let r = 0; r < n; r++)
      if (r !== col && A[r][col]) {
        const g = A[r][col];
        A[r] = A[r].map((x, c) => m(x - g * A[col][c]));
      }
  }
  return A.map((row) => row.slice(n));
}

/** K = p^e (p premier) : renvoie p, sinon null. */
function basePremiere(K: number): number | null {
  let p = 2;
  while (K % p) p++;
  let k = K;
  while (k % p === 0) k /= p;
  return k === 1 ? p : null;
}

/**
 * Plus courte solution quand la matrice des gestes n'est pas inversible (K puissance d'un premier).
 * Les gestes commutent : ouvrir la porte = trouver c (crans par anneau) avec A·c ≡ −s (mod K),
 * de coût Σ min(c, K − c) le plus petit. Échelonnement modulo K (pivot de plus petite valuation),
 * puis énumération des seules solutions du système (peu nombreuses) : aucune exploration des états.
 */
function preparerSysteme(L: Level, p: number) {
  const n = L.rings.length;
  const K = L.K;
  const m = (x: number) => ((x % K) + K) % K;
  const val = (x: number) => {
    let v = 0;
    while (x % p === 0) {
      x /= p;
      v++;
    }
    return v;
  };
  const invUnite = (a: number) => {
    for (let x = 1; x < K; x++) if ((a * x) % K === 1) return x;
    return 1;
  };
  // Lignes = états des anneaux, colonnes = gestes ; T = transformation des lignes (appliquée au second membre).
  const A: number[][] = Array.from({ length: n }, (_, j) => L.moves.map((v) => m(v[j])));
  const T: number[][] = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, c) => (c === j ? 1 : 0)));
  const pivots: { ligne: number; col: number; pv: number }[] = [];
  const libres = new Set(Array.from({ length: n }, (_, i) => i));
  for (let ligne = 0; ligne < n; ligne++) {
    let best: { r: number; c: number; v: number } | null = null;
    for (let r = ligne; r < n; r++)
      for (const c of libres)
        if (A[r][c]) {
          const v = val(A[r][c]);
          if (!best || v < best.v) best = { r, c, v };
        }
    if (!best) break;
    [A[ligne], A[best.r]] = [A[best.r], A[ligne]];
    [T[ligne], T[best.r]] = [T[best.r], T[ligne]];
    const pv = Math.pow(p, best.v);
    const u = invUnite(A[ligne][best.c] / pv);
    A[ligne] = A[ligne].map((x) => m(x * u));
    T[ligne] = T[ligne].map((x) => m(x * u));
    for (let r = ligne + 1; r < n; r++)
      if (A[r][best.c]) {
        const t = A[r][best.c] / pv;
        A[r] = A[r].map((x, c) => m(x - t * A[ligne][c]));
        T[r] = T[r].map((x, c) => m(x - t * T[ligne][c]));
      }
    pivots.push({ ligne, col: best.c, pv });
    libres.delete(best.c);
  }
  return { n, K, m, A, T, pivots, libres: [...libres] };
}

function plusCourte(sys: ReturnType<typeof preparerSysteme>, s: number[]): number[] | null {
  const { n, K, m, A, T, pivots, libres } = sys;
  const b = T.map((row) => m(row.reduce((a, x, j) => a - x * s[j], 0)));
  const cout = (x: number) => Math.min(x, K - x);
  const c = new Array<number>(n).fill(0);
  let meilleur: number[] | null = null;
  let meilleurCout = Infinity;
  const pivotsInverses = [...pivots].reverse();
  const viaPivots = (k: number, acc: number) => {
    if (acc >= meilleurCout) return;
    if (k === pivotsInverses.length) {
      meilleur = c.slice();
      meilleurCout = acc;
      return;
    }
    const { ligne, col, pv } = pivotsInverses[k];
    let r = b[ligne];
    for (let j = 0; j < n; j++) if (j !== col) r -= A[ligne][j] * c[j];
    r = m(r);
    if (r % pv) return;
    for (let t = 0; t < pv; t++) {
      c[col] = r / pv + t * (K / pv);
      viaPivots(k + 1, acc + cout(c[col]));
    }
    c[col] = 0;
  };
  const viaLibres = (k: number, acc: number) => {
    if (k === libres.length) return viaPivots(0, acc);
    for (let x = 0; x < K; x++) {
      c[libres[k]] = x;
      viaLibres(k + 1, acc + cout(x));
    }
    c[libres[k]] = 0;
  };
  // Lignes sans pivot : le second membre doit y être nul (état atteignable).
  for (let r = pivots.length; r < n; r++) if (b[r]) return null;
  viaLibres(0, 0);
  return meilleur;
}

/**
 * Solveur du prochain bon geste, instantané sur toutes les portes.
 * Matrice inversible : une seule solution, calcul direct. Sinon : plus courte solution du système (mod K).
 */
export function solveur(L: Level): (s: number[]) => { i: number; dir: 1 | -1 } | null {
  const K = L.K;
  const Ainv = inverseModK(L);
  if (Ainv) {
    return (s) => {
      // c = A⁻¹ · (−s) : nombre de crans (sens +1) à donner à chaque anneau.
      for (let i = 0; i < Ainv.length; i++) {
        const c = ((Ainv[i].reduce((a, x, j) => a - x * s[j], 0) % K) + K) % K;
        if (c) return { i, dir: c <= K / 2 ? 1 : -1 };
      }
      return null;
    };
  }
  const p = basePremiere(K);
  if (p) {
    const sys = preparerSysteme(L, p);
    return (s) => {
      const c = plusCourte(sys, s);
      if (!c) return null;
      const i = c.findIndex((x) => x !== 0);
      return i < 0 ? null : { i, dir: c[i] <= K / 2 ? 1 : -1 };
    };
  }
  let d: Int8Array | null = null;
  return (s) => {
    if (!d) d = bfs(L);
    return hint(L, s, d);
  };
}
