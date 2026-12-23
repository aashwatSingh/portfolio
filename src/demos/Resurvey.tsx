'use client';

import { type PointerEvent, useMemo, useState } from 'react';
import data from '@/data/resurvey.json';
import { type Bucket, DEFAULTS, fixed, type Result, run, type Segment, tally, type Town } from '@/lib/resurvey';
import styles from './Resurvey.module.css';

const town = data as unknown as Town;
const BUCKETS: [Bucket, string][] = [
  ['REVIEW_DATA_ANOMALY', 'Data anomaly'],
  ['REVIEW_AMBIGUOUS_METADATA', 'Unclear record'],
  ['AUTO_CARRY', 'Settled by the record'],
];
const DIALS = [
  { key: 'gain', label: 'A rise needs a reason past', min: 2, max: 20 },
  { key: 'dropNoise', label: 'Extra points a street may fall', min: 0, max: 14 },
  { key: 'rescore', label: 'Two scores of one photo may differ by', min: 5, max: 30 },
] as const;

const draw = (s: Segment) => s.line.map((l) => `M${l.map((p) => p.join(' ')).join('L')}`).join('');
const paths = town.segments.map(draw);
const dollars = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const title = (name: string) => name.toLowerCase().replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase());

function nearest(x: number, y: number): number {
  let best = -1;
  let distance = 26 ** 2;
  town.segments.forEach((s, i) => {
    for (const line of s.line)
      for (let k = 1; k < line.length; k++) {
        const [ax, ay] = line[k - 1];
        const [dx, dy] = [line[k][0] - ax, line[k][1] - ay];
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const d = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2;
        if (d < distance) [best, distance] = [i, d];
      }
  });
  return best;
}

export default function Resurvey() {
  const [cfg, setCfg] = useState(DEFAULTS);
  const results = useMemo(() => run(town, cfg), [cfg]);
  const totals = useMemo(() => tally(results), [results]);
  const flagged = useMemo(
    () => results.map((r, i) => [r, i] as const).filter(([r]) => r.status).sort((a, b) => a[0].segment.name.localeCompare(b[0].segment.name)),
    [results],
  );
  const queue = useMemo(
    () => results.map((r, i) => [r, i] as const).filter(([r]) => r.status && r.status !== 'AUTO_CARRY').sort((a, b) => Math.abs(b[0].delta) - Math.abs(a[0].delta)).slice(0, 5),
    [results],
  );
  const [picked, setPicked] = useState(() => queue[0][1]);
  const moved = DIALS.some((d) => cfg[d.key] !== DEFAULTS[d.key]);

  const click = (e: PointerEvent<SVGSVGElement>) => {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    const i = nearest(x, y);
    if (i >= 0) setPicked(i);
  };

  return (
    <div className={styles.grid}>
      <div>
        <svg className={styles.map} viewBox={`-8 -8 1016 ${town.height + 16}`} role="img" aria-label={`Map of Brookline: ${totals.flagged} of ${results.length} streets flagged`} onPointerUp={click}>
          <path className={styles.quiet} d={paths.filter((_, i) => !results[i].status).join('')} />
          {BUCKETS.map(([b]) => <path key={b} data-bucket={b} d={paths.filter((_, i) => results[i].status === b).join('')} />)}
          <path className={styles.picked} d={paths[picked]} />
        </svg>
        <label className={styles.find}>
          <span className="label">Or choose a flagged street</span>
          <select className="field" value={results[picked].status ? picked : ''} onChange={(e) => setPicked(Number(e.target.value))}>
            {!results[picked].status && <option value="">{title(results[picked].segment.name)}, not flagged</option>}
            {flagged.map(([r, i]) => <option key={i} value={i}>{title(r.segment.name)}</option>)}
          </select>
        </label>
        <Street result={results[picked]} />
      </div>

      <div>
        <p className={styles.total} aria-live="polite">
          <span className="figure">{totals.flagged}</span>
          <span>of {results.length.toLocaleString('en-US')} streets flagged</span>
        </p>
        <ul className={styles.legend}>
          {BUCKETS.map(([b, name]) => (
            <li key={b}><i data-bucket={b} aria-hidden="true" /><span>{name}</span><b>{totals.status[b]}</b></li>
          ))}
        </ul>
        <p className={`muted ${styles.caught}`}>
          The town&apos;s reviewers changed {totals.adjusted} scores by hand. {totals.caught} of them are in this queue.
        </p>

        <div className={styles.dials}>
          {DIALS.map((d) => (
            <label key={d.key}>
              <span>{d.label} <b>{cfg[d.key]}</b> points</span>
              <input type="range" min={d.min} max={d.max} value={cfg[d.key]} onChange={(e) => setCfg((c) => ({ ...c, [d.key]: Number(e.target.value) }))} />
            </label>
          ))}
          {moved && <button type="button" className="btn" onClick={() => setCfg(DEFAULTS)}>Reset</button>}
        </div>

        <p className="label faint">Most money at stake</p>
        <ul className={styles.queue}>
          {queue.map(([r, i]) => (
            <li key={r.segment.name}>
              <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
                <span>{title(r.segment.name)}</span><span>{dollars(r.delta)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Street({ result }: { result: Result }) {
  const { segment, before, findings, delta, status, planScore } = result;
  return (
    <section className={styles.street} aria-label="Selected street" aria-live="polite">
      <p className={`display title-small ${styles.name}`}>{title(segment.name)}</p>
      <p className={styles.scores}>
        <span>{town.prev.id} <b>{fixed(before, 1)}</b></span>
        <span>{town.now.id} <b>{fixed(segment.now, 1)}</b></span>
        {status === 'AUTO_CARRY' && <span>Plan uses <b>{fixed(planScore, 0)}</b></span>}
        {delta !== 0 && <span>{delta < 0 ? 'May be over-budgeted by' : 'May be under-budgeted by'} <b>{dollars(delta)}</b></span>}
      </p>
      {findings.length === 0 && <p className="muted">Nothing to explain. The change fits normal wear or the work on record.</p>}
      {findings.map((f) => (
        <p key={f.check} className="muted"><b>{f.title}.</b> {f.detail} {f.note}</p>
      ))}
    </section>
  );
}
