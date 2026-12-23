import type { ReactNode } from 'react';
import { indexOf } from '@/content/site';
import styles from './PageHeader.module.css';

/** Path label, title, then one ruled row with the subtitle on the left and the actions on the right. */
export function PageHeader({ path, aside, title, long, children, actions }: {
  path: string; aside?: ReactNode; title: ReactNode; long?: boolean; children?: ReactNode; actions?: ReactNode;
}) {
  return (
    <div className={`wrap ${styles.head}`}>
      <PathLabel path={path}>{aside}</PathLabel>
      <h1 className={`display ${long ? styles.long : 'title-page'}`}>{title}</h1>
      {(children || actions) && (
        <div className={styles.row}>
          <div className={styles.sub}>{children}</div>
          {actions && <div className="actions">{actions}</div>}
        </div>
      )}
    </div>
  );
}

export function PathLabel({ path, children }: { path: string; children?: ReactNode }) {
  return (
    <p className="label path">
      <span><b>{indexOf(path)}</b> {'//'} {path}</span>
      {children && <span>{children}</span>}
    </p>
  );
}
