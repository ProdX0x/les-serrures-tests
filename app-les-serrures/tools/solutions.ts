/**
 * Calcule et enregistre un plus court chemin (champ « sol ») pour chaque porte, afin que
 * l'indice du jeu soit instantané. Vérifie au passage que sa longueur égale le record « min ».
 * Usage : npx tsx tools/solutions.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseLevel, type LevelData } from '../src/domain/engine';
import { encodeSolution, solve } from '../src/domain/solver';

for (const file of ['src/data/levels.json', 'src/data/daily.json']) {
  const levels = JSON.parse(readFileSync(file, 'utf8')) as LevelData[];
  for (const l of levels) {
    const r = solve(parseLevel(l), 2_000_000);
    if (!r.path || r.path.length !== l.min) throw new Error(`${l.id} : chemin ${r.path?.length ?? 'absent'} ≠ min ${l.min}`);
    l.sol = encodeSolution(r.path);
  }
  // levels.json reste lisible ; daily.json (400 portes) reste compact
  writeFileSync(file, file.endsWith('daily.json') ? JSON.stringify(levels) : JSON.stringify(levels, null, 1) + '\n');
  console.log(file, levels.length, 'portes');
}
