import Storage from 'expo-sqlite/kv-store';

/** Stockage local durable (SQLite) : survit aux mises à jour de l'app. Ne plante jamais. */
export function readJson<T>(key: string): T | null {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    Storage.setItemSync(key, JSON.stringify(value));
  } catch {
    // Écriture impossible (disque plein…) : le jeu continue, la sauvegarde sera retentée au prochain geste.
  }
}
