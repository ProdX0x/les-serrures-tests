import type { LevelData } from '@/domain/engine';
import dailyJson from './daily.json';
import levelsJson from './levels.json';

export const LEVELS = levelsJson as LevelData[];
const DAILY = dailyJson as LevelData[];

export const WORLD_IDS = [1, 2, 3, 4, 5, 6] as const;

export function getLevel(id: string): LevelData | undefined {
  if (id.startsWith('daily-')) return getDaily(id.slice(6));
  return LEVELS.find((l) => l.id === id);
}

/** Porte du jour : la date exacte si elle existe, sinon une porte du recueil choisie par la date. */
export function getDaily(date: string): LevelData {
  const exact = DAILY.find((l) => l.id === `daily-${date}`);
  if (exact) return exact;
  const n = Math.floor(new Date(date + 'T12:00:00Z').getTime() / 86400000);
  const base = DAILY[((n % DAILY.length) + DAILY.length) % DAILY.length];
  return { ...base, id: `daily-${date}` };
}
