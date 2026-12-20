/**
 * Construit src/data/levels.json à partir de la v4 de référence (lecture seule)
 * et des niveaux d'introduction. Recalcule le record de chaque niveau avec le solveur.
 * Usage : npx tsx scripts/build-levels.ts <chemin vers levels.json v4>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseLevel, type LevelData } from '../src/domain/engine';
import { solve } from '../src/domain/solver';

interface V4Level {
  world: number;
  map: string[];
  T: number;
  push: number;
  ph?: number[];
  min: number;
}

const src = process.argv[2];
if (!src) throw new Error('Chemin du levels.json v4 manquant');
const v4: V4Level[] = JSON.parse(readFileSync(src, 'utf8'));

const intro: Omit<LevelData, 'id' | 'min'>[] = [
  { world: 1, map: ['C.o..', '....D'], T: 20, push: false },
  { world: 1, map: ['o....', '..C..', '....o', 'D....'], T: 14, push: false },
];

const all: Omit<LevelData, 'id' | 'min'>[] = [
  ...intro,
  ...v4.map((l) => ({ world: l.world, map: l.map, T: l.T, push: !!l.push, ...(l.ph ? { ph: l.ph } : {}) })),
];

const perWorld: Record<number, number> = {};
const out: LevelData[] = all.map((l) => {
  perWorld[l.world] = (perWorld[l.world] ?? 0) + 1;
  const res = solve(parseLevel({ ...l, id: '', min: 0 }));
  if (!res.path) throw new Error(`Niveau insoluble : monde ${l.world}`);
  return { id: `${l.world}-${perWorld[l.world]}`, ...l, min: res.path.length };
});
writeFileSync('src/data/levels.json', JSON.stringify(out, null, 1) + '\n');
console.log(out.map((l) => `${l.id}:${l.min}`).join(' '));
