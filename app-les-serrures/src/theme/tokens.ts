/**
 * Bibliothèque unique du thème « Seuil de nuit ».
 * Seul ce dossier a le droit d'écrire une couleur : le lint refuse toute couleur ailleurs.
 */
export const palette = {
  night900: '#060E15',
  night800: '#0A1720',
  night700: '#0F212D',
  night600: '#15303F',
  night500: '#1D4152',
  stone700: '#2A3238',
  stone500: '#4A535A',
  stone300: '#8A9298',
  stone100: '#C9CDD0',
  bronze900: '#3A2410',
  bronze700: '#6B4521',
  bronze500: '#A8743A',
  bronze300: '#D9A85E',
  gold500: '#F0B54A',
  gold300: '#FFD580',
  gold100: '#FFF1C9',
  teal700: '#0F6B63',
  teal500: '#179C8E',
  teal300: '#4FD6C4',
  teal100: '#B5F3EA',
  ember500: '#FF7A5C',
  ember300: '#FFB09C',
  leaf700: '#1E4A33',
  leaf500: '#2F6B45',
  cream: '#F7EBD3',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

/** Couleurs par rôle : les composants n'utilisent que celles-ci. */
export const colors = {
  background: palette.night800,
  backgroundDeep: palette.night900,
  surface: palette.night700,
  surfaceRaised: palette.night600,
  border: palette.night500,
  text: palette.cream,
  textMuted: palette.stone100,
  textFaint: palette.stone300,
  title: palette.gold300,
  accent: palette.gold500,
  primary: palette.teal500,
  primaryDeep: palette.teal700,
  primaryText: palette.white,
  danger: palette.ember500,
  star: palette.gold500,
  starEmpty: palette.night500,
  // jeu
  tile: palette.night600,
  tileEdge: palette.night900,
  tileLight: palette.night500,
  wall: palette.stone500,
  wallTop: palette.stone300,
  wallShadow: palette.stone700,
  shapeOff: palette.stone300,
  shapeOn: palette.gold300,
  shapeGlow: palette.gold500,
  shapeLinked: palette.teal300,
  shapeRefuse: palette.ember500,
  cubeTop: palette.teal100,
  cubeLeft: palette.teal300,
  cubeRight: palette.teal700,
  doorWood: palette.bronze700,
  doorWoodDark: palette.bronze900,
  doorMetal: palette.bronze300,
  doorLight: palette.gold100,
  arch: palette.stone500,
  archLight: palette.stone300,
  archDark: palette.stone700,
  leaf: palette.leaf500,
  leafDark: palette.leaf700,
  scrim: 'rgba(3, 8, 12, 0.72)',
  glassTint: 'rgba(23, 156, 142, 0.35)',
  glassBorder: 'rgba(255, 241, 201, 0.18)',
  goldHalo: 'rgba(240, 181, 74, 0.35)',
  goldHaloStrong: 'rgba(255, 213, 128, 0.75)',
  tealHalo: 'rgba(79, 214, 196, 0.45)',
  emberHalo: 'rgba(255, 122, 92, 0.45)',
  shadow: 'rgba(0, 0, 0, 0.55)',
  // relief du plateau et des touches
  grout: palette.night900,
  tileBevelLight: 'rgba(255, 241, 201, 0.16)',
  tileBevelDark: 'rgba(0, 0, 0, 0.35)',
  rockFaceTop: 'rgba(0, 0, 0, 0.45)',
  rockFaceBottom: 'rgba(0, 0, 0, 0.7)',
  rockEdge: 'rgba(255, 241, 201, 0.55)',
  contactShadow: 'rgba(0, 0, 0, 0.78)',
  frameDepth: 'rgba(0, 0, 0, 0.9)',
  frameRim: 'rgba(255, 241, 201, 0.55)',
  keyOutline: 'rgba(2, 10, 14, 0.95)',
  keyShine: 'rgba(255, 255, 255, 0.35)',
  keyLipTeal: '#0A4F49',
  keyLipSlate: '#0A1C27',
  keySlateTop: '#43667A',
  keySlateMid: '#284A5C',
  keyOff: '#13232D',
  transparent: palette.transparent,
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radii = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Taille minimale d'une cible tactile (Apple : 44 pt). */
export const touch = { min: 44, comfortable: 56 } as const;

export const fonts = {
  title: 'Cinzel_700Bold',
  titleRegular: 'Cinzel_600SemiBold',
} as const;

export const type = {
  hero: { fontFamily: fonts.title, fontSize: 44, lineHeight: 52, letterSpacing: 0.5 },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: fonts.titleRegular, fontSize: 20, lineHeight: 26 },
  body: { fontSize: 17, lineHeight: 24 },
  bodyStrong: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18 },
  button: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
} as const;

export const motion = {
  /** Durées des micro-animations (ms). */
  tap: 120,
  quick: 200,
  normal: 280,
  slow: 600,
  ceremony: 1600,
} as const;

export const theme = { palette, colors, spacing, radii, touch, fonts, type, motion } as const;
export type Theme = typeof theme;
