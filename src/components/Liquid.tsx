'use client';

import { useEffect, useRef, useState } from 'react';
import { startLiquid } from '@/lib/liquid';
import styles from './Liquid.module.css';

const SLOW_MS = 40; // under 25 frames a second

/**
 * Safari hides the graphics card's name, so startLiquid can't always tell that a computer is drawing in software.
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
 * Fills its positioned parent with liquid metal, starting when it's first on screen. The CSS bloom shows until then,
 * and stays if there is no WebGL. Where motion is unwanted or too slow, the liquid is a still picture.
 */
export function Liquid() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'off' | 'still' | 'moving'>('off');

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stop = () => {};
    const start = () => {
      const liquid = startLiquid(el);
      if (!liquid) return;
      const lost = () => setState('off');
      el.addEventListener('webglcontextlost', lost);
      setState(liquid.moving ? 'moving' : 'still');
      const slow = () => {
        liquid.hold();
        setState('still');
      };
      const unwatch = liquid.moving ? watchSpeed(slow) : undefined;
      stop = () => {
        unwatch?.();
        liquid.stop();
        el.removeEventListener('webglcontextlost', lost);
      };
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      start();
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      stop();
    };
  }, []);

  return (
    <div className={`bloom ${styles.backdrop}`} aria-hidden="true">
      <canvas ref={canvas} data-liquid={state} />
    </div>
  );
}
