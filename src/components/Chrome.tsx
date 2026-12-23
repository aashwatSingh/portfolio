import Link from 'next/link';
import { nav, site } from '@/content/site';
import styles from './Chrome.module.css';

export function Header() {
  return (
    <header className={`${styles.header} no-print`}>
      <div className={`wrap ${styles.bar}`}>
        <Link href="/" className={`display glitch-host ${styles.mark}`} aria-label="Aashwat Singh, home">
          <span className="glitch" data-text="Aashwat">Aashwat</span>
          <span className="stop" aria-hidden="true">.</span>
        </Link>
        <nav aria-label="Main">
          <ul className={`label ${styles.nav}`}>
            {nav.map((n) => (
              <li key={n.path}>
                <Link href={n.href} className="glitch-host">
                  <span className="glitch" data-text={n.label}>{n.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className={`${styles.footer} no-print`}>
      <div className="wrap">
        <div className={styles.links}>
          <p className="editorial">Hiring for Summer 2027? Message me on LinkedIn.</p>
          <div className="actions">
            <a className="btn btn-primary" href={site.linkedin}>LinkedIn</a>
            <a className="btn" href={site.github}>GitHub</a>
            <Link className="btn" href="/resume">Resume</Link>
          </div>
        </div>
        <p className={`label path ${styles.fine}`}>
          <span>{site.name}, {site.location}</span>
          <span>Built with SHWAT UI and Claude Code</span>
        </p>
      </div>
      <p className={`display ${styles.word}`} aria-hidden="true">Singh<span className="stop">.</span></p>
    </footer>
  );
}
