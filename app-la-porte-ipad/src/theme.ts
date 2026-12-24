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
  voile: 'rgba(4,10,24,0.72)',
} as const;
