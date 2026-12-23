'use client';

import { useEffect, useRef, useState } from 'react';
import { startSmoke } from '@/lib/smoke';
import styles from './Smoke.module.css';

/**
 * Fills its positioned parent with smoke. The still CSS picture shows first and stays wherever the animation
 * shouldn't run: no WebGL, Save-Data, or reduced motion.
 */
export function Smoke() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const stop = canvas.current ? startSmoke(canvas.current) : null;
    setLive(stop !== null);
    return () => stop?.();
  }, []);

  return (
    <div className={`bloom ${styles.backdrop}`} aria-hidden="true">
      <canvas ref={canvas} data-live={live} />
    </div>
  );
}
