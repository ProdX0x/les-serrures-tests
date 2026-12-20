import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const SOURCES = {
  step: require('@/assets/sounds/step.wav'),
  light: require('@/assets/sounds/light.wav'),
  link: require('@/assets/sounds/link.wav'),
  blocked: require('@/assets/sounds/blocked.wav'),
  hurt: require('@/assets/sounds/hurt.wav'),
  door: require('@/assets/sounds/door.wav'),
  tap: require('@/assets/sounds/tap.wav'),
  wait: require('@/assets/sounds/wait.wav'),
  win: require('@/assets/sounds/win.wav'),
  dead: require('@/assets/sounds/dead.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let enabled = false;
let ready = false;

/** Prépare les sons à la première activation seulement : son coupé = rien n'est chargé. */
async function ensureReady() {
  if (ready) return;
  ready = true;
  try {
    // Respecte le bouton silencieux de l'iPhone et ne coupe jamais la musique de l'utilisateur.
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {
    // ignoré
  }
  players = Object.fromEntries((Object.keys(SOURCES) as SoundName[]).map((k) => [k, createAudioPlayer(SOURCES[k])]));
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) void ensureReady();
}

export function playSound(name: SoundName) {
  if (!enabled) return;
  const p = players[name];
  if (!p) return;
  try {
    p.volume = 0.8;
    void p.seekTo(0);
    p.play();
  } catch {
    // un son raté ne doit jamais gêner le jeu
  }
}
