import { Dimensions } from 'react-native';

import { langue } from '@/i18n';

export const colors = {
  nuit: '#04152D',
  sol: '#0E1421',
  ivoire: '#F6E6CF',
  ivoireClair: '#FFF6E8',
  ivoireFonce: '#E2C9A3',
  or: '#D9B27A',
  texteBouton: '#1B1A1E',
  titre: '#F4E3C8',
} as const;
/** Polices par écriture : Cormorant pour l'alphabet latin, Noto Serif (réduite aux caractères du jeu) sinon. */
const POLICES = {
  latin: {
    titre: 'CormorantGaramond_500Medium',
    texte: 'CormorantGaramond_600SemiBold',
    citation: 'CormorantGaramond_500Medium_Italic',
  },
  ja: { titre: 'NotoSerifJP-Medium', texte: 'NotoSerifJP-SemiBold', citation: 'NotoSerifJP-Medium' },
  ko: { titre: 'NotoSerifKR-Medium', texte: 'NotoSerifKR-SemiBold', citation: 'NotoSerifKR-Medium' },
} as const;
export const fonts: { titre: string; texte: string; citation: string } =
  langue === 'ja' ? POLICES.ja : langue === 'ko' ? POLICES.ko : POLICES.latin;
export const jeu = {
  verre: 'rgba(255,255,255,0.05)',
  bordVerre: 'rgba(217,178,122,0.35)',
  lueur: '#FFCF6E',
  ombre: '#000000',
  ombreBrin: 'rgba(0,0,0,0.45)',
  lueurTuile: 'rgba(255,207,110,0.08)',
  lueurDouce: 'rgba(255,207,110,0.18)',
  lueurForte: 'rgba(255,207,110,0.22)',
  mainVoile: 'rgba(255,246,232,0.35)',
  mainWeb: 'rgba(255,246,232,0.85)',
  mainBord: 'rgba(255,246,232,0.9)',
  voile: 'rgba(4,10,24,0.72)',
} as const;

/** Tablette (iPad) : plus petit côté de l'écran ≥ 600 pt. L'app est en portrait plein écran, la taille ne change pas. */
const cote = Math.min(Dimensions.get('window').width, Dimensions.get('window').height);
export const tablette = cote >= 600;
/** Échelle des textes : 1 sur téléphone (inchangé), jusqu'à 1,35 sur grand iPad. */
export const echelle = tablette ? Math.min(1.35, (cote / 600) * 0.95 + 0.05) : 1;
/** Taille de texte adaptée à l'écran. */
export const fs = (n: number) => Math.round(n * echelle);
