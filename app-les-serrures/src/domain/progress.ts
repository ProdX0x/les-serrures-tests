import type { LevelData } from './engine';
import { starsFor } from './engine';

export interface LevelRecord {
  stars: number;
  best: number;
}

export interface Progress {
  /** Version du format, pour migrer sans rien perdre après une mise à jour. */
  version: 1;
  levels: Record<string, LevelRecord>;
  /** Mondes dont la clé a déjà été révélée (carnet). */
  keys: number[];
  /** Mondes dont la règle a été comprise en jouant (carnet des souvenirs). */
  rules: number[];
  daily: { done: string[]; streak: number; lastDate: string | null };
}

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  levels: {},
  keys: [],
  rules: [],
  daily: { done: [], streak: 0, lastDate: null },
};

export const WORLD_UNLOCK_COUNT = 4;

export function levelsOfWorld(levels: readonly LevelData[], world: number): LevelData[] {
  return levels.filter((l) => l.world === world);
}

export function worldCount(levels: readonly LevelData[]): number {
  return Math.max(...levels.map((l) => l.world));
}

export function isWorldOpen(levels: readonly LevelData[], p: Progress, world: number): boolean {
  if (world <= 1) return true;
  const prev = levelsOfWorld(levels, world - 1);
  const done = prev.filter((l) => (p.levels[l.id]?.stars ?? 0) > 0).length;
  return done >= Math.min(WORLD_UNLOCK_COUNT, prev.length);
}

export function isLevelOpen(levels: readonly LevelData[], p: Progress, id: string): boolean {
  const level = levels.find((l) => l.id === id);
  if (!level || !isWorldOpen(levels, p, level.world)) return false;
  const ws = levelsOfWorld(levels, level.world);
  const k = ws.findIndex((l) => l.id === id);
  if (k === 0 || p.levels[id]) return true;
  return (p.levels[ws[k - 1].id]?.stars ?? 0) > 0;
}

/** Le niveau à proposer sur « Jouer » : le premier ouvert sans étoile, sinon le dernier. */
export function nextLevelId(levels: readonly LevelData[], p: Progress): string {
  const open = levels.filter((l) => isLevelOpen(levels, p, l.id));
  const todo = open.find((l) => !p.levels[l.id]);
  return (todo ?? open[open.length - 1] ?? levels[0]).id;
}

/** Le niveau suivant après une victoire, ou null si c'était le dernier ouvert. */
export function levelAfter(levels: readonly LevelData[], p: Progress, id: string): string | null {
  const i = levels.findIndex((l) => l.id === id);
  for (let j = i + 1; j < levels.length; j++) if (isLevelOpen(levels, p, levels[j].id)) return levels[j].id;
  return null;
}

export interface WinOutcome {
  progress: Progress;
  stars: 1 | 2 | 3;
  record: 'new' | 'equal' | 'none';
  /** Monde dont la clé vient d'être révélée (premier niveau gagné de ce monde). */
  revealedKey: number | null;
}

export function recordWin(p: Progress, level: LevelData, steps: number): WinOutcome {
  const stars = starsFor(level.min, steps);
  const prev = p.levels[level.id];
  const best = prev ? Math.min(prev.best, steps) : steps;
  const record: WinOutcome['record'] = steps <= level.min ? 'equal' : !prev || steps < prev.best ? 'new' : 'none';
  const revealedKey = level.id.startsWith('daily-') || p.keys.includes(level.world) ? null : level.world;
  return {
    stars,
    record,
    revealedKey,
    progress: {
      ...p,
      levels: { ...p.levels, [level.id]: { stars: Math.max(prev?.stars ?? 0, stars), best } },
      keys: revealedKey ? [...p.keys, revealedKey].sort((a, b) => a - b) : p.keys,
    },
  };
}

function dayBefore(date: string): string {
  const d = new Date(date + 'T12:00:00Z');
  return new Date(d.getTime() - 86400000).toISOString().slice(0, 10);
}

/** Enregistre une Porte du jour réussie. Rater un jour remet la série à 1, sans rien retirer d'autre. */
export function recordDaily(p: Progress, date: string): Progress {
  if (p.daily.done.includes(date)) return p;
  const streak = p.daily.lastDate === dayBefore(date) ? p.daily.streak + 1 : 1;
  return { ...p, daily: { done: [...p.daily.done, date].slice(-400), streak, lastDate: date } };
}

/** Série affichée aujourd'hui : elle reste visible tant qu'hier a été joué. */
export function currentStreak(p: Progress, today: string): number {
  const last = p.daily.lastDate;
  return last === today || last === dayBefore(today) ? p.daily.streak : 0;
}

export function totalStars(p: Progress, levels: readonly LevelData[]): number {
  return levels.reduce((a, l) => a + (p.levels[l.id]?.stars ?? 0), 0);
}

/** Relit une progression sauvegardée, quelle que soit sa version, sans jamais planter. */
export function migrateProgress(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return EMPTY_PROGRESS;
  const r = raw as Partial<Progress>;
  return {
    version: 1,
    levels: r.levels && typeof r.levels === 'object' ? r.levels : {},
    keys: Array.isArray(r.keys) ? r.keys.filter((k) => typeof k === 'number') : [],
    rules: Array.isArray(r.rules) ? r.rules.filter((k) => typeof k === 'number') : [],
    daily: {
      done: Array.isArray(r.daily?.done) ? r.daily.done : [],
      streak: typeof r.daily?.streak === 'number' ? r.daily.streak : 0,
      lastDate: typeof r.daily?.lastDate === 'string' ? r.daily.lastDate : null,
    },
  };
}

/**
 * Note une règle comprise. Renvoie la même progression si elle était déjà connue.
 * Une victoire dans un monde vaut compréhension de ses règles et de celles d'avant.
 */
export function learnRules(p: Progress, worlds: readonly number[]): Progress {
  const add = worlds.filter((w) => w >= 1 && !p.rules.includes(w));
  if (!add.length) return p;
  return { ...p, rules: [...p.rules, ...add].sort((a, b) => a - b) };
}

export function localDateString(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
