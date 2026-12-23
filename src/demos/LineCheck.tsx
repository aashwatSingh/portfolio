'use client';

import { useState } from 'react';
import data from '@/data/linecheck.json';
import { type Attempt, formatAmount, type Page, type Question, verify, versionLabel } from '@/lib/linecheck';
import styles from './LineCheck.module.css';

const questions = data.questions as Question[];
const attempts = data.attempts as Record<string, Attempt[]>;
const pages = data.pages as unknown as Record<string, Page[]>;

const TITLES: Record<string, string> = {
  'maya-carryover': 'Maya: what loss carries into 2024?',
  'daniel-carryover': 'Daniel: what loss carries into 2024? (amended return)',
  'priya-carryover': 'Priya: what loss carries into 2024?',
  'maya-agi': 'Maya: what was the adjusted gross income?',
  'priya-taxable': 'Priya: what taxable income was reported?',
};
const NAMES: Record<string, string> = {
  grounded: 'Cites a source', found: 'Page exists', form: 'Right form', tax_year: 'Right year', current_version: 'Current version',
  line: 'Right line', value: 'Printed value', complete: 'Nothing missing', adds_up: 'Adds up', recomputed: 'Worked out again',
};

export default function LineCheck() {
  const [id, setId] = useState(questions[0].id);
  const [pick, setPick] = useState(1);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const question = questions.find((q) => q.id === id)!;
  const folder = pages[question.client];
  const scripted = attempts[id][pick];
  const attempt: Attempt = {
    ...scripted,
    citations: scripted.citations.map((c, i) => (i in edits ? { ...c, value: Number(edits[i]) || 0 } : c)),
  };
  const verdict = verify(question, attempt, folder);
  const failed = verdict.checks.filter((c) => !c.ok).length;
  const cited = [...new Set(attempt.citations.map((c) => `${c.doc}#${c.page}`))].map((k) => folder.find((p) => `${p.doc}#${p.page}` === k)!);

  const choose = (question: string, attempt: number) => {
    setId(question);
    setPick(attempt);
    setEdits({});
  };

  return (
    <div>
      <div className={styles.controls}>
        <label className={styles.question}>
          <span className="label">Question</span>
          <select className="field" value={id} onChange={(e) => choose(e.target.value, 0)}>
            {questions.map((q) => <option key={q.id} value={q.id}>{TITLES[q.id]}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Attempt">
          <p className="label">Attempt</p>
          <div className={styles.attempts}>
            {attempts[id].map((a, i) => {
              const ok = verify(question, a, folder).status === 'accept';
              return (
                <button key={i} type="button" className="btn plain" aria-pressed={i === pick} onClick={() => choose(id, i)}>
                  {i + 1}<span className={ok ? styles.ok : styles.bad} aria-hidden="true">{ok ? '✓' : '✕'}</span>
                  <span className="sr">{ok ? 'passes' : 'held back'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        <div>
          <p className={styles.answer}>
            <span className="label faint">The model says</span>
            <span className="figure">{formatAmount(attempt.answer)}</span>
          </p>
          {attempt.citations.length === 0 && <p className="muted">It cites nothing.</p>}
          {attempt.citations.map((c, i) => (
            <label key={`${id}-${pick}-${i}`} className={styles.cite}>
              <span className="mono">{c.doc} p.{c.page}, line {c.line}</span>
              <input className="field mono" type="number" step="50" value={edits[i] ?? String(c.value)} onChange={(e) => setEdits((o) => ({ ...o, [i]: e.target.value }))} aria-label={`Value cited from ${c.doc} page ${c.page} line ${c.line}`} />
            </label>
          ))}
          {cited.map((p) => (
            <figure key={`${p.doc}#${p.page}`} className={`paper ${styles.page}`}>
              <figcaption>
                <b>{p.formName}</b>
                <span>Tax year {p.year}, {versionLabel(p)}</span>
              </figcaption>
              <table>
                <tbody>
                  {p.rows.map(([line, label, printed]) => {
                    const hit = attempt.citations.some((c) => c.doc === p.doc && c.page === p.page && c.line === line);
                    return <tr key={line} data-cited={hit || undefined}><th scope="row">{line}</th><td>{label}</td><td>{printed}</td></tr>;
                  })}
                </tbody>
              </table>
            </figure>
          ))}
        </div>

        <div aria-live="polite">
          <p className={styles.verdict} data-ok={verdict.status === 'accept'}>
            <span className="display">{verdict.status === 'accept' ? 'Goes through' : 'Held back'}</span>
            <span>{failed ? `${failed} of ${verdict.checks.length} checks failed` : `All ${verdict.checks.length} checks passed`}</span>
          </p>
          <ul className={styles.checks}>
            {[...verdict.checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c, i) => (
              <li key={`${c.name}-${c.citation}-${i}`} data-ok={c.ok}>
                <span className="label">{NAMES[c.name] ?? c.name}<span className="sr">{c.ok ? ': passed' : ': failed'}</span></span>
                <span>{c.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
