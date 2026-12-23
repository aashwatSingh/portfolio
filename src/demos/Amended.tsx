'use client';

import { useState } from 'react';
import { compare, highlight, type Piece } from '@/lib/amended';
import styles from './Amended.module.css';

/** Sentences from North Carolina Medicaid Clinical Coverage Policies 8F and 10A, as Amended reads them. */
const RULES = [
  { name: 'Therapy visits a year', old: ['Policy 10A, January 2020', '5.4, page 21'], new: ['October 2026', '5.3.a, page 20'],
    was: 'A beneficiary can receive a maximum of 27 therapy treatment visits per calendar year across all therapy disciplines combined (occupational therapy, physical therapy and speech/language therapy).',
    now: 'A total maximum of 30 treatment visits per calendar year combined across occupational and physical therapy habilitative services.' },
  { name: 'Deadline for a diagnosis', old: ['Policy 8F, December 2020', '3.2.1, page 8'], new: ['August 2026', '3.2.1.d, page 9'],
    was: 'Individuals should have an ASD diagnosis within six months of the provisional diagnosis.',
    now: 'beneficiary must have an ASD diagnosis within six months of the provisional diagnosis.' },
  { name: 'Length of a reauthorization', old: ['Policy 8F, December 2020', '5.1, page 14'], new: ['August 2026', '5.1.1, page 15'],
    was: 'Reauthorization Medicaid and NCHC cover up to 180 calendar days for the reauthorization, based on the medical necessity documented in the Treatment Plan, the authorization request form, and supporting documentation.',
    now: 'Medicaid reauthorization is based on the medical necessity documented in the Treatment Plan, the authorization request form, and supporting documentation.' },
  { name: 'When to discharge', old: ['Policy 8F, December 2020', '3.2.4.i.2, page 11'], new: ['August 2026', '3.2.8.h.2, page 12'],
    was: 'there is a clinically sound expectation that ongoing treatment interventions are needed to sustain functional gains; or',
    now: 'there is not a clinically sound expectation that ongoing treatment interventions are needed to sustain functional gains; or' },
  { name: 'Age of a service order', old: ['Policy 8F, December 2020', '3.2.2, page 9'], new: ['August 2026', '3.2.6, page 11'],
    was: 'Service orders are valid for one year.',
    now: 'Service orders are valid for one year, which is distinct from the prior authorization period (refer to subsection 5.1 Prior Approval for more information).' },
  { name: 'Signature on a service order', old: ['Policy 8F, December 2020', '3.2.2, page 9'], new: ['August 2026', '3.2.6, page 10'],
    was: 'Each service order must be signed and dated by the authorizing professional and must indicate the date on which the service was ordered.',
    now: 'Each service order must be signed and dated by the authorizing professional and must indicate the date on which the service was ordered.' },
];
const VERDICTS = {
  changed: ['Edit the checklist', 'Something a reviewer has to check is different.'],
  reworded: ['Read it again', 'The wording moved, but no number, code, "not" or "must" did. A person decides if the meaning did.'],
  same: ['Still holds', 'Word for word the same rule.'],
} as const;

const Marked = ({ pieces }: { pieces: Piece[] }) =>
  pieces.map((p, i) => <span key={i}>{i > 0 && ' '}{p.changed ? <mark>{p.text}</mark> : p.text}</span>);

export default function Amended() {
  const [pick, setPick] = useState(0);
  const [now, setNow] = useState(RULES[0].now);
  const rule = RULES[pick];
  const { status, found } = compare(rule.was, now);
  const marks = highlight(rule.was, now);
  const [verdict, meaning] = VERDICTS[status];

  const choose = (i: number) => {
    setPick(i);
    setNow(RULES[i].now);
  };

  return (
    <div>
      <div className={styles.rules} role="group" aria-label="Checklist item">
        {RULES.map((r, i) => (
          <button key={r.name} type="button" className="btn plain" aria-pressed={i === pick} onClick={() => choose(i)}>{r.name}</button>
        ))}
      </div>

      <div className={styles.editions}>
        <div>
          <p className="label"><span>{rule.old[0]}</span> <span className="faint">{rule.old[1]}</span></p>
          <p className={styles.text}><Marked pieces={marks.before} /></p>
        </div>
        <div>
          <p className="label"><span>{rule.new[0]}</span> <span className="faint">{rule.new[1]}</span></p>
          <p className={styles.text} data-new><Marked pieces={marks.after} /></p>
        </div>
      </div>

      <div className={styles.under}>
        <div className={styles.verdict} data-status={status} aria-live="polite">
          <p className="display">{verdict}</p>
          {found.length > 0 && <ul className="mono">{found.map((f) => <li key={f}>{f}</li>)}</ul>}
          <p className="muted">{meaning}</p>
        </div>
        <div className={styles.edit}>
          <label className="label" htmlFor="amended-new">Rewrite the new edition</label>
          <textarea id="amended-new" className="field" rows={5} maxLength={600} value={now} onChange={(e) => setNow(e.target.value)} />
          {now !== rule.now && <button type="button" className="btn" onClick={() => setNow(rule.now)}>Put it back</button>}
        </div>
      </div>
    </div>
  );
}
