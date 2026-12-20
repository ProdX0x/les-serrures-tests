import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import fr from './fr.json';

/**
 * Bibliothèque des langues. Pour ajouter une langue : déposer son fichier (ex. es.json, mêmes clés
 * que fr.json), l'ajouter ici, et ajouter son code dans app.json (ios.infoPlist.CFBundleLocalizations).
 */
const LANGUES = { fr, en } as const;
type Langue = keyof typeof LANGUES;
const LANGUE_DE_SECOURS: Langue = 'en';

const estDisponible = (code: string | null | undefined): code is Langue => !!code && code in LANGUES;

/** Première langue préférée du téléphone qui existe dans la bibliothèque, sinon l'anglais. */
const lng =
  getLocales()
    .map((l) => l.languageCode)
    .find(estDisponible) ?? LANGUE_DE_SECOURS;

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(LANGUES).map(([code, textes]) => [code, { translation: textes }])),
  lng,
  fallbackLng: LANGUE_DE_SECOURS,
  interpolation: { escapeValue: false },
});
export default i18n;
