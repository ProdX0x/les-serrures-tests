import * as WebBrowser from 'expo-web-browser';

/** Politique de confidentialité (français et anglais), aussi déclarée dans App Store Connect. */
export const PRIVACY_URL =
  'https://github.com/ProdX0x/les-serrures-tests/blob/pages-les-serrures/pages/les-serrures/confidentialite.md';

/** Ouvre la politique de confidentialité dans un navigateur intégré, sans quitter le jeu. */
export function openPrivacyPolicy() {
  return WebBrowser.openBrowserAsync(PRIVACY_URL).catch(() => undefined);
}
