import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import ja from './ja.json';
import ko from './ko.json';

/**
 * Bibliothèque des langues. Pour ajouter une langue : déposer son fichier (ex. de.json, mêmes clés
 * que fr.json), l'ajouter ici, et ajouter son code dans app.json (ios.infoPlist.CFBundleLocalizations).
 * Une écriture que la police latine n'a pas (japonais, coréen…) demande aussi sa police : voir theme.ts
 * et outils/polices-cjk.py.
 */
const LANGUES = { fr, en, es, ja, ko } as const;
export type Langue = keyof typeof LANGUES;
const LANGUE_DE_SECOURS: Langue = 'en';

const estDisponible = (code: string | null | undefined): code is Langue => !!code && code in LANGUES;

/** Première langue préférée du téléphone qui existe dans la bibliothèque, sinon l'anglais. */
export const langue: Langue =
  getLocales()
    .map((l) => l.languageCode)
    .find(estDisponible) ?? LANGUE_DE_SECOURS;

// eslint-disable-next-line import/no-named-as-default-member -- i18n.use est l'API documentée d'i18next.
void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(LANGUES).map(([code, textes]) => [code, { translation: textes }])),
  lng: langue,
  fallbackLng: LANGUE_DE_SECOURS,
  interpolation: { escapeValue: false },
});
export default i18n;
