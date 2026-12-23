'use client';

import { useEffect, useRef, useState } from 'react';
import { startSmoke } from '@/lib/smoke';
import styles from './Smoke.module.css';

const SLOW_MS = 40; // under 25 frames a second

/**
 * Safari hides the graphics card's name, so startSmoke can't always tell that a computer is drawing in software.
 * This waits for the page to settle, times about a second of frames, and reports if the typical one is slow.
 */
function watchSpeed(onSlow: () => void): () => void {
  const gaps: number[] = [];
  let first = 0;
  let last = 0;
  let raf = 0;
  const frame = (now: number) => {
    first ||= now;
    if (last && now - last < 500) gaps.push(now - last); // longer means the tab was in the background
    last = now;
    const enough = gaps.length >= 45 || (gaps.length >= 8 && now - first > 1500);
    if (!enough) raf = requestAnimationFrame(frame);
    else if (gaps.sort((a, b) => a - b)[gaps.length >> 1] > SLOW_MS) onSlow();
  };
  const timer = setTimeout(() => (raf = requestAnimationFrame(frame)), 1000);
  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
  };
}

/**
 * Fills its positioned parent with smoke. The still CSS picture shows first and stays wherever the animation
 * shouldn't run: no WebGL, Save-Data, reduced motion, or a computer too slow for it.
 */
export function Smoke() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const stop = canvas.current ? startSmoke(canvas.current) : null;
    setLive(stop !== null);
    if (!stop) return;
    const unwatch = watchSpeed(() => {
      stop();
      setLive(false);
    });
    return () => {
      unwatch();
      stop();
    };
  }, []);

  return (
    <div className={`bloom ${styles.backdrop}`} aria-hidden="true">
      <canvas ref={canvas} data-live={live} />
    </div>
  );
}
