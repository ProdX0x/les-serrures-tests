import * as SplashScreen from 'expo-splash-screen';

// L'écran de démarrage reste affiché jusqu'à ce que l'accueil ait ses images,
// pour ne jamais montrer une scène vide. Délai de secours si rien ne le signale.
const SECOURS_MS = 700;
export const FONDU_DEMARRAGE = 500;
let cache = false;
let polices = false;
let accueil = false;
let minuterie: ReturnType<typeof setTimeout> | undefined;

function cacher() {
  if (cache) return;
  cache = true;
  if (minuterie) clearTimeout(minuterie);
  void SplashScreen.hideAsync();
}

export function preparerDemarrage() {
  void SplashScreen.preventAutoHideAsync();
  SplashScreen.setOptions({ fade: true, duration: FONDU_DEMARRAGE });
}

export function policesPretes() {
  if (polices) return;
  polices = true;
  if (accueil) cacher();
  else minuterie = setTimeout(cacher, SECOURS_MS);
}

export function accueilPret() {
  accueil = true;
  if (polices) cacher();
}
