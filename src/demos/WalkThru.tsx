'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './WalkThru.module.css';

type Kind = 'NEW DAMAGE' | 'ALREADY THERE' | 'NO CHANGE';
interface Item {
  name: string;
  before: { src: string; when: string; note: string; hash: string };
  after: { src: string; when: string; note: string; hash: string };
  kind: Kind;
  confidence: number;
  finding: string;
  fee: string;
  disputed?: string;
}

const HASH = {
  blinds: '6780d9335a9bab427b81b0fad1235e5258ea3c169c2889520cb5535990c5dc9c',
  broken: '06bf26148824dc04869532896c4355a02732bb47abd0aad660843f609c1c3e3e',
  desk: '579885bad90240eff8aef07149b665b0a5757b74527e6aff858611861e9a9997',
  ring: '4ee67eb0f70dce40a2c06e2996d12fc3710b21187eddf47afb46658e869ccbb7',
  sink: '16174b3cdcae67f281f1413635281ee21014e839dc7d888a47afcdc1d280d242',
  door: '319c1e5f9250a880e120210aca179d10b5635505bf296c55f1f433c44781f77f',
};
/** The app's own sample rooms, fingerprints and pre-written review answers (src/lib/mockData.js, mockDb.js). */
const ITEMS: Item[] = [
  { name: 'Window blinds', kind: 'NEW DAMAGE', confidence: 92, fee: '$45.00 suggested',
    before: { src: 'blinds', when: 'Aug 18', note: 'All slats intact and string mechanism works.', hash: HASH.blinds },
    after: { src: 'blinds-broken', when: 'Nov 7', note: 'Bottom two slats snapped accidentally while moving boxes.', hash: HASH.broken },
    finding: 'The move-in photo shows all slats intact. The move-out photo shows two broken slats.' },
  { name: 'Study desk', kind: 'NEW DAMAGE', confidence: 88, fee: '$85.00 suggested',
    before: { src: 'desk', when: 'Aug 19', note: 'Scratch on corner.', hash: HASH.desk },
    after: { src: 'desk-water-ring', when: 'Nov 6', note: 'Cleaned the desk, light mark left.', hash: HASH.ring },
    finding: 'The water ring is not in the move-in photo. The old corner scratch was already there.' },
  { name: 'Bathroom sink', kind: 'ALREADY THERE', confidence: 90, fee: '$120.00 waived',
    before: { src: 'sink', when: 'Aug 18', note: 'Hairline crack near drain present at move-in.', hash: HASH.sink },
    after: { src: 'sink', when: 'Nov 7', note: 'Same hairline crack near the drain. Nothing new.', hash: HASH.sink },
    finding: 'The hairline crack near the drain is visible in both photos.',
    disputed: 'The crack was documented at move-in on Aug 18 at 10:19 AM. Please compare the photos.' },
  { name: 'Main door', kind: 'NO CHANGE', confidence: 94, fee: 'No charge',
    before: { src: 'door', when: 'Aug 18', note: 'Paint clean, lock works smoothly.', hash: HASH.door },
    after: { src: 'door', when: 'Nov 7', note: 'Clean, keys returned.', hash: HASH.door },
    finding: 'No visible differences between the two photos.' },
];
const src = (name: string) => `/walkthru/${name}.jpg`;

const steps = (item: Item): [string, string][] => [
  ['compare_photos', `${item.name}: ${item.kind.toLowerCase()}, ${item.confidence}% confident`],
  ...(item.disputed ? [['get_dispute_evidence', `The student wrote: "${item.disputed}"`] as [string, string]] : []),
  ...(item.kind === 'NO CHANGE' ? [] : [['calculate_fee', item.fee] as [string, string]]),
  ['submit_review', 'Sent to housing, who decides'],
];

