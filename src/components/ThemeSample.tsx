'use client';

import { useState } from 'react';
import { page, swatches } from '@/content/shwat-ui';
import { contrast } from '@/lib/contrast';
import styles from './ThemeSample.module.css';

/** The same components in both themes, with every color's contrast worked out from its hex value. */
export function ThemeSample() {
  const [theme, setTheme] = useState<'night' | 'paper'>('night');
  const [sent, setSent] = useState(0);

  return (
    <div className={`${styles.sample} ${theme === 'paper' ? 'paper' : ''}`}>
      <div className={styles.head}>
        <p className="label"><b>01</b> {'//'} /sample</p>
        <div className="actions" role="group" aria-label="Theme">
          <button type="button" className="btn" aria-pressed={theme === 'night'} onClick={() => setTheme('night')}>Night</button>
          <button type="button" className="btn" aria-pressed={theme === 'paper'} onClick={() => setTheme('paper')}>Paper</button>
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.type}>
          <p className="display"><span className="glitch-host"><span className="glitch" data-text="Hover me">Hover me</span></span></p>
          <p className="editorial">One line of serif, for the human part.</p>
          <p className="muted">Everything else is set in Archivo at its normal width, so long text stays easy to read.</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => setSent((n) => n + 1)}>Primary</button>
            <button type="button" className="btn" onClick={() => setSent((n) => n + 1)}>Secondary</button>
            <button type="button" className="btn" disabled>Disabled</button>
          </div>
          <p className="label faint" aria-live="polite">Pressed {sent} {sent === 1 ? 'time' : 'times'}</p>
        </div>
        <table className={styles.swatches}>
          <caption className="label">Contrast against the page</caption>
          <tbody>
            {swatches.map((s) => (
              <tr key={s.name} data-token={s.name}>
                <th scope="row" className="mono"><i aria-hidden="true" />{s.name}</th>
                <td>{s.use}</td>
                <td className="mono">{contrast(s[theme], page[theme]).toFixed(1)}:1</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
