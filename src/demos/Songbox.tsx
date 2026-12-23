'use client';

import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Mic, SongPlayer } from '@/lib/player';
import { BEATS, hz, hzToCents, joinsNext, nearestOctave, noteAt, NOTES, ON_PITCH_TOLERANCE_CENTS, pitchOf, ScoreTracker } from '@/lib/song';
import styles from './Songbox.module.css';

const LOW = -13;
const HIGH = 1;
const PLAYHEAD = 0.28;
const QUIET = 0.02; // Added to the noise heard before the first note, as the app does after calibrating.
const LINES = [...new Set(NOTES.map((n) => n.line))].map((line) => NOTES.filter((n) => n.line === line));

type MicState = 'off' | 'asking' | 'on' | 'blocked';
interface Dot {
  beat: number;
  pitch: number;
  ok: boolean;
}

export default function Songbox() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<SongPlayer | null>(null);
  const mic = useRef<Mic | null>(null);
  const drag = useRef<number | null>(null);
  const trail = useRef<Dot[]>([]);
  const score = useRef(new ScoreTracker());
  const floor = useRef(QUIET);
  const [playing, setPlaying] = useState(false);
  const [micState, setMicState] = useState<MicState>('off');
  const [key, setKey] = useState(0);
  const [tempo, setTempo] = useState(100);
  const [guide, setGuide] = useState(true);
  const [beat, setBeat] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [humming, setHumming] = useState(-6);

  const getPlayer = () => (player.current ??= new SongPlayer());

  /** Reads the voice, scores it against the note under the playhead, and remembers where to draw it. */
  const listen = useCallback((p: SongPlayer) => {
    const reading = drag.current !== null ? { hz: hz(drag.current + p.key), rms: 1 } : (mic.current?.take() ?? null);
    if (!reading) return;
    if (mic.current && drag.current === null && p.playing && p.beat < 1) floor.current = Math.min(0.06, Math.max(floor.current, reading.rms + QUIET));
    if (reading.hz === null || reading.rms < floor.current) return;
    const note = p.playing ? noteAt(p.beat) : null;
    const middle = hz((note?.pitch ?? -6) + p.key);
    const target = nearestOctave(middle, reading.hz);
    const ok = note !== null && Math.abs(hzToCents(reading.hz, target)) <= ON_PITCH_TOLERANCE_CENTS;
    if (p.playing) score.current.record(reading.hz, note ? target : null, reading.rms, floor.current);
    trail.current.push({ beat: p.beat, pitch: pitchOf((reading.hz * middle) / target) - p.key, ok });
    if (trail.current.length > 1500) trail.current.shift();
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const p = player.current;
      if (p) {
        listen(p);
        if (p.playing && p.beat >= BEATS) {
          p.stop();
          setPlaying(false);
          setBeat(0);
        }
      }
      if (canvas.current) paint(canvas.current, p?.beat ?? 0, trail.current, drag.current);
      if (p?.playing && now - last > 90) {
        last = now;
        setBeat(p.beat);
        setResult(score.current.frames ? Math.round(score.current.percent) : null);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [listen]);

  useEffect(
    () => () => {
      mic.current?.close();
      void player.current?.close();
      player.current = null;
    },
    [],
  );

  const toggle = async () => {
    const p = getPlayer();
    if (p.playing) {
      p.stop();
      setPlaying(false);
      setBeat(0);
      return;
    }
    trail.current = [];
    score.current = new ScoreTracker();
    floor.current = QUIET;
    setResult(null);
    setPlaying(true);
    await p.play();
  };
  const change = (next: { key?: number; tempo?: number; guide?: boolean }) => {
    const p = getPlayer();
    if (next.key !== undefined) setKey(next.key);
    if (next.tempo !== undefined) setTempo(next.tempo);
    if (next.guide !== undefined) setGuide(next.guide);
    p.set({ ...next, ...(next.tempo !== undefined && { tempo: next.tempo / 100 }) });
  };
  const toggleMic = async () => {
    if (mic.current) {
      mic.current.close();
      mic.current = null;
      setMicState('off');
      return;
    }
    setMicState('asking');
    try {
      mic.current = await Mic.open(getPlayer().context);
      setMicState('on');
      change({ guide: false }); // The mic would hear the guide and score that instead.
    } catch {
      setMicState('blocked');
    }
  };

  const singAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const pitch = Math.max(LOW, Math.min(HIGH, HIGH - ((e.clientY - box.top) / box.height) * (HIGH - LOW)));
    drag.current = pitch;
    getPlayer().hum(pitch + getPlayer().key);
  };
  const letGo = () => {
    if (drag.current === null) return;
    drag.current = null;
    player.current?.hum(null);
  };
  const press = (e: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') return letGo();
    if (!step) return;
    e.preventDefault();
    const pitch = Math.max(LOW, Math.min(HIGH, humming + (drag.current === null ? 0 : step)));
    drag.current = pitch;
    setHumming(pitch);
    getPlayer().hum(pitch + getPlayer().key);
  };

  const line = Math.max(0, LINES.findIndex((l) => beat < l.at(-1)!.start + l.at(-1)!.length + 1));

  return (
    <div>
      <div className={styles.words}>
        <p className={styles.line}>
          {LINES[line].map((n) => {
            const i = NOTES.indexOf(n);
            const sung = playing && beat >= n.start;
            const on = sung && beat < n.start + n.length;
            return <span key={i}><span data-on={on || undefined} data-sung={(sung && !on) || undefined}>{n.word}</span>{joinsNext(i) ? '' : ' '}</span>;
          })}
        </p>
        <p className={`faint ${styles.next}`}>{LINES[line + 1]?.map((n) => n.word + (joinsNext(NOTES.indexOf(n)) ? '' : ' ')).join('') ?? ' '}</p>
      </div>

      <canvas
        ref={canvas} className={styles.lane} role="slider" tabIndex={0} aria-label="Your pitch. Use the arrow keys to hum, Escape to stop."
        aria-valuemin={LOW} aria-valuemax={HIGH} aria-valuenow={humming} aria-valuetext={`${humming} semitones from A4`} aria-orientation="vertical"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); singAt(e); }}
        onPointerMove={(e) => drag.current !== null && e.buttons > 0 && singAt(e)}
        onPointerUp={letGo} onPointerCancel={letGo} onBlur={letGo} onKeyDown={press}
      />

      <div className={styles.controls}>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={toggle}>{playing ? 'Stop' : 'Play'}</button>
          <button type="button" className="btn" aria-pressed={micState === 'on'} disabled={micState === 'asking'} onClick={toggleMic}>{micState === 'on' ? 'Mic on' : micState === 'asking' ? 'Asking' : 'Use my mic'}</button>
          <button type="button" className="btn" aria-pressed={guide} onClick={() => change({ guide: !guide })}>Guide vocal</button>
        </div>
        <div className={styles.dials}>
          <label><span>Key <b>{key > 0 ? `+${key}` : key}</b></span><input type="range" min={-6} max={6} value={key} onChange={(e) => change({ key: Number(e.target.value) })} /></label>
          <label><span>Tempo <b>{tempo}%</b></span><input type="range" min={60} max={130} step={5} value={tempo} onChange={(e) => change({ tempo: Number(e.target.value) })} /></label>
        </div>
        <p className={styles.score}>
          <span className="figure" data-idle={result === null || undefined}>{result ?? 0}%</span>
          <span>{result === null ? 'Sing or drag while it plays' : 'on pitch, within half a semitone'}</span>
        </p>
      </div>
      <p className={styles.note} role="status">
        {micState === 'blocked' && 'The browser blocked the microphone. You can still drag on the lane to sing.'}
        {micState === 'on' && 'Listening. Any octave counts, and headphones help.'}
      </p>
    </div>
  );
}

