import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import cal from '@/data/jeu-calage.json';
import intro from '@/data/intro.json';
import levels from '@/data/levels.json';
import { MainGuide } from '@/components/MainGuide';
import { enregistrerPorte } from '@/services/preferences';
import { disposer } from '@/domain/disposition';
import { apply, type LevelData, openLocks, prep, solveur } from '@/domain/engine';
import { colors, fonts, jeu, fs } from '@/theme';

const IMG = {
  fond: require('../../../assets/jeu/fond-serrure.jpg'),
  moyeu: require('../../../assets/jeu/moyeu.png'),
  verrou: require('../../../assets/jeu/verrou.png'),
  interieur: require('../../../assets/jeu/anneau-interieur.png'),
  exterieur: require('../../../assets/jeu/anneau-exterieur.png'),
  poulie: require('../../../assets/jeu/poulie.png'),
  courroie: require('../../../assets/jeu/courroie.png'),
};
const STEP = 45;
const EASE = Easing.out(Easing.cubic);
type Nom = 'interieur' | 'exterieur';
const nomDe = (k: number): Nom => (k === 0 ? 'interieur' : 'exterieur');

function Icone({ name, size, color }: { name: SymbolViewProps['name']; size: number; color: string }) {
  return (
    <SymbolView name={name} size={size} tintColor={color} fallback={<View style={{ width: size, height: size }} />} />
  );
}

