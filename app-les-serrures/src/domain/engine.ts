/**
 * Moteur des Serrures (logique pure, sans React).
 *
 * Cases du plan : '#' mur, 'C' cube (le joueur), 'D' porte, 'o' forme, 'r' forme qui refuse par moments, '.' dalle.
 * - Toucher une forme éteinte l'allume pour T pas.
 * - Une forme allumée non reliée peut être poussée (si le niveau autorise la poussée).
 * - Deux formes allumées voisines se relient : allumées pour toujours, et ancrées (on ne peut plus les pousser).
 * - Une forme qui refuse ne peut être touchée pendant ses phases de refus (3 pas sur 6) ; reliée, elle ne refuse plus.
 * - La porte s'ouvre si toutes les formes sont allumées en même temps.
 */

export type Dir = 'up' | 'down' | 'left' | 'right';
export type Move = Dir | 'wait';

export const DIRS: Readonly<Record<Dir, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export const ALL_MOVES: readonly Move[] = ['up', 'down', 'left', 'right', 'wait'];

export interface LevelData {
  id: string;
  world: number;
  map: string[];
  /** Durée d'allumage d'une forme, en pas. */
  T: number;
  /** Les formes allumées peuvent être poussées. */
  push: boolean;
  /** Décalage de phase de chaque forme qui refuse (dans l'ordre de lecture des formes). */
  ph?: number[];
  /** Nombre minimal de pas, calculé par le solveur. */
  min: number;
  /** Un plus court chemin (U, D, L, R, W = attendre), calculé hors ligne : l'indice est instantané. */
  sol?: string;
}

export interface Shape {
  x: number;
  y: number;
  /** Forme qui refuse par moments. */
  refuser: boolean;
  phase: number;
  /** Pas restants avant extinction (0 = éteinte). */
  timer: number;
  linked: boolean;
}

export type Status = 'play' | 'hurt' | 'win';

export interface GameState {
  w: number;
  h: number;
  walls: boolean[][];
  cube: [number, number];
  door: [number, number];
  shapes: Shape[];
  step: number;
  T: number;
  push: boolean;
  status: Status;
  /** Index de la forme blessée quand status = 'hurt'. */
  hurt: number;
}

export type MoveEvent = 'move' | 'wait' | 'light' | 'push' | 'link' | 'blocked' | 'door' | 'hurt' | 'win' | 'over';

export const REFUSE_PERIOD = 3;

export function parseLevel(level: LevelData): GameState {
  let cube: [number, number] = [0, 0];
  let door: [number, number] = [0, 0];
  const shapes: Shape[] = [];
  const walls = level.map.map((row, y) =>
    [...row].map((ch, x) => {
      if (ch === 'C') cube = [x, y];
      if (ch === 'D') door = [x, y];
      if (ch === 'o' || ch === 'r') {
        shapes.push({
          x,
          y,
          refuser: ch === 'r',
          phase: level.ph?.[shapes.length] ?? 0,
          timer: 0,
          linked: false,
        });
      }
      return ch === '#';
    }),
  );
  return {
    w: level.map[0].length,
    h: level.map.length,
    walls,
    cube,
    door,
    shapes,
    step: 0,
    T: level.T,
    push: level.push,
    status: 'play',
    hurt: -1,
  };
}

export function isLit(f: Shape): boolean {
  return f.timer > 0 || f.linked;
}

export function refuses(s: GameState, f: Shape): boolean {
  return f.refuser && !f.linked && Math.floor((s.step + f.phase) / REFUSE_PERIOD) % 2 === 1;
}

/** Pas restants avant que la forme change d'humeur (accepte ↔ refuse). */
export function stepsUntilMoodChange(s: GameState, f: Shape): number {
  return REFUSE_PERIOD - ((s.step + f.phase) % REFUSE_PERIOD);
}

export function shapeAt(s: GameState, x: number, y: number): number {
  return s.shapes.findIndex((f) => f.x === x && f.y === y);
}

function inside(s: GameState, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < s.w && y < s.h;
}

function isFree(s: GameState, x: number, y: number): boolean {
  return inside(s, x, y) && !s.walls[y][x] && shapeAt(s, x, y) < 0 && !(x === s.door[0] && y === s.door[1]);
}

export function allLit(s: GameState): boolean {
  return s.shapes.every(isLit);
}

export function litCount(s: GameState): number {
  return s.shapes.filter(isLit).length;
}

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    cube: [s.cube[0], s.cube[1]],
    door: [s.door[0], s.door[1]],
    shapes: s.shapes.map((f) => ({ ...f })),
  };
}

/** Applique un geste et renvoie l'événement. Modifie l'état passé en argument. */
export function applyMove(s: GameState, move: Move): MoveEvent {
  if (s.status !== 'play') return 'over';
  let ev: MoveEvent = 'wait';
  if (move !== 'wait') {
    const [dx, dy] = DIRS[move];
    const nx = s.cube[0] + dx;
    const ny = s.cube[1] + dy;
    if (!inside(s, nx, ny) || s.walls[ny][nx]) return 'blocked';
    const fi = shapeAt(s, nx, ny);
    if (fi >= 0) {
      const f = s.shapes[fi];
      if (refuses(s, f)) {
        s.status = 'hurt';
        s.hurt = fi;
        return 'hurt';
      }
      if (isLit(f)) {
        if (s.push && !f.linked && isFree(s, nx + dx, ny + dy)) {
          f.x += dx;
          f.y += dy;
          s.cube = [nx, ny];
          ev = 'push';
        } else {
          return 'blocked';
        }
      } else {
        f.timer = s.T + 1;
        ev = 'light';
      }
    } else if (nx === s.door[0] && ny === s.door[1]) {
      if (allLit(s)) {
        s.cube = [nx, ny];
        s.status = 'win';
        s.step++;
        return 'win';
      }
      return 'door';
    } else {
      s.cube = [nx, ny];
      ev = 'move';
    }
  }
  s.step++;
  for (const a of s.shapes) {
    if (!isLit(a)) continue;
    for (const b of s.shapes) {
      if (a === b || !isLit(b)) continue;
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) {
        if (!a.linked || !b.linked) ev = 'link';
        a.linked = true;
        b.linked = true;
      }
    }
  }
  for (const f of s.shapes) if (!f.linked && f.timer > 0) f.timer--;
  return ev;
}

/** Clé d'état pour le solveur. `mod` = période des refus (6) ou 1 si aucune forme ne refuse. */
export function stateKey(s: GameState, mod: number): string {
  let k = `${s.cube[0]},${s.cube[1]}`;
  for (const f of s.shapes) k += `|${f.x},${f.y},${f.timer},${f.linked ? 1 : 0}`;
  return `${k}|${s.step % mod}`;
}

export function refuseModulo(s: GameState): number {
  return s.shapes.some((f) => f.refuser) ? REFUSE_PERIOD * 2 : 1;
}

/** Étoiles : 3 = record égalé, 2 = proche du record, 1 = porte ouverte. */
export function starsFor(min: number, steps: number): 1 | 2 | 3 {
  if (steps <= min) return 3;
  if (steps <= min + Math.max(4, Math.round(min * 0.25))) return 2;
  return 1;
}
