import { BEATS, BPM, CHORDS, hz, NOTES } from './song';

/** Plays the made-up tune with Web Audio. Changing key, tempo or the guide restarts the notes from the same beat. */
export class SongPlayer {
  readonly context = new AudioContext();
  private take: GainNode | null = null;
  private from = 0;
  private started = 0;
  private tone: { osc: OscillatorNode; gain: GainNode } | null = null;
  playing = false;
  key = 0;
  tempo = 1;
  guide = true;

  get beat(): number {
    return this.playing ? this.from + Math.max(0, this.context.currentTime - this.started) / this.secondsPerBeat : this.from;
  }
  private get secondsPerBeat(): number {
    return 60 / (BPM * this.tempo);
  }

  async play(from = 0): Promise<void> {
    await this.context.resume();
    this.silence();
    this.from = from;
    this.started = this.context.currentTime + 0.08;
    this.playing = true;
    this.schedule();
  }
  stop(): void {
    this.silence();
    this.playing = false;
    this.from = 0;
  }
  set(change: Partial<Pick<SongPlayer, 'key' | 'tempo' | 'guide'>>): void {
    const beat = this.beat;
    Object.assign(this, change);
    if (this.playing) void this.play(beat);
  }
  /** A steady tone at the pitch being dragged, or null to stop it. */
  hum(pitch: number | null): void {
    const now = this.context.currentTime;
    if (pitch === null) {
      this.tone?.gain.gain.setTargetAtTime(0, now, 0.03);
      this.tone?.osc.stop(now + 0.2);
      this.tone = null;
      return;
    }
    void this.context.resume();
    if (!this.tone) {
      const osc = new OscillatorNode(this.context, { type: 'triangle', frequency: hz(pitch) });
      const gain = new GainNode(this.context, { gain: 0 });
      osc.connect(gain).connect(this.context.destination);
      osc.start();
      gain.gain.setTargetAtTime(0.16, now, 0.02);
      this.tone = { osc, gain };
    }
    this.tone.osc.frequency.setTargetAtTime(hz(pitch), now, 0.015);
  }
  async close(): Promise<void> {
    this.silence();
    this.playing = false;
    await this.context.close();
  }

  private silence(): void {
    this.take?.disconnect();
    this.take = null;
  }
  private schedule(): void {
    const out = new GainNode(this.context, { gain: 0.9 });
    out.connect(this.context.destination);
    this.take = out;
    const at = (beat: number) => this.started + (beat - this.from) * this.secondsPerBeat;
    const note = (type: OscillatorType, frequency: number, start: number, length: number, level: number, attack = 0.02) => {
      if (start + length <= this.from) return;
      const t0 = Math.max(this.started, at(start));
      const t1 = at(start + length);
      const osc = new OscillatorNode(this.context, { type, frequency });
      const gain = new GainNode(this.context, { gain: 0 });
      gain.gain.setTargetAtTime(level, t0, attack);
      gain.gain.setTargetAtTime(0, Math.max(t0, t1 - 0.05), 0.04);
      osc.connect(gain).connect(out);
      osc.start(t0);
      osc.stop(t1 + 0.3);
    };
    if (this.guide) for (const n of NOTES) note('triangle', hz(n.pitch + this.key), n.start, n.length * 0.94, 0.2);
    CHORDS.forEach((chord, i) => {
      const start = 1 + i * 4;
      for (const pitch of chord) note('sine', hz(pitch + this.key), start, 3.9, 0.045, 0.12);
      for (const b of [0, 1.5, 2]) note('triangle', hz(chord[0] - 24 + this.key), start + b, b === 1.5 ? 0.4 : 1.2, 0.2);
    });
    for (let b = 1; b < BEATS; b++) this.tick(b, at, out);
  }
  private tick(beat: number, at: (beat: number) => number, out: AudioNode): void {
    if (beat < this.from) return;
    const kick = beat % 2 === 1;
    const osc = new OscillatorNode(this.context, { type: kick ? 'sine' : 'square', frequency: kick ? 120 : 6200 });
    const gain = new GainNode(this.context, { gain: 0 });
    const t = at(beat);
    if (kick) osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    gain.gain.setValueAtTime(kick ? 0.4 : 0.012, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (kick ? 0.2 : 0.04));
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.25);
  }
}

export interface PitchReading {
  hz: number | null;
  rms: number;
}
/** The microphone, through the same pitch detector the app uses. It's never recorded or played back. */
export class Mic {
  latest: PitchReading | null = null;
  private constructor(private stream: MediaStream, private nodes: AudioNode[]) {}

  static async open(context: AudioContext): Promise<Mic> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, autoGainControl: false, noiseSuppression: false },
    });
    await context.audioWorklet.addModule('/pitch-worklet.js');
    const source = context.createMediaStreamSource(stream);
    const detector = new AudioWorkletNode(context, 'pitch-detector');
    const mic = new Mic(stream, [source, detector]);
    detector.port.onmessage = (e: MessageEvent<PitchReading>) => {
      mic.latest = e.data;
    };
    source.connect(detector);
    return mic;
  }
  /** The newest reading, once. */
  take(): PitchReading | null {
    const reading = this.latest;
    this.latest = null;
    return reading;
  }
  close(): void {
    this.nodes.forEach((n) => n.disconnect());
    this.stream.getTracks().forEach((t) => t.stop());
  }
}
