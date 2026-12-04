"use client";

import { useEffect, useRef } from "react";

const EDGE_PX = 24; // a touch must start this close to the left edge
const TRIGGER_PX = 80; // horizontal travel needed to go back
const MAX_PULL = 96;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * iOS Home Screen web apps have no browser back button and no system
 * edge-swipe-back gesture. This restores it there only: swipe in from the
 * left edge to go back, with an indicator that follows the finger.
 * Browsers keep their own native gesture, so it stays off outside the app.
 */
export function useEdgeSwipeBack(enabled: boolean, onBack: () => void) {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!enabled || !isStandalone()) return;
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let dx = 0;

    const paint = (distance: number) => {
      const el = indicatorRef.current;
      if (!el) return;
      const pull = Math.min(Math.max(distance, 0), MAX_PULL);
      el.style.opacity = String(Math.min(pull / TRIGGER_PX, 1));
      el.style.transform = `translate(${pull - 48}px, -50%)`;
      el.dataset.ready = String(distance >= TRIGGER_PX);
    };

    const reset = () => {
      tracking = false;
      const el = indicatorRef.current;
      if (el) {
        el.style.opacity = "0";
        el.style.transform = "translate(-48px, -50%)";
        el.dataset.ready = "false";
      }
    };

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (touch.clientX > EDGE_PX) return;
      tracking = true;
      startX = touch.clientX;
      startY = touch.clientY;
      dx = 0;
    };

    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      const touch = event.touches[0];
      dx = touch.clientX - startX;
      const dy = Math.abs(touch.clientY - startY);
      // A mostly vertical drag is a scroll, not a back swipe.
      if (dy > 30 && dy > dx) return reset();
      paint(dx);
    };

    const onEnd = () => {
      if (!tracking) return;
      const shouldGoBack = dx >= TRIGGER_PX;
      reset();
      if (shouldGoBack) onBackRef.current();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", reset);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", reset);
    };
  }, [enabled]);

  return indicatorRef;
}
