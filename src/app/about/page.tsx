import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { highlights, quote, roles, writing } from '@/content/about';
import { site } from '@/content/site';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'About', description: site.bio, alternates: { canonical: '/about' } };

export default function About() {
  return (
    <>
      <PageHeader
        path="/about"
        aside={site.location}
        title="About"
        actions={
          <>
            <a className="btn btn-primary" href={site.linkedin}>LinkedIn</a>
            <a className="btn" href={site.github}>GitHub</a>
          </>
        }
      >
        <p className={styles.bio}>{site.bio}</p>
      </PageHeader>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Highlights</h2>
        <ol className={styles.rows}>
          {highlights.map((h) => (
            <li key={h.title}>
              <span className="label faint">{h.when}</span>
              <div>
                <h3 className="display title-small">{h.title}</h3>
                <p className="muted">{h.text} <a className="link" href={h.href}>Read the post<span className="sr"> {h.title}</span></a></p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Experience</h2>
        <ul className={styles.rows}>
          {roles.map((e) => (
            <li key={e.title}>
              <span className="label faint">{e.when}</span>
              <div>
                <h3 className="display title-small">{e.title}</h3>
                <p>{e.role}</p>
                <p className="muted">{e.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section">
        <figure className={styles.quote}>
          <blockquote className="editorial">{quote.text}</blockquote>
          <figcaption><a className="link" href={quote.href}>{quote.when}</a></figcaption>
        </figure>
      </section>

      <section className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Writing</h2>
        <ul className={styles.rows}>
          {writing.map((w) => (
            <li key={w.title}>
              <span className="label faint">{w.when}</span>
              <div>
                <h3 className={styles.post}><a className="link" href={w.href}>{w.title}</a></h3>
                <p className="muted">{w.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className={`wrap ${styles.end}`}><Link className="btn" href="/resume">Read the resume</Link></p>
    </>
  );
}
