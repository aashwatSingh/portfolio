'use client';

import { type ComponentType, lazy, type LazyExoticComponent, Suspense } from 'react';
import styles from './Demo.module.css';

/** Each demo is its own download, fetched when it's first opened. */
const demos: Record<string, LazyExoticComponent<ComponentType>> = {
  'tax-shoebox': lazy(() => import('@/demos/TaxShoebox')),
  songbox: lazy(() => import('@/demos/Songbox')),
  walkthru: lazy(() => import('@/demos/WalkThru')),
  amended: lazy(() => import('@/demos/Amended')),
  linecheck: lazy(() => import('@/demos/LineCheck')),
  resurvey: lazy(() => import('@/demos/Resurvey')),
};

export function Demo({ slug, name, tryIt }: { slug: string; name: string; tryIt: string }) {
  const Body = demos[slug];
  return (
    <section className={styles.demo} aria-label={`${name} demo`} data-demo={slug}>
      <div className={styles.bar}>
        <p className="label"><span className="live" aria-hidden="true" /> Demo</p>
        <p>{tryIt}</p>
      </div>
      <div className={styles.body}>
        <Suspense fallback={<p className="label faint">Loading</p>}>
          <Body />
        </Suspense>
      </div>
    </section>
  );
}