/** Notes slide past a fixed playhead. The voice is a line of dots, green where it was on pitch. */
function paint(canvas: HTMLCanvasElement, beat: number, trail: Dot[], held: number | null): void {
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  const perBeat = Math.max(46, w / 13);
  const x = (b: number) => w * PLAYHEAD + (b - beat) * perBeat;
  const row = h / (HIGH - LOW);
  const y = (pitch: number) => (HIGH - pitch) * row;

  c.fillStyle = '#1b1b1f';
  for (let p = LOW + 1; p < HIGH; p += 2) c.fillRect(0, Math.round(y(p)), w, 1);
  for (const n of NOTES) {
    const left = x(n.start);
    const width = n.length * 0.94 * perBeat;
    if (left > w || left + width < 0) continue;
    const on = beat >= n.start && beat < n.start + n.length;
    c.fillStyle = on ? '#ededed' : beat > n.start ? '#3b3b41' : '#8b00ff';
    c.fillRect(left, y(n.pitch) - row / 2, width - 2, row);
  }
  c.fillStyle = '#ff0080';
  c.fillRect(w * PLAYHEAD - 1, 0, 2, h);
  for (const d of trail) {
    const left = x(d.beat);
    if (left < 0 || left > w) continue;
    c.fillStyle = d.ok ? '#3ddc97' : '#ffb800';
    c.fillRect(left - 2, y(d.pitch) - 2, 4, 4);
  }
  if (held !== null) {
    c.fillStyle = '#ffb800';
    c.fillRect(w * PLAYHEAD - 7, y(held) - 7, 14, 14);
  }
}
