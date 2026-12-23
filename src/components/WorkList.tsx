'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Project } from '@/content/projects';
import { Demo } from './Demo';
import styles from './WorkList.module.css';

type Row = Pick<Project, 'slug' | 'name' | 'line' | 'when' | 'stack' | 'tryIt'>;

/** Ruled rows. The first demo starts open; the rest open in place. */
export function WorkList({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ [rows[0].slug]: true });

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
                <button
                  type="button"
                  className={isOpen ? 'btn' : 'btn btn-primary'}
                  aria-expanded={isOpen}
                  aria-controls={`demo-${p.slug}`}
                  onClick={() => setOpen((o) => ({ ...o, [p.slug]: !isOpen }))}
                >
                  {isOpen ? 'Close demo' : 'Try it'}
                  <span className="sr"> {p.name}</span>
                </button>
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
