import { ALL_MOVES, applyMove, cloneState, type GameState, type Move, refuseModulo, stateKey } from './engine';

export interface SolveResult {
  /** Plus court chemin vers la victoire, ou null si aucun (dans la limite d'états). */
  path: Move[] | null;
  /** Nombre d'états explorés. */
  explored: number;
  /** La limite d'états a été atteinte avant de conclure. */
  truncated: boolean;
}

/**
 * Recherche en largeur du plus court chemin depuis un état donné.
 * Les états « blessé » et les gestes sans effet sont écartés.
 */
export function solve(start: GameState, limit = 400_000): SolveResult {
  const it = solveSteps(start, limit, Infinity);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}

/**
 * Même recherche, découpée en tranches : le générateur rend la main tous les `slice` états
 * explorés, pour que l'écran reste fluide pendant un long calcul.
 */
export function* solveSteps(start: GameState, limit = 400_000, slice = 2_000): Generator<void, SolveResult, void> {
  if (start.status === 'win') return { path: [], explored: 0, truncated: false };
  if (start.status !== 'play') return { path: null, explored: 0, truncated: false };
  const mod = refuseModulo(start);
  const states: GameState[] = [cloneState(start)];
  const parent: number[] = [-1];
  const via: (Move | null)[] = [null];
  const seen = new Map<string, number>([[stateKey(start, mod), 0]]);
  for (let q = 0; q < states.length; q++) {
    if (q > 0 && q % slice === 0) yield;
    for (const m of ALL_MOVES) {
      const next = cloneState(states[q]);
      const ev = applyMove(next, m);
      if (ev === 'blocked' || ev === 'door' || ev === 'hurt') continue;
      if (next.status === 'win') {
        const path: Move[] = [m];
        for (let i = q; i > 0; i = parent[i]) path.unshift(via[i] as Move);
        return { path, explored: states.length, truncated: false };
      }
      const k = stateKey(next, mod);
      if (seen.has(k)) continue;
      if (states.length >= limit) return { path: null, explored: states.length, truncated: true };
      seen.set(k, states.length);
      states.push(next);
      parent.push(q);
      via.push(m);
    }
  }
  return { path: null, explored: states.length, truncated: false };
}


const SOL_CODES: Readonly<Record<string, Move>> = { U: 'up', D: 'down', L: 'left', R: 'right', W: 'wait' };
const SOL_LETTERS: Readonly<Record<Move, string>> = { up: 'U', down: 'D', left: 'L', right: 'R', wait: 'W' };

export function encodeSolution(path: readonly Move[]): string {
  return path.map((m) => SOL_LETTERS[m]).join('');
}

export function decodeSolution(sol: string): Move[] {
  return [...sol].map((c) => SOL_CODES[c]).filter((m): m is Move => m !== undefined);
}

/**
 * Indice instantané : si la position actuelle est l'une de celles du chemin enregistré
 * (le joueur l'a suivi, ou y est revenu en annulant), le geste suivant de ce chemin.
 * Sinon null, et il faut chercher.
 */
export function hintFromSolution(initial: GameState, sol: string | undefined, current: GameState): Move | null {
  if (!sol) return null;
  const mod = refuseModulo(initial);
  const target = stateKey(current, mod);
  const moves = decodeSolution(sol);
  const s = cloneState(initial);
  for (const m of moves) {
    if (stateKey(s, mod) === target) return m;
    applyMove(s, m);
  }
  return null;
}
