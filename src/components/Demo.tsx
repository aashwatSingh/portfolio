'use client';

import { Component, type ComponentType, lazy, type LazyExoticComponent, type ReactNode, Suspense } from 'react';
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

/**
 * Keeps a demo that fails to download (a dropped connection, or a site update since the page was opened) from
 * taking the rest of the page with it. Reloading fetches the current files and comes back to the same project.
 */
class Contained extends Component<{ slug: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  reload = () => {
    if (document.getElementById(this.props.slug)) window.location.hash = this.props.slug;
    window.location.reload();
  };
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={styles.failed} role="alert">
        <p>This demo didn&apos;t load. The connection may have dropped.</p>
        <button type="button" className="btn btn-primary" onClick={this.reload}>Reload the page</button>
      </div>
    );
  }
}

export function Demo({ slug, name, tryIt }: { slug: string; name: string; tryIt: string }) {
  const Body = demos[slug];
  return (
    <section className={styles.demo} aria-label={`${name} demo`} data-demo={slug}>
      <div className={styles.bar}>
        <p className="label"><span className="live" aria-hidden="true" /> Demo</p>
        <p>{tryIt}</p>
      </div>
      <div className={styles.body}>
        <Contained slug={slug}>
          <Suspense fallback={<p className="label faint">Loading</p>}>
            <Body />
          </Suspense>
        </Contained>
      </div>
    </section>
  );
}
