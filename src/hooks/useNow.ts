"use client";

import { useSyncExternalStore } from "react";

const subscribers = new Map<number, Set<() => void>>();
const timers = new Map<number, ReturnType<typeof setInterval>>();

const subscribeFor = (resolutionMs: number) => (listener: () => void) => {
  const set = subscribers.get(resolutionMs) ?? new Set();
  set.add(listener);
  subscribers.set(resolutionMs, set);
  if (!timers.has(resolutionMs)) {
    timers.set(
      resolutionMs,
      setInterval(() => subscribers.get(resolutionMs)?.forEach((l) => l()), resolutionMs),
    );
  }
  return () => {
    set.delete(listener);
    if (set.size === 0) {
      clearInterval(timers.get(resolutionMs));
      timers.delete(resolutionMs);
    }
  };
};

const subscribeCache = new Map<number, ReturnType<typeof subscribeFor>>();

/**
 * Current time, rounded down to `resolutionMs`, that re-renders as time passes.
 * Keeps Date.now() out of render so components stay pure. Returns 0 on the server.
 */
export function useNow(resolutionMs = 60_000): number {
  let subscribe = subscribeCache.get(resolutionMs);
  if (!subscribe) {
    subscribe = subscribeFor(resolutionMs);
    subscribeCache.set(resolutionMs, subscribe);
  }
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / resolutionMs) * resolutionMs,
    () => 0,
  );
}
