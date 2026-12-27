import { useSyncExternalStore } from 'react';

let gone = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Called by `AnimatedSplash` once it has faded out. */
export function markSplashGone() {
  gone = true;
  listeners.forEach((l) => l());
}

/** False while the splash still covers the screens: an animation played then would not be seen. */
export const useSplashGone = () => useSyncExternalStore(subscribe, () => gone, () => gone);
