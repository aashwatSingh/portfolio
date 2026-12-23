import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { BEATS, hz, hzToCents, noteAt, NOTES, ScoreTracker } from '@/lib/song';

test('notes are in order, never overlap, and fit the song', () => {
  NOTES.slice(1).forEach((n, i) => expect(n.start).toBeGreaterThanOrEqual(NOTES[i].start + NOTES[i].length));
  expect(NOTES.at(-1)!.start + NOTES.at(-1)!.length).toBeLessThanOrEqual(BEATS);
  expect(noteAt(0)).toBeNull();
  expect(noteAt(NOTES[0].start)).toBe(NOTES[0]);
});

test('scoring counts within 50 cents and leaves out silence and rests', () => {
  const score = new ScoreTracker();
  const target = hz(-9);
  score.record(target * 2 ** (40 / 1200), target, 0.2, 0.02); // 40 cents sharp
  score.record(target * 2 ** (80 / 1200), target, 0.2, 0.02); // 80 cents sharp
  score.record(null, target, 0.2, 0.02);
  score.record(target, null, 0.2, 0.02);
  score.record(target, target, 0.001, 0.02); // too quiet to be a voice
  expect([score.frames, score.percent]).toEqual([2, 50]);
});

test('the pitch detector hears every note in the song', () => {
  let Detector: (new () => { detectPitch(frame: Float32Array): number | null }) | undefined;
  runInNewContext(readFileSync('public/pitch-worklet.js', 'utf8'), {
    AudioWorkletProcessor: class {},
    registerProcessor: (_: string, c: typeof Detector) => (Detector = c),
    sampleRate: 48000, Float32Array, Math,
  });
  const detector = new Detector!();
  for (const pitch of new Set(NOTES.map((n) => n.pitch))) {
    const frame = Float32Array.from({ length: 2048 }, (_, i) => Math.sin((2 * Math.PI * hz(pitch) * i) / 48000));
    expect(Math.abs(hzToCents(detector.detectPitch(frame)!, hz(pitch)))).toBeLessThan(10);
  }
});
