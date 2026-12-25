import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  cloneState,
  parseLevel,
  shapeAt,
  type GameState,
  type LevelData,
  type Move,
  type MoveEvent,
} from '@/domain/engine';
import { learnRules } from '@/domain/progress';
import { hintFromSolution, solveSteps } from '@/domain/solver';
import { haptic } from '@/services/haptics';
import { playSound } from '@/services/sound';
import { getProgress, setProgress } from '@/state/store';
import type { BoardEvent } from '@/components/game/Board';

interface GameModel {
  state: GameState;
  prev: GameState | null;
  event: BoardEvent;
  message: MoveEvent | null;
  canUndo: boolean;
  hint: Move | null;
  hintState: 'idle' | 'thinking' | 'none' | 'far';
  /** Plus aucun chemin ne mène à la porte depuis cette position. */
  dead: boolean;
  /** Ce geste vient d'écrire une règle dans le carnet des souvenirs. */
  memory: boolean;
  move: (m: Move) => MoveEvent;
  undo: () => void;
  restart: () => void;
  askHint: () => void;
}

/** Plafond d'états pour la vérification d'impasse (assez bas pour rester invisible). */
export const DEAD_CHECK_LIMIT = 60_000;
/** Plafond de la recherche d'indice hors du chemin enregistré. */
export const HINT_LIMIT = 150_000;
/**
 * Taille d'une tranche de calcul en arrière-plan : petite, pour que chaque tranche reste
 * bien sous une image (16 ms) même sur un téléphone d'entrée de gamme, et ne fasse jamais saccader le jeu.
 */
export const SLICE = 200;

/**
 * La règle qu'un geste fait vraiment vivre, pour l'écrire dans le carnet des souvenirs.
 * 1 allumer, 2 respecter (attendre une forme qui refuse, ou s'y heurter), 3 relier, 4 ancrer.
 */
function ruleLived(ev: MoveEvent, m: Move, before: GameState, target: number): number {
  if (ev === 'light') return 1;
  if (ev === 'hurt' || (m === 'wait' && before.shapes.some((f) => f.refuser && !f.linked))) return 2;
  if (ev === 'link') return 3;
  if (ev === 'blocked' && target >= 0 && before.shapes[target]?.linked) return 4;
  return 0;
}

const FEEDBACK: Partial<Record<MoveEvent, () => void>> = {
  move: () => {
    haptic('step');
    playSound('step');
  },
  push: () => {
    haptic('step');
    playSound('step');
  },
  wait: () => {
    haptic('tap');
    playSound('wait');
  },
  light: () => {
    haptic('light');
    playSound('light');
  },
  link: () => {
    haptic('link');
    playSound('link');
  },
  blocked: () => {
    haptic('blocked');
    playSound('blocked');
  },
  door: () => {
    haptic('blocked');
    playSound('door');
  },
  hurt: () => {
    haptic('hurt');
    playSound('hurt');
  },
  win: () => {
    haptic('win');
    playSound('win');
  },
};

