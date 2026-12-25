import { applyMove, parseLevel, refuses, starsFor, type LevelData } from '../engine';
import { decodeSolution, hintFromSolution, solve } from '../solver';
import { LEVELS, getDaily } from '@/data';

const lvl = (map: string[], extra: Partial<LevelData> = {}): LevelData => ({
  id: 't',
  world: 1,
  map,
  T: 5,
  push: false,
  min: 0,
  ...extra,
});

describe('moteur', () => {
  it('allume une forme touchée sans bouger le cube', () => {
    const s = parseLevel(lvl(['Co.D']));
    expect(applyMove(s, 'right')).toBe('light');
    expect(s.cube).toEqual([0, 0]);
    expect(s.shapes[0].timer).toBe(5);
  });

  it('éteint une forme après T pas', () => {
    const s = parseLevel(lvl(['Co..', '...D'], { T: 2 }));
    applyMove(s, 'right');
    applyMove(s, 'wait');
    applyMove(s, 'wait');
    expect(s.shapes[0].timer).toBe(0);
  });

  it('garde la porte fermée tant que tout n’est pas allumé', () => {
    const s = parseLevel(lvl(['CD', 'o.']));
    expect(applyMove(s, 'right')).toBe('door');
    expect(s.status).toBe('play');
  });

  it('ouvre la porte quand tout est allumé', () => {
    const s = parseLevel(lvl(['CD', 'o.']));
    applyMove(s, 'down');
    expect(applyMove(s, 'right')).toBe('win');
    expect(s.status).toBe('win');
  });

  it('blesse une forme qui refuse', () => {
    const s = parseLevel(lvl(['Cr.D'], { ph: [3] }));
    expect(refuses(s, s.shapes[0])).toBe(true);
    expect(applyMove(s, 'right')).toBe('hurt');
    expect(s.status).toBe('hurt');
  });

  it('relie deux formes allumées voisines, qui ne s’éteignent plus', () => {
    const s = parseLevel(lvl(['.C..', 'oo.D', '....'], { T: 1, push: true }));
    applyMove(s, 'down');
    expect(s.shapes[0].timer + s.shapes[1].timer).toBeGreaterThan(0);
  });

  it('pousse une forme allumée, mais jamais une forme reliée', () => {
    const s = parseLevel(lvl(['Co..', '...D'], { push: true }));
    applyMove(s, 'right');
    expect(applyMove(s, 'right')).toBe('push');
    expect(s.shapes[0].x).toBe(2);
  });

  it('donne les étoiles selon le record', () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(10, 14)).toBe(2);
    expect(starsFor(10, 30)).toBe(1);
  });
});

describe('niveaux', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s est soluble en exactement son record', (_id, l) => {
    const r = solve(parseLevel(l), 1_000_000);
    expect(r.path?.length).toBe(l.min);
  });

  it('le premier niveau est court et sans piège (victoire garantie)', () => {
    const first = LEVELS[0];
    expect(first.min).toBeLessThanOrEqual(8);
    expect(first.T).toBeGreaterThanOrEqual(first.min * 2);
  });

  it('chaque monde commence plus facilement qu’il ne finit', () => {
    for (const w of [1, 2, 3, 4, 5]) {
      const ws = LEVELS.filter((l) => l.world === w);
      expect(ws[0].min).toBeLessThan(Math.max(...ws.map((l) => l.min)));
    }
  });

  it('la porte du jour existe pour toute date, même hors recueil', () => {
    expect(getDaily('2026-12-19').id).toBe('daily-2026-12-19');
    expect(getDaily('2031-05-02').id).toBe('daily-2031-05-02');
    expect(solve(parseLevel(getDaily('2027-03-10'))).path?.length).toBe(getDaily('2027-03-10').min);
  });
});

describe('chemins enregistrés (indice instantané)', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s : le chemin enregistré ouvre la porte en exactement son record', (_id, l) => {
    expect(l.sol).toBeDefined();
    const s = parseLevel(l);
    const moves = decodeSolution(l.sol as string);
    expect(moves).toHaveLength(l.min);
    for (const m of moves) applyMove(s, m);
    expect(s.status).toBe('win');
  });

  it("l'indice suit le chemin enregistré, aussi après une annulation", () => {
    const l = LEVELS.find((x) => x.id === '6-8') as LevelData;
    const start = parseLevel(l);
    const moves = decodeSolution(l.sol as string);
    expect(hintFromSolution(start, l.sol, start)).toBe(moves[0]);
    const s = parseLevel(l);
    applyMove(s, moves[0]);
    applyMove(s, moves[1]);
    expect(hintFromSolution(start, l.sol, s)).toBe(moves[2]);
  });
});