export default function WalkThru() {
  const [pick, setPick] = useState(0);
  const item = ITEMS[pick];
  return (
    <div>
      <div className={styles.items} role="group" aria-label="Item">
        {ITEMS.map((it, i) => (
          <button key={it.name} type="button" className="btn plain" aria-pressed={i === pick} onClick={() => setPick(i)}>{it.name}</button>
        ))}
      </div>
      <div className={styles.grid} key={item.name}>
        <Compare item={item} />
        <div>
          <Review item={item} />
          <Fingerprint item={item} />
        </div>
      </div>
    </div>
  );
}

function Compare({ item }: { item: Item }) {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div className={styles.frame} ref={frame}>
        <img src={src(item.after.src)} width={1024} height={768} alt={`${item.name} at move-out, ${item.after.when}. ${item.after.note}`} />
        <img className={styles.before} src={src(item.before.src)} width={1024} height={768} alt={`${item.name} at move-in, ${item.before.when}. ${item.before.note}`} />
        <span className={styles.edge} aria-hidden="true" />
        <input
          type="range" min={0} max={100} defaultValue={50} aria-label="Slide between move-in and move-out"
          onInput={(e) => frame.current?.style.setProperty('--at', `${e.currentTarget.value}%`)}
        />
      </div>
      <dl className={styles.notes}>
        <div><dt className="label faint">Move-in, {item.before.when}</dt><dd>{item.before.note}</dd></div>
        <div><dt className="label faint">Move-out, {item.after.when}</dt><dd>{item.after.note}</dd></div>
      </dl>
    </div>
  );
}

function Review({ item }: { item: Item }) {
  const all = steps(item);
  const [shown, setShown] = useState(0);
  const running = shown > 0 && shown < all.length;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setShown((n) => n + 1), 650);
    return () => clearTimeout(timer);
  }, [running, shown]);

  return (
    <section aria-label="Agent review" className={styles.review}>
      <div className={styles.head}>
        <p className="label">Agent review</p>
        <button type="button" className="btn btn-primary" disabled={running} onClick={() => setShown(1)}>
          {running ? 'Reviewing' : shown ? 'Run it again' : 'Run the review'}
        </button>
      </div>
      <ol className={styles.trace} aria-live="polite">
        {all.slice(0, shown).map(([tool, text]) => (
          <li key={tool}><span className="mono">{tool}</span><span>{text}</span></li>
        ))}
      </ol>
      {shown === all.length && (
        <div className={styles.result} data-kind={item.kind}>
          <p className="display">{item.kind}</p>
          <p className="muted">{item.finding}</p>
        </div>
      )}
      {shown === 0 && <p className="muted">These answers were written ahead of time. The live agent needs a server.</p>}
    </section>
  );
}

async function sha256(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Real: the photo is downloaded and hashed in the browser, then compared with the fingerprint on record. */
function Fingerprint({ item }: { item: Item }) {
  const [changed, setChanged] = useState(false);
  const [now, setNow] = useState('');
  const { src: name, hash } = item.after;

  useEffect(() => {
    let current = true;
    (async () => {
      const bytes = await (await fetch(src(name))).arrayBuffer();
      if (changed) new Uint8Array(bytes)[bytes.byteLength >> 1] ^= 1;
      const value = await sha256(bytes);
      if (current) setNow(value);
    })().catch(() => current && setNow('The photo could not be loaded'));
    return () => {
      current = false;
    };
  }, [name, changed]);

  const same = now === hash;
  return (
    <section aria-label="Photo fingerprint">
      <div className={styles.head}>
        <p className="label">Photo fingerprint</p>
        <button type="button" className="btn" aria-pressed={changed} onClick={() => setChanged((c) => !c)}>{changed ? 'Undo the change' : 'Change one byte'}</button>
      </div>
      <dl className={`mono ${styles.hash}`}>
        <div><dt>On record</dt><dd>{hash}</dd></div>
        <div data-same={now ? same : undefined}><dt>This photo</dt><dd>{now || 'Computing'}</dd></div>
      </dl>
      <p className={styles.match} data-same={now ? same : undefined} aria-live="polite">
        {!now ? ' ' : same ? 'Match. The photo is the one that was registered.' : 'Mismatch. The photo changed after it was registered.'}
      </p>
    </section>
  );
}
