import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { Liquid } from '@/components/Liquid';
import { ThemeSample } from '@/components/ThemeSample';
import { files, rules, steps, traps, usedIn } from '@/content/shwat-ui';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'SHWAT UI',
  description: 'How I turned my own design system into a skill for Claude Code, then used it to build this site.',
  alternates: { canonical: '/shwat-ui' },
};

export default function ShwatUi() {
  return (
    <>
      <div className={styles.hero}>
        <Liquid />
        <PageHeader path="/shwat-ui" aside="Dec 2026" title={<><span className="chrome">SHWAT</span> UI<span className="stop" aria-hidden="true">.</span></>}>
          <p className={styles.intro}>
            A design system packed as a skill: a folder of instructions and files that Claude Code reads when I ask for this look.
            It knows the colors, the type, the rules and the mistakes to avoid. This page was built with it.
          </p>
        </PageHeader>
      </div>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">How I made it</h2>
        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="label" aria-hidden="true">{i + 1}</span>
              <h3 className="display title-small">{s.title}</h3>
              <p className="muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section">
        <h2 className={`display title-section ${styles.title}`}>Try the parts</h2>
        <ThemeSample />
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">In the folder</h2>
        <ul className={styles.rows}>
          {files.map((f) => (
            <li key={f.name}>
              <h3 className="mono">{f.name}</h3>
              <span className="label faint">{f.size}</span>
              <p className="muted">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">The rules</h2>
        <dl className={styles.rules}>
          {rules.map(([name, text]) => (
            <div key={name}><dt className="display title-small">{name}</dt><dd className="muted">{text}</dd></div>
          ))}
        </dl>
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Traps it knows</h2>
        <ul className={styles.rows}>
          {traps.map((t) => (
            <li key={t.title}>
              <h3 className="display title-small">{t.title}</h3>
              <p className="muted">{t.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Where it runs</h2>
        <ul className={styles.rows}>
          {usedIn.map((u) => (
            <li key={u.name}>
              <h3 className="display title-small">
                {u.href.startsWith('/') ? <Link className="link" href={u.href}>{u.name}</Link> : <a className="link" href={u.href}>{u.name}</a>}
              </h3>
              <p className="muted">{u.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
