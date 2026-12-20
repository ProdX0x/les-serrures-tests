import { LEVELS } from '@/data';
import {
  currentStreak,
  EMPTY_PROGRESS,
  isLevelOpen,
  isWorldOpen,
  levelAfter,
  migrateProgress,
  nextLevelId,
  recordDaily,
  recordWin,
} from '../progress';

describe('progression', () => {
  it('ouvre seulement le premier niveau au départ', () => {
    expect(nextLevelId(LEVELS, EMPTY_PROGRESS)).toBe('1-1');
    expect(isLevelOpen(LEVELS, EMPTY_PROGRESS, '1-1')).toBe(true);
    expect(isLevelOpen(LEVELS, EMPTY_PROGRESS, '1-2')).toBe(false);
    expect(isWorldOpen(LEVELS, EMPTY_PROGRESS, 2)).toBe(false);
  });

  it('révèle la clé du monde à la première victoire, une seule fois', () => {
    const a = recordWin(EMPTY_PROGRESS, LEVELS[0], LEVELS[0].min);
    expect(a.stars).toBe(3);
    expect(a.revealedKey).toBe(1);
    const b = recordWin(a.progress, LEVELS[1], 99);
    expect(b.revealedKey).toBeNull();
    expect(levelAfter(LEVELS, a.progress, '1-1')).toBe('1-2');
  });

  it('garde le meilleur score', () => {
    let p = recordWin(EMPTY_PROGRESS, LEVELS[2], 20).progress;
    const r = recordWin(p, LEVELS[2], 30);
    p = r.progress;
    expect(p.levels['1-3'].best).toBe(20);
    expect(r.record).toBe('none');
  });

  it('ouvre le monde 2 après 4 portes du monde 1', () => {
    let p = EMPTY_PROGRESS;
    for (const l of LEVELS.slice(0, 4)) p = recordWin(p, l, 99).progress;
    expect(isWorldOpen(LEVELS, p, 2)).toBe(true);
  });

  it('compte la série de portes du jour', () => {
    let p = recordDaily(EMPTY_PROGRESS, '2026-12-19');
    p = recordDaily(p, '2026-12-20');
    expect(p.daily.streak).toBe(2);
    expect(currentStreak(p, '2026-12-21')).toBe(2);
    expect(currentStreak(p, '2026-12-23')).toBe(0);
    p = recordDaily(p, '2026-12-23');
    expect(p.daily.streak).toBe(1);
  });

  it('relit une sauvegarde abîmée sans planter', () => {
    expect(migrateProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(migrateProgress({ levels: { '1-1': { stars: 2, best: 9 } } }).levels['1-1'].stars).toBe(2);
  });
});
