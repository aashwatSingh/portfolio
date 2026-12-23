'use client';

import dynamic from 'next/dynamic';
import { Component, type ComponentType, type ReactNode, useSyncExternalStore } from 'react';
import styles from './Demo.module.css';

const never = () => () => {};
/** False in the page's HTML, true once React runs this part of the page. */
const useReady = () => useSyncExternalStore(never, () => true, () => false);

/**
 * On a project page the demo is in the HTML, so it can be seen before its code arrives. Until then it can't be
 * used, or a slider would move and change nothing.
 */
function whenReady({ default: Body }: { default: ComponentType }): ComponentType {
  return function ReadyDemo() {
    return <div className={styles.wait} inert={!useReady()}><Body /></div>;
  };
}

const loading = () => <p className="label faint">Loading</p>;

/**
 * Each demo is its own download, fetched when it's first opened. next/dynamic, unlike React.lazy, also links the
 * demo's styles in the page's HTML, so a demo that is there from the start never shows up unstyled.
 */
const demos: Record<string, ComponentType> = {
  'tax-shoebox': dynamic(() => import('@/demos/TaxShoebox').then(whenReady), { loading }),
  songbox: dynamic(() => import('@/demos/Songbox').then(whenReady), { loading }),
  walkthru: dynamic(() => import('@/demos/WalkThru').then(whenReady), { loading }),
  amended: dynamic(() => import('@/demos/Amended').then(whenReady), { loading }),
  linecheck: dynamic(() => import('@/demos/LineCheck').then(whenReady), { loading }),
  resurvey: dynamic(() => import('@/demos/Resurvey').then(whenReady), { loading }),
};

/**
 * Keeps a demo that fails to download (a dropped connection, or a site update since the page was opened) from
 * taking the rest of the page with it. Reloading fetches the current files and opens the same demo.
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
          <Body />
        </Contained>
      </div>
    </section>
  );
}
