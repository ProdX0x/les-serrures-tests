import { accessible, avecRecord, estOuverte, nbOuvertes, prochainePorte } from '@/domain/progression';

describe('progression', () => {
  it('au départ, seule la porte 1 est accessible', () => {
    expect(prochainePorte({}, 36)).toBe(1);
    expect(accessible({}, 1, 36)).toBe(true);
    expect(accessible({}, 2, 36)).toBe(false);
    expect(nbOuvertes({}, 36)).toBe(0);
  });

  it('une porte ouverte débloque la suivante et reste rejouable', () => {
    const r = avecRecord({}, 1, 7);
    expect(estOuverte(r, 1)).toBe(true);
    expect(prochainePorte(r, 36)).toBe(2);
    expect(accessible(r, 1, 36)).toBe(true);
    expect(accessible(r, 2, 36)).toBe(true);
    expect(accessible(r, 3, 36)).toBe(false);
  });

  it('garde le meilleur record (le plus petit nombre de gestes)', () => {
    let r = avecRecord({}, 4, 12);
    r = avecRecord(r, 4, 15);
    expect(r['4']).toBe(12);
    r = avecRecord(r, 4, 9);
    expect(r['4']).toBe(9);
  });

  it('un record à 0 geste compte comme porte ouverte', () => {
    expect(estOuverte({ '1': 0 }, 1)).toBe(true);
  });

  it('toutes ouvertes : plus de prochaine porte', () => {
    const r = Object.fromEntries(Array.from({ length: 36 }, (_, i) => [String(i + 1), 5]));
    expect(prochainePorte(r, 36)).toBeNull();
    expect(nbOuvertes(r, 36)).toBe(36);
  });

  it('ne modifie pas l’objet reçu', () => {
    const r = { '1': 3 };
    avecRecord(r, 2, 4);
    expect(r).toEqual({ '1': 3 });
  });
});
