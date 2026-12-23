'use client';

import { type FormEvent, useState } from 'react';
import { CATEGORIES, lookUp, type Source } from '@/lib/vendor';
import styles from './TaxShoebox.module.css';

const SAMPLES = ['AMAZON.COM*P71Q43B63 A', 'SQ *LUMEN PRINT LAB', 'STAPLES, INC. #221', 'Delta Air Lines 0067', 'Café Río #12'];
const STEPS: { source: Source; name: string }[] = [
  { source: 'correction', name: 'Your own correction' },
  { source: 'cache', name: 'Cache shared by all users' },
  { source: 'claude', name: 'Claude' },
];
interface Filed {
  raw: string;
  key: string;
  source: Source;
  category: string | null;
}

export default function TaxShoebox() {
  const [text, setText] = useState(SAMPLES[0]);
  const [corrections, setCorrections] = useState<ReadonlyMap<string, string>>(new Map());
  const [filed, setFiled] = useState<Filed[]>(() => [{ raw: SAMPLES[0], ...lookUp(SAMPLES[0], new Map()) }]);
  const now = filed[0];
  const category = CATEGORIES.find((c) => c.id === now.category);
  const reached = STEPS.findIndex((s) => s.source === now.source);

  const file = (raw: string) => {
    if (!raw.trim()) return;
    setText(raw);
    setFiled((list) => [{ raw, ...lookUp(raw, corrections) }, ...list]);
  };
  const move = (id: string) => {
    if (!id) return;
    setCorrections((m) => new Map(m).set(now.key, id));
    setFiled(([first, ...rest]) => [{ ...first, category: id }, ...rest]);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    file(text);
  };

  return (
    <div className={styles.grid}>
      <div>
        <form onSubmit={submit} className={styles.form}>
          <label className="label" htmlFor="tax-merchant">Merchant on the statement</label>
          <div className={styles.entry}>
            <input id="tax-merchant" className="field mono" value={text} maxLength={60} autoComplete="off" spellCheck={false} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary">File it</button>
          </div>
        </form>
        <p className="label faint">Or file one of these</p>
        <ul className={styles.samples}>
          {SAMPLES.map((s) => (
            <li key={s}><button type="button" className="btn plain" onClick={() => file(s)}>{s}</button></li>
          ))}
        </ul>
        <p className={styles.tally}>
          <span className="figure">{filed.length}</span> filed
          <span className="figure">{filed.filter((f) => f.source === 'claude').length}</span> needed Claude
        </p>
      </div>

      <div aria-live="polite">
        <p className={`mono ${styles.key}`}>
          <span className="faint">{now.raw}</span>
          <span>{now.key ? <>is <b>{now.key}</b></> : 'has no name in it, so nobody is asked'}</span>
        </p>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => {
            const state = reached < 0 || i > reached ? 'skip' : i === reached ? 'hit' : 'miss';
            return (
              <li key={s.source} data-state={state}>
                <span>{s.name}</span>
                <span className="label">{state === 'hit' ? (s.source === 'claude' ? 'Asked' : 'Answered') : state === 'miss' ? 'No answer' : 'Not needed'}</span>
              </li>
            );
          })}
        </ol>
        {category ? (
          <p className={styles.result}>
            <span className="figure">Line {category.line}</span>
            <span>{category.name}</span>
          </p>
        ) : (
          <p className={styles.ask}>
            {now.source === 'claude'
              ? 'Nobody has filed this vendor yet. In the app, Claude would choose the line here. This demo has no server, so you choose it.'
              : 'Type a merchant with a name in it.'}
          </p>
        )}
        {now.key && (
          <label className={styles.move}>
            <span className="label">{category ? 'Wrong line? Move it' : 'Choose a line'}</span>
            <select className="field" value={now.category ?? ''} onChange={(e) => move(e.target.value)}>
              {!category && <option value="">Schedule C line</option>}
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.line}: {c.name}</option>)}
            </select>
          </label>
        )}
        {corrections.has(now.key) && now.source !== 'correction' && (
          <p className={styles.note}>Saved as your correction. File {now.key} again and step one answers.</p>
        )}
      </div>
    </div>
  );
}