/** État d'une partie : gestes, annulation, indice. La logique de jeu reste dans le domaine. */
export function useGame(level: LevelData): GameModel {
  const initial = useMemo(() => parseLevel(level), [level]);
  const [state, setState] = useState(initial);
  const [prev, setPrev] = useState<GameState | null>(null);
  const [history, setHistory] = useState<GameState[]>([]);
  const [event, setEvent] = useState<BoardEvent>({ kind: 'move', nonce: 0, shape: -1, dir: null });
  const [message, setMessage] = useState<MoveEvent | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [hintState, setHintState] = useState<'idle' | 'thinking' | 'none' | 'far'>('idle');
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nonce = useRef(0);
  const current = useRef(state);
  // la position reconnue sans issue ; l'alerte s'efface d'elle-même dès qu'on la quitte
  const [memoryAt, setMemoryAt] = useState(-1);
  const [deadAt, setDeadAt] = useState<GameState | null>(null);
  const dead = deadAt === state;

  // Après chaque geste, le moteur vérifie en silence qu'un chemin vers la porte existe encore.
  // Le calcul attend que l'animation du pas soit finie ; s'il est trop long (plafond atteint), on ne dit rien.
  useEffect(() => {
    if (state.status !== 'play' || history.length === 0) return;
    const s = state;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let it: ReturnType<typeof solveSteps> | null = null;
    const tick = () => {
      if (current.current !== s) return;
      it ??= solveSteps(s, DEAD_CHECK_LIMIT, SLICE);
      const r = it.next();
      if (!r.done) {
        // tranche suivante au prochain tour, pour ne jamais figer l'écran
        timer = setTimeout(tick, 0);
        return;
      }
      if (current.current !== s || r.value.path || r.value.truncated) return;
      setDeadAt(s);
      haptic('dead');
      playSound('dead');
    };
    timer = setTimeout(tick, 320);
    return () => clearTimeout(timer);
  }, [state, history.length]);

  const move = useCallback((m: Move): MoveEvent => {
    const before = current.current;
    if (before.status !== 'play') return 'over';
    const next = cloneState(before);
    let target = -1;
    if (m !== 'wait') {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[m];
      target = shapeAt(before, before.cube[0] + d[0], before.cube[1] + d[1]);
    }
    const ev = applyMove(next, m);
    FEEDBACK[ev]?.();
    nonce.current += 1;
    const rule = ruleLived(ev, m, before, target);
    if (rule) {
      const p = getProgress();
      const learned = learnRules(p, [rule]);
      if (learned !== p) {
        setProgress(learned);
        setMemoryAt(nonce.current);
      }
    }
    setEvent({ kind: ev, nonce: nonce.current, shape: ev === 'link' ? -1 : target, dir: m === 'wait' ? null : m });
    setMessage(ev === 'blocked' || ev === 'move' || ev === 'push' || ev === 'wait' ? null : ev);
    if (ev === 'blocked' || ev === 'door' || ev === 'over') return ev;
    current.current = next;
    setHistory((h) => [...h, before]);
    setPrev(before);
    setState(next);
    setHint(null);
    setHintState('idle');
    return ev;
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const last = h[h.length - 1];
      current.current = last;
      setPrev(null);
      setState(last);
      setMessage(null);
      setHint(null);
      setHintState('idle');
      nonce.current += 1;
      setEvent({ kind: 'move', nonce: nonce.current, shape: -1, dir: null });
      return h.slice(0, -1);
    });
  }, []);

  const restart = useCallback(() => {
    current.current = initial;
    setState(initial);
    setPrev(null);
    setHistory([]);
    setMessage(null);
    setHint(null);
    setHintState('idle');
    nonce.current += 1;
    setEvent({ kind: 'move', nonce: nonce.current, shape: -1, dir: null });
  }, [initial]);

  const askHint = useCallback(() => {
    const s = current.current;
    if (s.status !== 'play') return;
    // 1) sur le chemin enregistré : réponse immédiate, sans calcul
    const known = hintFromSolution(initial, level.sol, s);
    if (known) {
      setHint(known);
      setHintState('idle');
      return;
    }
    // 2) ailleurs : recherche découpée en petites tranches, l'écran reste fluide
    setHintState('thinking');
    clearTimeout(hintTimer.current);
    const it = solveSteps(s, HINT_LIMIT, SLICE);
    const tick = () => {
      if (current.current !== s) return;
      const r = it.next();
      if (!r.done) {
        hintTimer.current = setTimeout(tick, 0);
        return;
      }
      const first = r.value.path?.[0] ?? null;
      setHint(first);
      setHintState(first ? 'idle' : r.value.truncated ? 'far' : 'none');
    };
    hintTimer.current = setTimeout(tick, 30);
  }, [initial, level.sol]);

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  return {
    state,
    prev,
    event,
    message,
    canUndo: history.length > 0,
    hint,
    hintState,
    dead,
    memory: memoryAt === event.nonce,
    move,
    undo,
    restart,
    askHint,
  };
}
