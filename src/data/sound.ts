import { settingsStore } from './settings';

/**
 * Optional sound effects (off by default; toggle in Profile). Short original tones made by scripts/make-sounds.js.
 * Sounds never play when the setting is off or in farewell screens (callers pass `quiet`), and on iPhone they follow
 * the silent switch (playsInSilentMode is false).
 */
export type Sfx = 'tap' | 'correct' | 'almost' | 'celebrate' | 'stamp';

const FILES: Record<Sfx, number> = {
  tap: require('../../assets/sounds/tap.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  almost: require('../../assets/sounds/almost.wav'),
  celebrate: require('../../assets/sounds/celebrate.wav'),
  stamp: require('../../assets/sounds/stamp.wav'),
};

type Player = { play(): void; seekTo(s: number): Promise<void> };
const players: Partial<Record<Sfx, Player>> = {};
let ready = false;

function player(kind: Sfx): Player | null {
  try {
    if (!ready) {
      ready = true;
      const { setAudioModeAsync } = require('expo-audio');
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    if (!players[kind]) {
      const { createAudioPlayer } = require('expo-audio');
      players[kind] = createAudioPlayer(FILES[kind]) as Player;
    }
    return players[kind] ?? null;
  } catch {
    return null;
  }
}

export function playSfx(kind: Sfx, quiet = false) {
  if (quiet || !settingsStore.get().sound) return;
  const p = player(kind);
  if (!p) return;
  p.seekTo(0).catch(() => {});
  p.play();
}