/** Un anneau : ombre portée (code) + image détourée, qui tournent ensemble. */
function AnneauJeu({ nom, deg, k }: { nom: Nom; deg: SharedValue<number>; k: number }) {
  const a = cal.anneaux[nom];
  const o = cal.ombre;
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${deg.value}deg` }] }));
  const pos = {
    position: 'absolute' as const,
    left: (a.centre[0] - a.cote / 2) * k,
    top: (a.centre[1] - a.cote / 2) * k,
    width: a.cote * k,
    height: a.cote * k,
  };
  return (
    <Animated.View pointerEvents="none" style={[pos, st]}>
      <Image
        source={IMG[nom]}
        style={[StyleSheet.absoluteFill, { opacity: o.opacite, transform: [{ translateY: o.decalageY * k }] }]}
        tintColor={jeu.ombre}
        blurRadius={o.flou * k}
        contentFit="fill"
      />
      <Image source={IMG[nom]} style={StyleSheet.absoluteFill} contentFit="fill" />
    </Animated.View>
  );
}

const MAX_ANNEAUX = 8; // 4 serrures × 2 anneaux (portes 15 et 16)
const MAX_SERRURES = 4;

type Point = { x: number; y: number };
type Poulie = Point & { anneau: number };
type Courroie = { a: Poulie; b: Poulie; croisee: boolean; menante: number };

/** Une serrure : verrou, moyeu, lueur et ses anneaux, dans le cadre de la maîtresse mis à l'échelle. */
function SerrureVue({
  anneaux,
  degs,
  k,
  cx,
  cy,
  rayon,
  verrouY,
  lueur,
  s,
}: {
  anneaux: { i: number; k: number }[];
  degs: SharedValue<number>[];
  k: number;
  cx: number;
  cy: number;
  rayon: number;
  verrouY: SharedValue<number>;
  lueur: SharedValue<number>;
  s: number[];
}) {
  const frame = cal.cadre * k;
  const [vx0, vy0, vx1, vy1] = cal.verrou;
  const [mx0, my0, mx1, my1] = cal.moyeu;
  const descente = cal.anneaux.exterieur.rayonExt - rayon; // verrou posé sur l'anneau le plus grand
  const box = (x0: number, y0: number, x1: number, y1: number) => ({
    position: 'absolute' as const,
    left: x0 * k,
    top: y0 * k,
    width: (x1 - x0) * k,
    height: (y1 - y0) * k,
  });
  const verrouSt = useAnimatedStyle(() => ({ transform: [{ translateY: verrouY.value * k }] }));
  const lueurSt = useAnimatedStyle(() => ({ opacity: lueur.value }));
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: cx - cal.centre[0] * k,
        top: cy - cal.centre[1] * k,
        width: frame,
        height: frame,
      }}>
      <Animated.View style={[box(vx0, vy0 + descente, vx1, vy1 + descente), verrouSt]}>
        <Image source={IMG.verrou} style={StyleSheet.absoluteFill} contentFit="fill" />
      </Animated.View>
      <Image source={IMG.moyeu} style={box(mx0, my0, mx1, my1)} contentFit="fill" />
      <Animated.View
        style={[
          styles.lueurMoyeu,
          {
            left: (cal.centre[0] - 95) * k,
            top: (cal.centre[1] - 95) * k,
            width: 190 * k,
            height: 190 * k,
            borderRadius: 95 * k,
          },
          lueurSt,
        ]}
      />
      {anneaux.map((r) => (
        <AnneauJeu key={r.i} nom={nomDe(r.k)} deg={degs[r.i]} k={k} />
      ))}
      {/* L'encoche qui est en haut s'éclaire. */}
      {anneaux.map((r) => {
        const a = cal.anneaux[nomDe(r.k)];
        const h = (a.rayonExt - a.rayonInt) * k;
        const l = Math.max(8, 14 * Math.min(1, k * 2.5));
        return s[r.i] === 0 ? (
          <View
            key={`l${r.i}`}
            style={[
              styles.encoche,
              { left: cal.centre[0] * k - l / 2, top: (cal.centre[1] - a.rayonExt) * k, width: l, height: h },
            ]}
          />
        ) : null;
      })}
    </View>
  );
}

/** Brin de courroie : la bande de cuir (image répétable) coupée à la longueur, tournée entre deux points. */
function Brin({ p, q, epaisseur }: { p: Point; q: Point; epaisseur: number }) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy);
  const ech = epaisseur / cal.courroie.hauteur;
  return (
    <View
      style={[
        styles.brin,
        {
          left: (p.x + q.x) / 2 - len / 2,
          top: (p.y + q.y) / 2 - epaisseur / 2,
          width: len,
          height: epaisseur,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        },
      ]}>
      <View style={[styles.ombreBrin, { top: epaisseur * 0.3, borderRadius: epaisseur / 2 }]} />
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: epaisseur * 0.15 }]}>
        <Image
          source={IMG.courroie}
          style={{ position: 'absolute', left: 0, top: 0, width: cal.courroie.longueur * ech, height: epaisseur }}
          contentFit="fill"
        />
      </View>
    </View>
  );
}

/** Poulie (détourée de ton image) : vissée sur l'anneau, pattes dans l'axe du rayon. */
function PoulieVue({ p, r, angle }: { p: Point; r: number; angle: number }) {
  const cote = (cal.poulie.cote / cal.poulie.rayon) * r;
  return (
    <View
      style={[
        styles.poulie,
        {
          left: p.x - cote / 2,
          top: p.y - cote / 2,
          width: cote,
          height: cote,
          transform: [{ rotate: `${angle}rad` }],
        },
      ]}>
      <Image
        source={IMG.poulie}
        style={[StyleSheet.absoluteFill, { opacity: 0.6, transform: [{ translateY: r * 0.12 }] }]}
        tintColor={jeu.ombre}
        blurRadius={Math.max(2, r * 0.15)}
        contentFit="fill"
      />
      <Image source={IMG.poulie} style={StyleSheet.absoluteFill} contentFit="fill" />
    </View>
  );
}

/** Chevron doré : montre l'anneau qui entraîne (de a vers b). */
function Chevron({ c, angle, taille }: { c: Point; angle: number; taille: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: c.x - taille / 2,
        top: c.y - taille / 2,
        width: taille,
        height: taille,
        transform: [{ rotate: `${angle}rad` }],
      }}>
      <View
        style={[
          styles.chevron,
          { width: taille * 0.62, top: taille * 0.3, left: taille * 0.12, transform: [{ rotate: '38deg' }] },
        ]}
      />
      <View
        style={[
          styles.chevron,
          { width: taille * 0.62, top: taille * 0.62, left: taille * 0.12, transform: [{ rotate: '-38deg' }] },
        ]}
      />
    </View>
  );
}

// Une clé par porte et par scène d'intro : changer de scène remonte l'écran à neuf.
export default function PorteRoute() {
  const { id, demo } = useLocalSearchParams<{ id: string; demo?: string }>();
  return <Porte key={`${id}-${demo ?? ''}`} id={id} demo={demo} />;
}

// Après combien de temps sans geste la main revient aider (portes 1 à 3 seulement).
const HESITATION_MS = 5000;
const PORTES_GUIDEES = 3;

function Porte({ id, demo }: { id: string; demo?: string }) {
  const { t } = useTranslation();
  const scene = demo ? Math.max(1, Math.min(intro.length, Number(demo) || 1)) : 0; // 0 = vraie porte
  const n = Math.max(1, Math.min(levels.length, Number(id) || 1));
  const L = useMemo(() => prep((scene ? intro[scene - 1] : levels[n - 1]) as unknown as LevelData), [n, scene]);
  const [legende, setLegende] = useState(scene ? `intro${scene}` : '');
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const reduce = useReducedMotion();

  const [s, setS] = useState<number[]>(L.start.slice());
  const [gestes, setGestes] = useState(0);
  const [gagne, setGagne] = useState(false);
  const [aide, setAide] = useState<{ i: number; dir: 1 | -1 } | null>(null);
  const conseil = useRef<ReturnType<typeof solveur> | null>(null);

  // Angles affichés (sens horaire, en degrés), continus pour que l'anneau tourne toujours par le plus court.
  const d0 = useSharedValue(-(L.start[0] ?? 0) * STEP);
  const d1 = useSharedValue(-(L.start[1] ?? 0) * STEP);
  const d2 = useSharedValue(-(L.start[2] ?? 0) * STEP);
  const d3 = useSharedValue(-(L.start[3] ?? 0) * STEP);
  const d4 = useSharedValue(-(L.start[4] ?? 0) * STEP);
  const d5 = useSharedValue(-(L.start[5] ?? 0) * STEP);
  const d6 = useSharedValue(-(L.start[6] ?? 0) * STEP);
  const d7 = useSharedValue(-(L.start[7] ?? 0) * STEP);
  const degs = [d0, d1, d2, d3, d4, d5, d6, d7].slice(0, MAX_ANNEAUX);
  // Angle visé par chaque anneau, tenu côté JS : on ne part jamais de la valeur animée en cours,
  // sinon des gestes rapides laissent l'anneau entre deux crans alors que le jeu le croit en place.
  const cibles = useRef(L.rings.map((_, i) => -(L.start[i] ?? 0) * STEP));
  const v0 = useSharedValue(0);
  const v1 = useSharedValue(0);
  const v2 = useSharedValue(0);
  const v3 = useSharedValue(0);
  const verrous = [v0, v1, v2, v3].slice(0, MAX_SERRURES);
  const g0 = useSharedValue(0);
  const g1 = useSharedValue(0);
  const g2 = useSharedValue(0);
  const g3 = useSharedValue(0);
  const lueurs = [g0, g1, g2, g3].slice(0, MAX_SERRURES);

  // Zone de jeu : sous le titre, au-dessus de la carte du bas.
  const zoneHaut = ins.top + (scene ? 205 : 118); // l'intro a une légende sur deux lignes
  const zoneBas = H - Math.max(ins.bottom, 12) - 96;
  const dispo = useMemo(() => disposer(cal, L.locks, W, H, zoneHaut, zoneBas), [L, W, H, zoneHaut, zoneBas]);
  const k = dispo.k;
  const serrureDe = (i: number) => dispo.serrures[L.rings[i].lock];
  const rayonMilieu = (i: number) => {
    const a = cal.anneaux[nomDe(L.rings[i].k)];
    return (a.rayonInt + a.rayonExt) / 2;
  };

  // Courroies : une poulie sur chaque anneau relié, tournée vers l'autre serrure.
  const courroies = useMemo<Courroie[]>(() => {
    // Portes à courroies cachées : les anneaux restent liés, mais rien ne le montre.
    if (L.cachees) return [];
    const vus: Record<string, number> = {};
    const decal = [0, 0.4, -0.4, 0.8, -0.8];
    return L.links.map(([a, b, m]) => {
      const A = dispo.serrures[L.rings[a].lock];
      const B = dispo.serrures[L.rings[b].lock];
      const cle = [L.rings[a].lock, L.rings[b].lock].sort().join('-');
      const o = decal[(vus[cle] = (vus[cle] ?? -1) + 1) % decal.length];
      const th = Math.atan2(B.cy - A.cy, B.cx - A.cx);
      const ra = rayonMilieu(a) * k;
      const rb = rayonMilieu(b) * k;
      return {
        a: { x: A.cx + ra * Math.cos(th + o), y: A.cy + ra * Math.sin(th + o), anneau: a },
        b: { x: B.cx + rb * Math.cos(th + Math.PI - o), y: B.cy + rb * Math.sin(th + Math.PI - o), anneau: b },
        croisee: m < 0,
        menante: a,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, dispo, k]);
  const rPoulie = Math.max(8, cal.poulie.rayon * k);
  const angleDe = (p: Poulie) => {
    const S = serrureDe(p.anneau);
    return Math.atan2(p.y - S.cy, p.x - S.cx);
  };

  const etat = useRef({ s, gagne });
  const nbGestes = useRef(0);
  useLayoutEffect(() => {
    etat.current = { s, gagne };
  });

  // Chaque serrure ouverte : son verrou remonte et son moyeu s'allume (et redescend si elle se referme).
  useEffect(() => {
    const o = openLocks(L, s);
    o.forEach((ouv, j) => {
      verrous[j].value = withTiming(ouv ? -cal.remonteeVerrou : 0, { duration: reduce ? 0 : 450, easing: EASE });
      lueurs[j].value = withTiming(ouv ? 1 : 0, { duration: reduce ? 0 : 600 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const tourner = (i: number, dir: 1 | -1) => {
    if (etat.current.gagne) return;
    const ns = apply(L, etat.current.s, i, dir);
    etat.current.s = ns;
    setS(ns);
    setGestes((g) => g + 1);
    nbGestes.current += 1;
    setAide(null);
    // L'anneau touché tourne ; ceux qu'il entraîne suivent avec un léger retard (cause, puis effet).
    L.moves[i].forEach((v, j) => {
      if (v === 0) return;
      const cible = cibles.current[j] - dir * v * STEP;
      cibles.current[j] = cible;
      const anim = withTiming(cible, { duration: 230, easing: EASE });
      degs[j].value = reduce ? cible : j === i ? anim : withDelay(140, anim);
    });
    void Haptics.selectionAsync().catch(() => undefined);
    if (openLocks(L, ns).every(Boolean)) {
      etat.current.gagne = true;
      setGagne(true);
      void Haptics.selectionAsync().catch(() => undefined);
      // Les verrous remontent, puis la porte s'ouvre sur l'écran « Porte ouverte ».
      const g = nbGestes.current;
      if (!scene) {
        void enregistrerPorte(n, g);
        setTimeout(() => router.replace(`/ouverte/${n}?g=${g}`), reduce ? 250 : 1000);
      }
    }
  };

  // Quel anneau est sous le doigt ? (le plus proche, avec une marge pour le doigt)
  const anneauSous = (px: number, py: number): number | null => {
    let best: number | null = null;
    let e = Infinity;
    L.rings.forEach((r, i) => {
      const S = serrureDe(i);
      const d = Math.hypot(px - S.cx, py - S.cy);
      const a = cal.anneaux[nomDe(r.k)];
      const ec = Math.abs(d - rayonMilieu(i) * k);
      if (ec < ((a.rayonExt - a.rayonInt) / 2) * k + 16 && ec < e) {
        e = ec;
        best = i;
      }
    });
    return best;
  };

  const geste = useRef<{ i: number; a0: number; acc: number; fait: boolean; c: Point } | null>(null);
  // Les refs ne sont lues que dans les gestionnaires de geste, jamais pendant le rendu.
  /* eslint-disable react-hooks/refs */
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: (ev) => anneauSous(ev.nativeEvent.pageX, ev.nativeEvent.pageY) !== null,
        onMoveShouldSetPanResponder: () => false,
        onPanResponderGrant: (ev) => {
          const { pageX: x, pageY: y } = ev.nativeEvent;
          const i = anneauSous(x, y);
          if (i === null) {
            geste.current = null;
            return;
          }
          const S = serrureDe(i);
          geste.current = { i, a0: Math.atan2(y - S.cy, x - S.cx), acc: 0, fait: false, c: { x: S.cx, y: S.cy } };
        },
        onPanResponderMove: (ev) => {
          const g = geste.current;
          if (!g) return;
          const { pageX: x, pageY: y } = ev.nativeEvent;
          const a = Math.atan2(y - g.c.y, x - g.c.x);
          let d = a - g.a0;
          if (d > Math.PI) d -= 2 * Math.PI;
          if (d < -Math.PI) d += 2 * Math.PI;
          g.a0 = a;
          g.acc += d;
          const st = (Math.PI / 4) * 0.55;
          while (g.acc > st) {
            g.acc -= Math.PI / 4;
            tourner(g.i, -1);
            g.fait = true;
          }
          while (g.acc < -st) {
            g.acc += Math.PI / 4;
            tourner(g.i, 1);
            g.fait = true;
          }
        },
        onPanResponderRelease: () => {
          const g = geste.current;
          if (g && !g.fait) tourner(g.i, -1);
          geste.current = null;
        },
        onPanResponderTerminate: () => {
          geste.current = null;
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, H, k, dispo],
  );
  /* eslint-enable react-hooks/refs */

  // La main montre le prochain bon geste (calculé par le solveur) et reste jusqu'au geste suivant.
  const montrerGeste = () => {
    if (etat.current.gagne) return;
    if (!conseil.current) conseil.current = solveur(L);
    setAide(conseil.current(etat.current.s));
  };
  const demanderIndice = montrerGeste;

  // Portes 1 à 3 : la main apparaît d'elle-même au tout début de la porte 1,
  // puis chaque fois que le joueur hésite.
  useEffect(() => {
    if (scene || gagne || n > PORTES_GUIDEES) return;
    const delai = n === 1 && gestes === 0 ? 900 : HESITATION_MS;
    const minuterie = setTimeout(montrerGeste, delai);
    return () => clearTimeout(minuterie);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gestes, gagne, n, scene]);

  // Intro : la main fait elle-même les bons gestes, la légende explique, puis on enchaîne.
  useEffect(() => {
    if (!scene) return;
    if (!conseil.current) conseil.current = solveur(L);
    const minuteries: ReturnType<typeof setTimeout>[] = [];
    let ms = 700;
    let etatDemo = L.start.slice();
    while (!openLocks(L, etatDemo).every(Boolean)) {
      const h = conseil.current(etatDemo);
      if (!h) break;
      minuteries.push(setTimeout(() => setAide(h), ms));
      minuteries.push(setTimeout(() => tourner(h.i, h.dir), ms + 1150));
      etatDemo = apply(L, etatDemo, h.i, h.dir);
      ms += 1750;
    }
    if (scene < intro.length) {
      minuteries.push(setTimeout(() => router.replace(`/porte/1?demo=${scene + 1}`), ms + 900));
    } else {
      minuteries.push(setTimeout(() => setLegende('intro3'), ms + 300));
      minuteries.push(setTimeout(() => router.replace('/porte/1'), ms + 2600));
    }
    return () => minuteries.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  const marqueur = (i: number) => {
    const S = serrureDe(i);
    const r = rayonMilieu(i) * k;
    const c = L.locks.length === 1 ? 44 : 30;
    return { position: 'absolute' as const, left: S.cx - r - c / 2, top: S.cy - c / 2, width: c, height: c };
  };
  const nomAnneau = (i: number) => {
    const base = L.rings[i].k === 0 ? t('anneauInt') : t('anneauExt');
    return L.locks.length === 1 ? base : `${base}, ${t('serrure', { n: L.rings[i].lock + 1 })}`;
  };
  const etatAnneau = (i: number) => (s[i] === 0 ? t('enHaut') : t('crans', { count: Math.min(s[i], L.K - s[i]) }));
  const epaisseurBrin = Math.max(3.5, cal.courroie.epaisseur * k);

  return (
    <View style={styles.racine}>
      <Image source={IMG.fond} style={StyleSheet.absoluteFill} contentFit="cover" />

      <View style={StyleSheet.absoluteFill} {...(scene ? {} : pan.panHandlers)}>
        {dispo.serrures.map((S, j) => (
          <SerrureVue
            key={j}
            anneaux={L.rings.map((r, i) => ({ i, k: r.k, lock: r.lock })).filter((r) => r.lock === j)}
            degs={degs}
            k={k}
            cx={S.cx}
            cy={S.cy}
            rayon={S.rayon}
            verrouY={verrous[j]}
            lueur={lueurs[j]}
            s={s}
          />
        ))}

        {/* Courroies (provisoires, dessinées par le code) : droites = même sens, croisées = sens contraire. */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {courroies.map((c, li) => {
            const dx = c.b.x - c.a.x;
            const dy = c.b.y - c.a.y;
            const len = Math.hypot(dx, dy);
            const nx = (-dy / len) * rPoulie * cal.poulie.gorge;
            const ny = (dx / len) * rPoulie * cal.poulie.gorge;
            const sg = c.croisee ? -1 : 1;
            return (
              <View key={`c${li}`} style={StyleSheet.absoluteFill}>
                <Brin
                  p={{ x: c.a.x + nx, y: c.a.y + ny }}
                  q={{ x: c.b.x + sg * nx, y: c.b.y + sg * ny }}
                  epaisseur={epaisseurBrin}
                />
                <Brin
                  p={{ x: c.a.x - nx, y: c.a.y - ny }}
                  q={{ x: c.b.x - sg * nx, y: c.b.y - sg * ny }}
                  epaisseur={epaisseurBrin}
                />
                <PoulieVue p={c.a} r={rPoulie} angle={angleDe(c.a)} />
                <PoulieVue p={c.b} r={rPoulie} angle={angleDe(c.b)} />
                <Chevron
                  c={{ x: c.a.x + dx * (c.croisee ? 0.3 : 0.5), y: c.a.y + dy * (c.croisee ? 0.3 : 0.5) }}
                  angle={Math.atan2(dy, dx)}
                  taille={Math.max(14, rPoulie * 1.6)}
                />
              </View>
            );
          })}
        </View>

        {L.rings.map((_, i) => (
          <View
            key={`m${i}`}
            testID={`anneau-${i}`}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={nomAnneau(i)}
            accessibilityValue={{ text: etatAnneau(i) }}
            accessibilityActions={[
              { name: 'increment', label: t('tournerH') },
              { name: 'decrement', label: t('tournerA') },
            ]}
            onAccessibilityAction={(e) => tourner(i, e.nativeEvent.actionName === 'increment' ? -1 : 1)}
            style={marqueur(i)}
          />
        ))}
        {aide ? (
          <MainGuide cx={serrureDe(aide.i).cx} cy={serrureDe(aide.i).cy} r={rayonMilieu(aide.i) * k} dir={aide.dir} />
        ) : null}
      </View>

      <View pointerEvents="box-none" style={[styles.entete, { paddingTop: ins.top + 6 }]}>
        {scene ? (
          <Pressable
            testID="passer"
            accessibilityRole="button"
            onPress={() => router.replace('/porte/1')}
            hitSlop={10}
            style={[styles.passer, { top: ins.top + 6 }]}>
            <Text style={styles.passerTexte}>{t('passer')}</Text>
          </Pressable>
        ) : (
          <Pressable
            testID="retour"
            accessibilityRole="button"
            accessibilityLabel={t('retour')}
            onPress={() => router.back()}
            style={[styles.rond, { top: ins.top + 6 }]}>
            <Icone
              name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
              size={18}
              color={colors.titre}
            />
          </Pressable>
        )}
        {scene ? (
          <Text testID="legende" style={styles.legende} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
            {t(legende)}
          </Text>
        ) : (
          <Text style={styles.titre} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {t('porte', { n })} · {t(`nomsPortes.${n}`)}
          </Text>
        )}
        <View style={styles.filet}>
          <View style={styles.trait} />
          <View style={styles.arc} />
          <View style={styles.trait} />
        </View>
      </View>

      {scene ? null : (
        <View pointerEvents="box-none" style={[styles.bas, { paddingBottom: Math.max(ins.bottom, 12) + 10 }]}>
          <View style={styles.ligne}>
            <Pressable
              testID="indice"
              accessibilityRole="button"
              onPress={demanderIndice}
              hitSlop={12}
              style={styles.indice}>
              <Text style={styles.indiceTexte}>{t('indice')}</Text>
            </Pressable>
            {/* Simple compteur, sans cadre : ce n'est pas un bouton. */}
            <Text testID="compteur" style={styles.compteurTexte} accessibilityLabel={t('gestes', { count: gestes })}>
              {t('gestes', { count: gestes })}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: colors.nuit },
  centre: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  entete: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  rond: {
    position: 'absolute',
    left: 18,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: jeu.bordVerre,
    backgroundColor: jeu.verre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titre: { fontFamily: fonts.titre, fontSize: fs(30), color: colors.titre, marginTop: 52, paddingHorizontal: 20 },
  filet: { flexDirection: 'row', alignItems: 'center', width: '64%', height: 14, marginTop: 2 },
  trait: { flex: 1, height: 1, backgroundColor: colors.or, opacity: 0.8 },
  arc: {
    width: 22,
    height: 11,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.or,
    marginBottom: 10,
  },
  lueurMoyeu: {
    position: 'absolute',
    backgroundColor: jeu.lueurDouce,
    shadowColor: jeu.lueur,
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  encoche: {
    position: 'absolute',
    borderRadius: 7,
    backgroundColor: jeu.lueurForte,
    shadowColor: jeu.lueur,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  brin: { position: 'absolute' },
  ombreBrin: { position: 'absolute', left: 1, right: 1, bottom: -2, backgroundColor: jeu.ombreBrin },
  poulie: { position: 'absolute' },
  chevron: { position: 'absolute', height: 2.5, borderRadius: 1.5, backgroundColor: jeu.lueur },
  bas: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, gap: 18 },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  indice: { minHeight: 44, justifyContent: 'center' },
  indiceTexte: { fontFamily: fonts.texte, fontSize: fs(22), color: colors.titre, textDecorationLine: 'underline' },
  compteurTexte: { fontFamily: fonts.texte, fontSize: fs(19), color: colors.titre, opacity: 0.7 },
  passer: { position: 'absolute', right: 20, minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  passerTexte: { fontFamily: fonts.texte, fontSize: fs(20), color: colors.titre, textDecorationLine: 'underline' },
  legende: {
    fontFamily: fonts.titre,
    fontSize: fs(28),
    lineHeight: fs(34),
    color: colors.titre,
    textAlign: 'center',
    marginTop: 64,
    paddingHorizontal: 28,
  },
  voile: { backgroundColor: jeu.voile, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28 },
  grandTitre: { fontFamily: fonts.titre, fontSize: fs(48), color: colors.titre },
  texte: { fontFamily: fonts.texte, fontSize: fs(21), color: colors.titre, textAlign: 'center' },
  boutonOmbre: {
    borderRadius: 34,
    shadowColor: jeu.ombre,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  bouton: {
    minHeight: 64,
    minWidth: 260,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: colors.or,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  boutonTexte: { fontFamily: fonts.texte, fontSize: fs(30), color: colors.texteBouton },
});
