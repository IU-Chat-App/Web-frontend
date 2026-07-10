import { useEffect, useRef, useState } from 'react';

/**
 * Animates a number from 0 (or previous value) to the target over a short duration.
 */
export function useAnimatedCounter(target: number, duration = 800, enabled = true): number {
  const [display, setDisplay] = useState(enabled ? 0 : target);
  const frameRef = useRef<number>();
  const startRef = useRef<number>();
  const fromRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setDisplay(target);
      return;
    }

    fromRef.current = display;
    startRef.current = undefined;

    const step = (timestamp: number) => {
      if (startRef.current === undefined) startRef.current = timestamp;
      const elapsed = timestamp - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(fromRef.current + (target - fromRef.current) * eased);
      setDisplay(next);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      }
    };

    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, enabled]);

  return display;
}
