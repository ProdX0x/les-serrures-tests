import { useSyncExternalStore } from 'react';
import { EMPTY_PROGRESS, migrateProgress, type Progress } from '@/domain/progress';
import { setHapticsEnabled } from '@/services/haptics';
import { setSoundEnabled } from '@/services/sound';
import { readJson, writeJson } from '@/services/storage';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  dpad: boolean;
}

const DEFAULT_SETTINGS: Settings = { sound: false, haptics: true, dpad: false };

interface AppState {
  progress: Progress;
  settings: Settings;
}

const KEY_PROGRESS = 'serrures.progress';
const KEY_SETTINGS = 'serrures.settings';

let state: AppState = {
  progress: migrateProgress(readJson(KEY_PROGRESS)),
  settings: { ...DEFAULT_SETTINGS, ...(readJson<Partial<Settings>>(KEY_SETTINGS) ?? {}) },
};
setSoundEnabled(state.settings.sound);
setHapticsEnabled(state.settings.haptics);

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, () => state.progress);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => state.settings);
}

export function getProgress(): Progress {
  return state.progress;
}

export function setProgress(p: Progress) {
  state = { ...state, progress: p };
  writeJson(KEY_PROGRESS, p);
  emit();
}

export function resetProgress() {
  setProgress(EMPTY_PROGRESS);
}

export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch };
  state = { ...state, settings };
  writeJson(KEY_SETTINGS, settings);
  setSoundEnabled(settings.sound);
  setHapticsEnabled(settings.haptics);
  emit();
}
