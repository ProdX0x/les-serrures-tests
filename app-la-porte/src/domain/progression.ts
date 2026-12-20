// Progression du joueur (fonctions pures). records : n° de porte -> meilleur nombre de gestes.
export type Records = Record<string, number>;

export const estOuverte = (r: Records, n: number) => r[String(n)] !== undefined;
export const nbOuvertes = (r: Records, total: number) =>
  Array.from({ length: total }, (_, i) => i + 1).filter((n) => estOuverte(r, n)).length;

/** Première porte pas encore ouverte, ou null si toutes le sont. */
export function prochainePorte(r: Records, total: number): number | null {
  for (let n = 1; n <= total; n++) if (!estOuverte(r, n)) return n;
  return null;
}

/** Une porte se joue si elle est déjà ouverte ou si c'est la prochaine à ouvrir. */
export const accessible = (r: Records, n: number, total: number) =>
  estOuverte(r, n) || prochainePorte(r, total) === n;

/** Garde le meilleur score (le plus petit nombre de gestes). */
export function avecRecord(r: Records, n: number, gestes: number): Records {
  const ancien = r[String(n)];
  return { ...r, [String(n)]: ancien === undefined ? gestes : Math.min(ancien, gestes) };
}
