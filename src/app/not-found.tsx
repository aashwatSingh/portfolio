import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/PageHeader.module.css';

export const metadata: Metadata = { title: 'Page not found' };
export default function NotFound() {
  return (
    <div className={`wrap ${styles.head}`}>
      <p className="label path"><span><b>404</b> {'//'} no such path</span></p>
      <h1 className="display title-page">Not here<span className="stop">.</span></h1>
      <div className={styles.row}>
        <p className={styles.sub}>That address doesn&apos;t match a page on this site.</p>
        <div className="actions"><Link className="btn btn-primary" href="/">Go home</Link></div>
      </div>
    </div>
  );
}
