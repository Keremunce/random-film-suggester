"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A boolean that turns on for `durationMs` each time `trigger` is called.
 * Re-triggering restarts the CSS animation by toggling off for one frame.
 */
export function useRetriggerableFlag(durationMs: number) {
  const [active, setActive] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  const trigger = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    setActive(false);
    frameRef.current = requestAnimationFrame(() => setActive(true));
    timerRef.current = setTimeout(() => setActive(false), durationMs);
  }, [durationMs]);

  return [active, trigger] as const;
}
