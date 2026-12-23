/**
 * The pieces of Songbox's player the demo needs. The scoring (cents, tolerance, which frames count) is copied
 * from apps/web/lib/micScoring.ts, and public/pitch-worklet.js is the same pitch detector the app uses.
 * The tune and its words were made up for this page.
 */
export interface Note {
  word: string;
  /** Semitones from A4 (440 Hz). */
  pitch: number;
  /** In beats. */
  start: number;
  length: number;
  line: number;
}

export const BPM = 92;
const LINES: [string, number, number][][] = [
  [['Check', -9, 1], ['the', -7, 0.5], ['line', -5, 1], ['be', -5, 0.5], ['fore', -7, 0.5], ['you', -9, 0.5], ['sign', -5, 2]],
  [['ev', -4, 0.5], ['ery', -4, 0.5], ['num', -2, 1], ['ber', -4, 0.5], ['needs', -5, 0.5], ['a', -7, 0.5], ['page', -9, 2.5]],
  [['If', -9, 0.5], ['the', -7, 0.5], ['sour', -5, 1], ['ces', -4, 0.5], ["don't", -2, 1], ['a', -4, 0.5], ['gree', -5, 2]],
  [['send', -4, 1], ['it', -5, 0.5], ['back', -7, 1], ['to', -10, 0.5], ['me', -9, 3]],
];
export const NOTES: Note[] = [];
let beat = 1;
LINES.forEach((words, line) => {
  for (const [word, pitch, length] of words) {
    NOTES.push({ word, pitch, start: beat, length, line });
    beat += length;
  }
  beat = Math.ceil(beat) + 2;
});
export const BEATS = beat;
/** One chord every four beats from beat one, as semitones from A4. */
export const CHORDS = [[-9, -5, -2], [-12, -9, -5], [-4, 0, 3], [-9, -5, -2], [-9, -5, -2], [-5, -2, 2], [-2, 2, 5], [-9, -5, -2]];
/** Syllables that run on into the next one, so the lyric reads as words. */
export const JOINS = new Set(['be', 'ev', 'num', 'sour', 'a:gree']);
export const joinsNext = (i: number) => {
  const next = NOTES[i + 1];
  if (!next || next.line !== NOTES[i].line) return false;
  return JOINS.has(NOTES[i].word) || JOINS.has(`${NOTES[i].word}:${next.word}`);
};

export const hz = (pitch: number) => 440 * 2 ** (pitch / 12);
export const pitchOf = (frequency: number) => 12 * Math.log2(frequency / 440);
/** The note under the playhead, or null in a rest. A little is trimmed so breaths don't count against you. */
export function noteAt(time: number): Note | null {
  return NOTES.find((n) => time >= n.start && time < n.start + n.length * 0.94) ?? null;
}

/** The same note in whichever octave is closest to the singer, so any voice can play. */
export const nearestOctave = (reference: number, live: number) => reference * 2 ** Math.round(Math.log2(live / reference));

export const hzToCents = (live: number, reference: number) => 1200 * Math.log2(live / reference);
export const ON_PITCH_TOLERANCE_CENTS = 50;

/** Percent of counted moments that were on pitch. Silence and rests are left out, never marked wrong. */
export class ScoreTracker {
  private counted = 0;
  private onPitch = 0;
  record(live: number | null, target: number | null, rms: number, floor: number): void {
    if (live === null || target === null || rms < floor) return;
    this.counted += 1;
    if (Math.abs(hzToCents(live, target)) <= ON_PITCH_TOLERANCE_CENTS) this.onPitch += 1;
  }
  get percent(): number {
    return this.counted === 0 ? 0 : (this.onPitch / this.counted) * 100;
  }
  get frames(): number {
    return this.counted;
  }
}
