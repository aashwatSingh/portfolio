import type { Metadata } from 'next';
import Link from 'next/link';
import { PathLabel } from '@/components/PageHeader';
import { Smoke } from '@/components/Smoke';
import { WorkList } from '@/components/WorkList';
import { highlights } from '@/content/about';
import { more, projects } from '@/content/projects';
import { site } from '@/content/site';
import styles from './page.module.css';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
  const split = site.bio.indexOf('. ') + 1; // The bio stays word for word; only its type size changes.
  return (
    <>
      <section className={styles.hero}>
        <Smoke />
        <div className={`wrap ${styles.heroBody}`}>
          <h1 className={`display ${styles.name}`}>
            <span>Aashwat</span> <span><span className="chrome">Singh</span><span className="stop" aria-hidden="true">.</span></span>
          </h1>
          <div className={styles.bio}>
            <p className="editorial">{site.bio.slice(0, split)}</p>
            <div>
              <p>{site.bio.slice(split).trim()}</p>
              <div className="actions">
                <a className="btn btn-primary" href="#work">Try the demos</a>
                <Link className="btn" href="/resume">Resume</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="wrap section" aria-labelledby="work-title">
        <PathLabel path="/work">Six products, six demos</PathLabel>
        <h2 id="work-title" className={`display title-section ${styles.title}`}>Try the work</h2>
        <WorkList rows={projects.map(({ slug, name, line, when, stack, tryIt }) => ({ slug, name, line, when, stack, tryIt }))} />

        <h3 className={`display title-small ${styles.also}`}>Also built</h3>
        <ul className={styles.more}>
          {more.map((m) => (
            <li key={m.name}>
              <p className="label faint">{m.when}</p>
              <h4 className="display title-small">{m.name}</h4>
              <p className="muted">{m.text}</p>
              <a className="link" href={m.link.href}>{m.link.label}<span className="sr"> {m.name}</span></a>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.skill} aria-labelledby="skill-title">
        <div className="bloom" aria-hidden="true" />
        <div className="wrap">
          <PathLabel path="/shwat-ui">A skill for Claude Code</PathLabel>
          <h2 id="skill-title" className={`display title-section ${styles.title}`}>SHWAT UI</h2>
          <div className={styles.skillRow}>
            <p className="editorial">I packed my own design system into a skill, then used it to build this page.</p>
            <Link className="btn btn-primary" href="/shwat-ui">See how it was made</Link>
          </div>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="about-title">
        <PathLabel path="/about">From LinkedIn</PathLabel>
        <h2 id="about-title" className={`display title-section ${styles.title}`}>Highlights</h2>
        <ol className={styles.log}>
          {highlights.slice(0, 5).map((h) => (
            <li key={h.title}>
              <span className="label faint">{h.when}</span>
              <h3 className="display title-small">{h.title}</h3>
              <p className="muted">{h.text}</p>
            </li>
          ))}
        </ol>
        <p className={styles.all}><Link className="btn" href="/about">Everything else</Link></p>
      </section>
    </>
  );
}
