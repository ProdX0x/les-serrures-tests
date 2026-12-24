// Petites préférences gardées sur l'appareil (fichier JSON dans les Documents de l'app).
// Sur le web : localStorage. Si rien n'est disponible : mémoire seulement, sans erreur.
import { Platform } from 'react-native';

import { avecRecord, type Records } from '@/domain/progression';

type Prefs = { introVue?: boolean; records?: Records };
let cache: Prefs | null = null;
const NOM = 'preferences.json';

function fichier() {
  // Chargé à la demande pour ne jamais casser le démarrage si le module natif manque.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('expo-file-system') as typeof import('expo-file-system');
  return new fs.File(fs.Paths.document, NOM);
}

export async function lirePrefs(): Promise<Prefs> {
  if (cache) return cache;
  try {
    if (Platform.OS === 'web') cache = JSON.parse(globalThis.localStorage?.getItem(NOM) ?? '{}') as Prefs;
    else {
      const f = fichier();
      cache = f.exists ? (JSON.parse(await f.text()) as Prefs) : {};
    }
  } catch {
    cache = {};
  }
  return cache ?? {};
}

export async function ecrirePrefs(p: Partial<Prefs>): Promise<void> {
  cache = { ...(await lirePrefs()), ...p };
  try {
    const txt = JSON.stringify(cache);
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(NOM, txt);
    else {
      const f = fichier();
      if (!f.exists) f.create();
      f.write(txt);
    }
  } catch {
    // Préférence non gardée : l'intro se rejouera au prochain lancement, rien de grave.
  }
}

/** Note une porte ouverte (meilleur nombre de gestes gardé). */
export async function enregistrerPorte(n: number, gestes: number): Promise<void> {
  const p = await lirePrefs();
  await ecrirePrefs({ records: avecRecord(p.records ?? {}, n, gestes) });
}
