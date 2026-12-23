'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Project } from '@/content/projects';
import { Demo } from './Demo';
import styles from './WorkList.module.css';

type Row = Pick<Project, 'slug' | 'name' | 'line' | 'when' | 'stack' | 'tryIt'>;

/** Ruled rows. The first demo starts open; the rest open in place. */
export function WorkList({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ [rows[0].slug]: true });

  // /#songbox opens Songbox. A demo that failed to download comes back this way after a reload.
  useEffect(() => {
    const openLinked = () => {
      const slug = window.location.hash.slice(1);
      if (rows.some((r) => r.slug === slug)) setOpen((o) => ({ ...o, [slug]: true }));
    };
    openLinked();
    window.addEventListener('hashchange', openLinked);
    return () => window.removeEventListener('hashchange', openLinked);
  }, [rows]);

  return (
    <ul>
      {rows.map((p) => {
        const isOpen = Boolean(open[p.slug]);
        return (
          <li key={p.slug} className={styles.row} id={p.slug}>
            <p className={`label ${styles.meta}`}>
              <span>{p.when}</span>
              <span>{p.stack.join(' / ')}</span>
            </p>
            <h3 className={`display ${styles.name}`}>
              <Link href={`/work/${p.slug}`} className="glitch-host">
                <span className="glitch" data-text={p.name}>{p.name}</span>
              </Link>
            </h3>
            <div className={styles.under}>
              <p>{p.line}</p>
              <div className="actions">
                {/* A plain form until React is ready: an early tap opens the project's page, which has the same demo. */}
                <form
                  action={`/work/${p.slug}`}
                  onSubmit={(e) => {
                    e.preventDefault();
                    setOpen((o) => ({ ...o, [p.slug]: !isOpen }));
                  }}
                >
                  <button className={isOpen ? 'btn' : 'btn btn-primary'} aria-expanded={isOpen} aria-controls={`demo-${p.slug}`}>
                    {isOpen ? 'Close demo' : 'Try it'}
                    <span className="sr"> {p.name}</span>
                  </button>
                </form>
                <Link className="btn" href={`/work/${p.slug}`}>
                  How it works<span className="sr"> {p.name}</span>
                </Link>
              </div>
            </div>
            <div id={`demo-${p.slug}`} className={styles.demo} hidden={!isOpen}>
              {isOpen && <Demo slug={p.slug} name={p.name} tryIt={p.tryIt} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
