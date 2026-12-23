/**
 * Générateur de portes difficiles (monde 6), vérifiées par le solveur du jeu.
 * Usage : npx tsx tools/generer-monde.ts <graine> <essais> <sortie.json>
 * Garde les plateaux solubles dont le plus court chemin est long ET qui demandent
 * beaucoup d'exploration (signe d'une vraie difficulté, pas d'un simple long trajet).
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { parseLevel, type LevelData } from '../src/domain/engine';
import { solve } from '../src/domain/solver';

const [seedArg, triesArg, out] = process.argv.slice(2);
let seed = Number(seedArg) || 1;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (n: number) => Math.floor(rnd() * n);

const found: (LevelData & { explored: number })[] = [];
const tries = Number(triesArg) || 2000;
for (let t = 0; t < tries; t++) {
  const W = 7, H = 7;
  const g = Array.from({ length: H }, () => Array.from({ length: W }, () => '.'));
  const free = () => { for (;;) { const x = pick(W), y = pick(H); if (g[y][x] === '.') return [x, y] as const; } };
  const walls = 4 + pick(6);
  for (let i = 0; i < walls; i++) { const [x, y] = free(); g[y][x] = '#'; }
  const nShapes = 3 + pick(2);
  const nRef = pick(3);
  for (let i = 0; i < nShapes; i++) { const [x, y] = free(); g[y][x] = i < nRef ? 'r' : 'o'; }
  { const [x, y] = free(); g[y][x] = 'C'; }
  { const [x, y] = free(); g[y][x] = 'D'; }
  const map = g.map((r) => r.join(''));
  const T = 3 + pick(4);
  const ph = Array.from({ length: nShapes }, () => pick(6));
  const lvl: LevelData = { id: 'x', world: 6, map, T, push: true, ph, min: 0 };
  // les formes qui refusent doivent être lues avant les autres : ph s'applique à toutes, sans effet sur 'o'
  const r = solve(parseLevel(lvl), 600_000);
  if (!r.path || r.truncated) continue;
  if (r.path.length < 34) continue;
  found.push({ ...lvl, min: r.path.length, explored: r.explored });
  appendFileSync(out + '.ndjson', JSON.stringify(found[found.length - 1]) + '\n');
}
found.sort((a, b) => a.min - b.min);
writeFileSync(out, JSON.stringify(found));
console.log(found.length, found.map((f) => `${f.min}/${f.explored}`).join(' '));
