export type SoundName = 'right' | 'partial' | 'wrong' | 'win' | 'lose';

interface Note {
  /** Début et durée, en secondes. */
  readonly at: number;
  readonly duration: number;
  readonly frequency: number;
  /** Fréquence d'arrivée, pour une note qui glisse. */
  readonly slideTo?: number;
  readonly wave?: OscillatorType;
  readonly volume?: number;
}

const bell = (at: number, frequency: number, duration = 0.45): readonly Note[] => [
  { at, frequency, duration, volume: 0.2 },
  // Une octave au-dessus, plus courte : c'est elle qui fait tinter la note.
  { at, frequency: frequency * 2, duration: duration / 2, volume: 0.07 },
];
const horn = (at: number, frequency: number, slideTo: number, duration: number): Note => ({
  at,
  frequency,
  slideTo,
  duration,
  wave: 'triangle',
  volume: 0.24,
});

/** Sons produits par l'application : aucun fichier à télécharger. Aucun ne dépasse deux secondes. */
const sounds: Readonly<Record<SoundName, readonly Note[]>> = {
  // Do, mi, sol montants.
  right: [...bell(0, 1046.5), ...bell(0.09, 1318.5), ...bell(0.18, 1568, 0.6)],
  partial: [...bell(0, 784), ...bell(0.12, 880, 0.5)],
  // Deux notes graves et rondes, qui retombent.
  wrong: [horn(0, 311, 294, 0.2), horn(0.2, 247, 185, 0.42)],
  // Petite fanfare, puis accord.
  win: [
    ...bell(0, 523.3),
    ...bell(0.13, 659.3),
    ...bell(0.26, 784),
    ...bell(0.39, 1046.5, 0.5),
    ...bell(0.62, 784, 1),
    ...bell(0.62, 1046.5, 1.1),
    ...bell(0.62, 1318.5, 1.2),
  ],
  // Trombone déçu.
  lose: [
    horn(0, 392, 385, 0.26),
    horn(0.28, 370, 363, 0.26),
    horn(0.56, 349, 342, 0.26),
    horn(0.84, 330, 262, 0.85),
  ],
};

const STORAGE_KEY = 'fastqcm-sound';
let isOn: boolean | undefined;
let context: AudioContext | undefined;

export function isSoundOn(): boolean {
  if (isOn === undefined) {
    try {
      isOn = localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
      isOn = true;
    }
  }
  return isOn;
}

export function setSoundOn(value: boolean): void {
  isOn = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
  } catch {
    // Stockage refusé par le navigateur : le choix vaut jusqu'à la fermeture de la page.
  }
}

/** À appeler pendant un clic : certains navigateurs n'autorisent le son qu'à ce moment. */
export function prepareSound(): AudioContext | undefined {
  if (!isSoundOn() || !('AudioContext' in window)) {
    return undefined;
  }
  context ??= new AudioContext();
  // Un refus du navigateur laisse simplement la partie muette.
  context.resume().catch(() => undefined);
  return context;
}

export function playSound(name: SoundName): void {
  const output = prepareSound();
  if (output !== undefined) {
    scheduleSound(output, name);
  }
}

export function scheduleSound(output: BaseAudioContext, name: SoundName): void {
  const start = output.currentTime + 0.02;
  for (const { at, duration, frequency, slideTo, wave = 'sine', volume = 0.2 } of sounds[name]) {
    const oscillator = output.createOscillator();
    const gain = output.createGain();
    const from = start + at;
    const to = from + duration;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, from);
    if (slideTo !== undefined) {
      oscillator.frequency.linearRampToValueAtTime(slideTo, to);
    }
    // Attaque et extinction progressives, pour éviter les claquements.
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(volume, from + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, to);
    oscillator.connect(gain).connect(output.destination);
    oscillator.start(from);
    oscillator.stop(to);
  }
}
