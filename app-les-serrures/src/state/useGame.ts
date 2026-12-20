import { useCallback, useMemo, useRef, useState } from 'react';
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
import { solve } from '@/domain/solver';
import { haptic } from '@/services/haptics';
import { playSound } from '@/services/sound';
import type { BoardEvent } from '@/components/game/Board';

interface GameModel {
  state: GameState;
  prev: GameState | null;
  event: BoardEvent;
  message: MoveEvent | null;
  canUndo: boolean;
  hint: Move | null;
  hintState: 'idle' | 'thinking' | 'none';
  move: (m: Move) => MoveEvent;
  undo: () => void;
  restart: () => void;
  askHint: () => void;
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
  const [event, setEvent] = useState<BoardEvent>({ kind: 'move', nonce: 0, shape: -1 });
  const [message, setMessage] = useState<MoveEvent | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [hintState, setHintState] = useState<'idle' | 'thinking' | 'none'>('idle');
  const nonce = useRef(0);
  const current = useRef(state);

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
    setEvent({ kind: ev, nonce: nonce.current, shape: ev === 'link' ? -1 : target });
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
      setEvent({ kind: 'move', nonce: nonce.current, shape: -1 });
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
    setEvent({ kind: 'move', nonce: nonce.current, shape: -1 });
  }, [initial]);

  const askHint = useCallback(() => {
    const s = current.current;
    if (s.status !== 'play') return;
    setHintState('thinking');
    // laisse l'écran afficher « Je cherche… » avant le calcul
    setTimeout(() => {
      const r = solve(s, 250_000);
      if (current.current !== s) return;
      const first = r.path?.[0] ?? null;
      setHint(first);
      setHintState(first ? 'idle' : 'none');
    }, 30);
  }, []);

  return { state, prev, event, message, canUndo: history.length > 0, hint, hintState, move, undo, restart, askHint };
}
