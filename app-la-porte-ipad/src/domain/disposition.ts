// Disposition des serrures d'une porte à l'écran (fonction pure, sans React).
// Les rayons sont en pixels de la serrure maîtresse ; le résultat est en points d'écran.

export interface Calage {
  cadre: number;
  centre: number[];
  anneaux: { interieur: { rayonInt: number; rayonExt: number }; exterieur: { rayonInt: number; rayonExt: number } };
  verrou: number[];
  diametreEcran: number;
  centreEcranY: number;
}

export interface Serrure {
  cx: number; // centre à l'écran
  cy: number;
  rayon: number; // rayon de l'anneau le plus grand, en pixels de la maîtresse
}

export interface Disposition {
  k: number; // échelle maîtresse -> écran, commune à toutes les serrures
  serrures: Serrure[];
}

/** Rayon extérieur de la serrure selon son nombre d'anneaux (1 = anneau intérieur seul). */
export function rayonSerrure(cal: Calage, nbAnneaux: number): number {
  return nbAnneaux >= 2 ? cal.anneaux.exterieur.rayonExt : cal.anneaux.interieur.rayonExt;
}

/** Hauteur du verrou au-dessus de l'anneau le plus grand (pixels de la maîtresse). */
export function hauteVerrou(cal: Calage): number {
  return cal.centre[1] - cal.verrou[1] - cal.anneaux.exterieur.rayonExt;
}

/**
 * Une serrure : grande, au centre (comme la Porte 2).
 * 2 serrures : l'une au-dessus de l'autre. 3 : en triangle. 4 : en carré.
 * zoneHaut / zoneBas : bornes verticales de la zone de jeu, en points.
 */
export function disposer(
  cal: Calage,
  anneauxParSerrure: number[],
  W: number,
  H: number,
  zoneHaut: number,
  zoneBas: number,
): Disposition {
  const n = anneauxParSerrure.length;
  const rayons = anneauxParSerrure.map((a) => rayonSerrure(cal, a));
  const rMax = Math.max(...rayons);
  if (n === 1) {
    // Grande, au centre ; réduite seulement si le verrou toucherait le texte du haut.
    const v = hauteVerrou(cal);
    const k = Math.min((W * cal.diametreEcran) / (2 * rMax), (zoneBas - zoneHaut) / (2 * rMax + v));
    const cy = Math.max(H * cal.centreEcranY, zoneHaut + (v + rMax) * k);
    return { k, serrures: [{ cx: W / 2, cy, rayon: rayons[0] }] };
  }
  const h = zoneBas - zoneHaut;
  const pos: [number, number][] =
    n === 2
      ? [
          [0.5, 0.25],
          [0.5, 0.75],
        ]
      : n === 3
        ? [
            [0.5, 0.25],
            [0.24, 0.75],
            [0.76, 0.75],
          ]
        : [
            [0.26, 0.25],
            [0.74, 0.25],
            [0.26, 0.75],
            [0.74, 0.75],
          ];
  // Case disponible pour une serrure (diamètre), verrou compris.
  const caseL = n === 2 ? W * 0.8 : W * 0.44;
  const caseH = h / 2;
  const v = hauteVerrou(cal);
  // Hauteur totale d'une serrure = verrou + 2 rayons ; largeur = 2 rayons.
  const k = Math.min(caseL / (2 * rMax), (caseH * 0.86) / (2 * rMax + v));
  return {
    k,
    serrures: pos.map(([x, y], j) => ({
      cx: W * x,
      // on descend la serrure de la moitié du verrou pour centrer l'ensemble dans sa case
      cy: zoneHaut + h * y + (v * k) / 2,
      rayon: rayons[j],
    })),
  };
}
