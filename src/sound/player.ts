import { SOUND } from '../config/timing';

export type Sound = 'chime' | 'saved';

const STORAGE_KEY = 'kitchen-answers-muted';

let context: AudioContext | null = null;
let output: GainNode | null = null;
let muted = readMuted();
const listeners = new Set<() => void>();

// Storage can be blocked. Then the choice lasts until the page closes.
function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'yes';
  } catch {
    return false;
  }
}

export const isMuted = () => muted;

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'yes' : 'no');
  } catch {
    // See readMuted.
  }
  if (context && output) output.gain.setTargetAtTime(next ? 0 : 1, context.currentTime, 0.01);
  listeners.forEach((listener) => listener());
}

export function subscribeToMuted(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Browsers only allow sound after a tap. Call this from the tap on Start the call. */
export function unlockSound() {
  if (!context) {
    if (typeof AudioContext === 'undefined') return;
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = muted ? 0 : 1;
    output.connect(context.destination);
  }
  void context.resume();
}

/** Silent until the call has been started with a tap. */
export function play(sound: Sound) {
  if (!context) return;
  // iPads pause audio when the tab is left.
  if (context.state !== 'running') void context.resume();

  switch (sound) {
    case 'chime': {
      const { chimeVolume: volume, chimeLength: length } = SOUND;
      SOUND.chimeNotes.forEach((pitch, index) => {
        const delay = index * SOUND.chimeGap;
        note({ pitch, delay, volume, length });
        // A quiet octave above makes it a bell instead of a beep.
        note({ pitch: pitch * 2, delay, volume: volume * 0.18, length: length / 2 });
      });
      return;
    }
    case 'saved':
      note({
        pitch: SOUND.savedFrom,
        riseTo: SOUND.savedTo,
        volume: SOUND.savedVolume,
        attack: 0.04,
        length: SOUND.savedLength,
      });
  }
}

interface Note {
  pitch: number;
  riseTo?: number;
  /** All times in seconds. */
  delay?: number;
  attack?: number;
  length: number;
  volume: number;
}

function note({ pitch, riseTo, delay = 0, attack = 0.006, length, volume }: Note) {
  if (!context || !output) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();

  oscillator.frequency.setValueAtTime(pitch, start);
  if (riseTo) oscillator.frequency.exponentialRampToValueAtTime(riseTo, start + length * 0.35);

  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(volume, start + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);

  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length);
}
