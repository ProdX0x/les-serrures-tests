/**
 * Génère src/data/daily.json : une « Porte du jour » par date, vérifiée par le solveur.
 * Usage : npx tsx scripts/gen-daily.ts <date de début AAAA-MM-JJ> <nombre de jours>
 */
import { writeFileSync } from 'node:fs';
import { parseLevel, type LevelData } from '../src/domain/engine';
import { solve } from '../src/domain/solver';

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const start = process.argv[2] ?? '2026-12-19';
const days = Number(process.argv[3] ?? 400);
const rand = mulberry32(20261219);
const pick = (n: number) => Math.floor(rand() * n);

// Règle du jour selon le jour de la semaine (0 = dimanche) : le week-end combine tout.
const RULES = [5, 1, 2, 3, 4, 2, 5];

function candidate(world: number): Omit<LevelData, 'id' | 'min'> {
  const w = 5 + pick(2),
    h = 5 + pick(2);
  const g = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  const free = () => {
    for (;;) {
      const x = pick(w),
        y = pick(h);
      if (g[y][x] === '.') return [x, y] as const;
    }
  };
  const walls = 3 + pick(3);
  for (let i = 0; i < walls; i++) {
    const [x, y] = free();
    g[y][x] = '#';
  }
  const [cx, cy] = free();
  g[cy][cx] = 'C';
  const [dx, dy] = free();
  g[dy][dx] = 'D';
  const nShapes = world >= 3 ? 3 + pick(2) : 3;
  const refuse = world === 2 || world === 5;
  const ph: number[] = [];
  for (let i = 0; i < nShapes; i++) {
    const [x, y] = free();
    const r = refuse && (i === 0 || rand() < 0.4);
    g[y][x] = r ? 'r' : 'o';
  }
  // l'ordre de lecture des formes fixe l'ordre des phases
  for (const row of g) for (const c of row) if (c === 'r') ph.push(pick(6));
  const push = world >= 3;
  const T = push ? 3 + pick(4) : 7 + pick(7);
  return { world, map: g.map((r) => r.join('')), T, push, ...(ph.length ? { ph } : {}) };
}

const out: LevelData[] = [];
const d0 = new Date(start + 'T12:00:00Z');
for (let i = 0; i < days; i++) {
  const d = new Date(d0.getTime() + i * 86400000);
  const date = d.toISOString().slice(0, 10);
  const world = RULES[d.getUTCDay()];
  for (let tries = 0; ; tries++) {
    const c = candidate(world);
    const res = solve(parseLevel({ ...c, id: '', min: 0 }), 150_000);
    const len = res.path?.length ?? 0;
    if (res.path && len >= 12 && len <= 26) {
      out.push({ id: `daily-${date}`, ...c, min: len });
      break;
    }
    if (tries > 5000) throw new Error('Aucun niveau trouvé pour ' + date);
  }
}
writeFileSync('src/data/daily.json', JSON.stringify(out) + '\n');
console.log(
  out.length,
  'portes du jour',
  out
    .slice(0, 7)
    .map((l) => `${l.id}:${l.world}:${l.min}`)
    .join(' '),
);
